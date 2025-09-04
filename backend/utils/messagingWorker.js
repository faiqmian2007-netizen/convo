const Queue = require('bull');
const fca = require('ws3-fca');
const delay = require('delay');
const logger = require('./logger');

// Initialize IO later to avoid circular dependency
let io = null;

// Function to set io instance
const setIO = (ioInstance) => {
  io = ioInstance;
};

// Create message queue
const messageQueue = new Queue('message processing', process.env.REDIS_URL || 'redis://localhost:6379');

// Message processing logic
messageQueue.process('sendMessage', async (job) => {
  const { serverId, cookie, groupTID, messages, speed, userId } = job.data;
  
  try {
    logger.info(`Starting message sending for server ${serverId}`);
    
    // Parse the Facebook cookie
    let appState;
    try {
      appState = JSON.parse(cookie);
    } catch (err) {
      throw new Error('Invalid cookie format. Please provide valid Facebook app state.');
    }
    
    // Initialize Facebook API
    const api = await new Promise((resolve, reject) => {
      fca({ appState }, (err, api) => {
        if (err) {
          reject(new Error(`Facebook login failed: ${err.message}`));
          return;
        }
        resolve(api);
      });
    });
    
    logger.info(`Successfully authenticated with Facebook for server ${serverId}`);
    
    // Emit server status if io is available
    if (io) {
      io.to(`user_${userId}`).emit('serverStatus', { 
        serverId, 
        status: 'running',
        message: 'Server started successfully'
      });
    }
    
    let messageIndex = 0;
    const messageInterval = Math.max(1000, 60000 / speed); // Minimum 1 second delay
    
    // Continuous message sending loop
    while (true) {
      const message = messages[messageIndex % messages.length];
      
      try {
        await api.sendMessage(message, groupTID);
        
        const logMessage = `✅ Sent: ${message.substring(0, 50)}${message.length > 50 ? '...' : ''}`;
        logger.info(`Server ${serverId}: ${logMessage}`);
        
        // Emit log to both server room and user room if io is available
        if (io) {
          io.to(`server_${serverId}`).emit('log', {
            timestamp: new Date().toISOString(),
            type: 'success',
            message: logMessage
          });
          
          io.to(`user_${userId}`).emit('messageStats', {
            serverId,
            totalSent: messageIndex + 1,
            lastMessage: message.substring(0, 30) + '...',
            status: 'active'
          });
        }
        
      } catch (sendError) {
        const errorMessage = `❌ Failed to send message: ${sendError.message}`;
        logger.error(`Server ${serverId}: ${errorMessage}`);
        
        if (io) {
          io.to(`server_${serverId}`).emit('log', {
            timestamp: new Date().toISOString(),
            type: 'error',
            message: errorMessage
          });
        }
      }
      
      messageIndex++;
      await delay(messageInterval);
      
      // Check if job should be stopped
      const jobState = await job.getState();
      if (jobState === 'failed' || jobState === 'completed') {
        break;
      }
    }
    
  } catch (error) {
    logger.error(`Server ${serverId} error: ${error.message}`);
    
    // Emit error to user if io is available
    if (io) {
      io.to(`user_${userId}`).emit('serverStatus', {
        serverId,
        status: 'error',
        message: error.message
      });
      
      io.to(`server_${serverId}`).emit('log', {
        timestamp: new Date().toISOString(),
        type: 'error',
        message: `🚫 Server error: ${error.message}`
      });
    }
    
    throw error;
  }
});

// Job event listeners
messageQueue.on('completed', (job) => {
  logger.info(`Job ${job.id} completed`);
});

messageQueue.on('failed', (job, err) => {
  logger.error(`Job ${job.id} failed: ${err.message}`);
});

module.exports = { messageQueue, setIO };