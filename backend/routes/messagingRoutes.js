const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { messageQueue } = require('../utils/messagingWorker');
const fs = require('fs-extra');
const path = require('path');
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

// Get queue statistics
router.get('/queue/stats', authenticateToken, async (req, res) => {
  try {
    const waiting = await messageQueue.getWaiting();
    const active = await messageQueue.getActive();
    const completed = await messageQueue.getCompleted();
    const failed = await messageQueue.getFailed();
    
    res.json({
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      totalJobs: waiting.length + active.length + completed.length + failed.length
    });
  } catch (error) {
    logger.error('Failed to get queue stats:', error);
    res.status(500).json({ message: 'Failed to get queue statistics' });
  }
});

// Get active jobs for user
router.get('/jobs/active', authenticateToken, async (req, res) => {
  try {
    const activeJobs = await messageQueue.getActive();
    const userJobs = activeJobs.filter(job => job.data.userId === req.user.id);
    
    const jobDetails = userJobs.map(job => ({
      id: job.id,
      serverId: job.data.serverId,
      groupTID: job.data.groupTID,
      messageCount: job.data.messages.length,
      speed: job.data.speed,
      progress: job.progress(),
      createdAt: new Date(job.timestamp).toISOString()
    }));
    
    res.json(jobDetails);
  } catch (error) {
    logger.error('Failed to get active jobs:', error);
    res.status(500).json({ message: 'Failed to get active jobs' });
  }
});

// Stop a specific job
router.post('/jobs/:jobId/stop', authenticateToken, async (req, res) => {
  try {
    const job = await messageQueue.getJob(req.params.jobId);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    if (job.data.userId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    await job.remove();
    logger.info(`Job ${req.params.jobId} stopped by user ${req.user.id}`);
    
    res.json({ message: 'Job stopped successfully' });
  } catch (error) {
    logger.error('Failed to stop job:', error);
    res.status(500).json({ message: 'Failed to stop job' });
  }
});

// Clean completed/failed jobs
router.post('/queue/clean', authenticateToken, async (req, res) => {
  try {
    await messageQueue.clean(5000, 'completed');
    await messageQueue.clean(5000, 'failed');
    
    logger.info(`Queue cleaned by user ${req.user.id}`);
    res.json({ message: 'Queue cleaned successfully' });
  } catch (error) {
    logger.error('Failed to clean queue:', error);
    res.status(500).json({ message: 'Failed to clean queue' });
  }
});

module.exports = router;