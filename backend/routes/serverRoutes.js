const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');
const { messageQueue } = require('../utils/messagingWorker');
const logger = require('../utils/logger');

// JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }
  
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// File upload configuration
const upload = multer({ 
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only text files are allowed'), false);
    }
  }
});

// Secure encryption functions for cookie security using AES-256-GCM
const algorithm = 'aes-256-gcm';
const encryptionKey = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');

const encrypt = (text) => {
  const iv = crypto.randomBytes(16); // Generate unique IV for each encryption
  const cipher = crypto.createCipheriv(algorithm, encryptionKey, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  // Return format: iv.encrypted.authTag (all hex)
  return iv.toString('hex') + '.' + encrypted + '.' + authTag.toString('hex');
};

const decrypt = (encryptedData) => {
  const parts = encryptedData.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }
  
  const iv = Buffer.from(parts[0], 'hex');
  const encrypted = parts[1];
  const authTag = Buffer.from(parts[2], 'hex');
  
  const decipher = crypto.createDecipheriv(algorithm, encryptionKey, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
};

// Data file paths
const serversFile = path.join(__dirname, '../data/servers.json');
const usersFile = path.join(__dirname, '../data/users.json');

// Ensure data directory exists
fs.ensureDirSync(path.dirname(serversFile));

// Initialize servers.json if it doesn't exist
if (!fs.existsSync(serversFile)) {
  fs.writeJsonSync(serversFile, [], { spaces: 2 });
}

// Get all servers for authenticated user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const servers = await fs.readJson(serversFile);
    const userServers = servers.filter(s => s.userId === req.user.id);
    
    res.json(userServers.map(server => ({
      ...server,
      cookie: server.cookie ? '***ENCRYPTED***' : null // Hide encrypted cookie
    })));
  } catch (error) {
    logger.error('Failed to fetch servers:', error);
    res.status(500).json({ message: 'Failed to fetch servers' });
  }
});

// Create new server
router.post('/', authenticateToken, upload.single('messageFile'), async (req, res) => {
  try {
    const { cookie, groupTID, speed, serverName } = req.body;
    
    if (!cookie || !groupTID || !speed) {
      return res.status(400).json({ message: 'Cookie, Group TID, and speed are required' });
    }
    
    if (!req.file) {
      return res.status(400).json({ message: 'Message file is required' });
    }
    
    // Read messages from uploaded file
    const messageContent = await fs.readFile(req.file.path, 'utf-8');
    const messages = messageContent.split('\n')
      .map(msg => msg.trim())
      .filter(msg => msg.length > 0);
    
    // Clean up uploaded file
    await fs.remove(req.file.path);
    
    if (messages.length === 0) {
      return res.status(400).json({ message: 'Message file must contain at least one message' });
    }
    
    // Validate cookie format
    try {
      JSON.parse(cookie);
    } catch (err) {
      return res.status(400).json({ message: 'Invalid cookie format. Must be valid JSON.' });
    }
    
    // Load existing servers
    const servers = await fs.readJson(serversFile);
    
    // Create new server
    const server = {
      id: servers.length > 0 ? Math.max(...servers.map(s => s.id)) + 1 : 1,
      userId: req.user.id,
      name: serverName || `Server ${servers.filter(s => s.userId === req.user.id).length + 1}`,
      cookie: encrypt(cookie),
      groupTID,
      messages,
      speed: parseInt(speed),
      status: 'stopped',
      jobId: null,
      createdAt: new Date().toISOString(),
      totalMessagesSent: 0,
      lastActivity: new Date().toISOString()
    };
    
    servers.push(server);
    await fs.writeJson(serversFile, servers, { spaces: 2 });
    
    logger.info(`Server ${server.id} created by user ${req.user.id}`);
    res.status(201).json({ 
      message: 'Server created successfully', 
      serverId: server.id,
      serverName: server.name
    });
    
  } catch (error) {
    logger.error('Failed to create server:', error);
    res.status(500).json({ message: 'Failed to create server' });
  }
});

// Start server
router.post('/:id/start', authenticateToken, async (req, res) => {
  try {
    const servers = await fs.readJson(serversFile);
    const serverIndex = servers.findIndex(s => s.id == req.params.id && s.userId === req.user.id);
    
    if (serverIndex === -1) {
      return res.status(404).json({ message: 'Server not found' });
    }
    
    const server = servers[serverIndex];
    
    if (server.status === 'running') {
      return res.status(400).json({ message: 'Server is already running' });
    }
    
    // Add job to queue
    const job = await messageQueue.add('sendMessage', {
      serverId: server.id,
      userId: server.userId,
      cookie: decrypt(server.cookie),
      groupTID: server.groupTID,
      messages: server.messages,
      speed: server.speed
    }, {
      removeOnComplete: false,
      removeOnFail: false
    });
    
    // Update server status
    server.status = 'running';
    server.jobId = job.id;
    server.lastActivity = new Date().toISOString();
    
    servers[serverIndex] = server;
    await fs.writeJson(serversFile, servers, { spaces: 2 });
    
    logger.info(`Server ${server.id} started by user ${req.user.id}`);
    res.json({ message: 'Server started successfully' });
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    res.status(500).json({ message: 'Failed to start server' });
  }
});

// Stop server
router.post('/:id/stop', authenticateToken, async (req, res) => {
  try {
    const servers = await fs.readJson(serversFile);
    const serverIndex = servers.findIndex(s => s.id == req.params.id && s.userId === req.user.id);
    
    if (serverIndex === -1) {
      return res.status(404).json({ message: 'Server not found' });
    }
    
    const server = servers[serverIndex];
    
    if (server.jobId) {
      const job = await messageQueue.getJob(server.jobId);
      if (job) {
        await job.remove();
      }
    }
    
    // Update server status
    server.status = 'stopped';
    server.jobId = null;
    server.lastActivity = new Date().toISOString();
    
    servers[serverIndex] = server;
    await fs.writeJson(serversFile, servers, { spaces: 2 });
    
    logger.info(`Server ${server.id} stopped by user ${req.user.id}`);
    res.json({ message: 'Server stopped successfully' });
    
  } catch (error) {
    logger.error('Failed to stop server:', error);
    res.status(500).json({ message: 'Failed to stop server' });
  }
});

// Delete server
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const servers = await fs.readJson(serversFile);
    const serverIndex = servers.findIndex(s => s.id == req.params.id && s.userId === req.user.id);
    
    if (serverIndex === -1) {
      return res.status(404).json({ message: 'Server not found' });
    }
    
    const server = servers[serverIndex];
    
    // Stop server if running
    if (server.jobId) {
      const job = await messageQueue.getJob(server.jobId);
      if (job) {
        await job.remove();
      }
    }
    
    // Remove server
    servers.splice(serverIndex, 1);
    await fs.writeJson(serversFile, servers, { spaces: 2 });
    
    logger.info(`Server ${server.id} deleted by user ${req.user.id}`);
    res.json({ message: 'Server deleted successfully' });
    
  } catch (error) {
    logger.error('Failed to delete server:', error);
    res.status(500).json({ message: 'Failed to delete server' });
  }
});

// Get server details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const servers = await fs.readJson(serversFile);
    const server = servers.find(s => s.id == req.params.id && s.userId === req.user.id);
    
    if (!server) {
      return res.status(404).json({ message: 'Server not found' });
    }
    
    res.json({
      ...server,
      cookie: '***ENCRYPTED***' // Hide encrypted cookie
    });
    
  } catch (error) {
    logger.error('Failed to fetch server details:', error);
    res.status(500).json({ message: 'Failed to fetch server details' });
  }
});

module.exports = router;