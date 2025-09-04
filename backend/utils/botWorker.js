const Queue = require('bull');
const fca = require('ws3-fca');
const delay = require('delay');
const { io } = require('../app');

const botQueue = new Queue('botQueue', process.env.REDIS_URI);

botQueue.process(async (job) => {
  const { serverId, cookie, groupTID, messages, speed } = job.data;

  try {
    const api = await fca({ appState: JSON.parse(cookie) });

    while (true) {
      for (const msg of messages) {
        await api.sendMessage(msg, groupTID);
        io.to(serverId).emit('log', Sent: ${msg});
        await delay(60000 / speed);
      }
    }
  } catch (err) {
    io.to(serverId).emit('log', Error: ${err.message});
  }
});