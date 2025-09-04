const fs = require('fs-extra');
const multer = require('multer');
const path = require('path');
const Queue = require('bull');
const { io } = require('../app');

const upload = multer({ dest: 'uploads/' });
const serversFile = path.join(__dirname, '../data/servers.json');
const botQueue = new Queue('botQueue', process.env.REDIS_URI);

// Simple encryption for cookies
const encrypt = (text) => Buffer.from(text).toString('base64');
const decrypt = (text) => Buffer.from(text, 'base64').toString('ascii');

exports.createServer = [upload.single('txtFile'), async (req, res) => {
  const { cookie, groupTID, speed } = req.body;
  const messages = fs.readFileSync(req.file.path, 'utf-8').split('\n').filter(Boolean);
  fs.unlinkSync(req.file.path);

  const servers = await fs.readJson(serversFile);
  const server = {
    id: servers.length ? servers[servers.length - 1].id + 1 : 1,
    userId: req.user.id,
    cookie: encrypt(cookie),
    groupTID,
    messages,
    speed: parseInt(speed),
    status: 'stopped',
    pid: null,
  };

  servers.push(server);
  await fs.writeJson(serversFile, servers, { spaces: 2 });

  res.json({ message: 'Server created', serverId: server.id });
}];

exports.startServer = async (req, res) => {
  const servers = await fs.readJson(serversFile);
  const server = servers.find(s => s.id == req.params.id && s.userId == req.user.id);
  if (!server) return res.status(404).json({ message: 'Not found' });

  const job = await botQueue.add({
    serverId: server.id,
    cookie: decrypt(server.cookie),
    groupTID: server.groupTID,
    messages: server.messages,
    speed: server.speed,
  });

  server.status = 'running';
  server.pid = job.id;
  await fs.writeJson(serversFile, servers, { spaces: 2 });

  io.to(req.user.id).emit('notification', { message: 'Server started successfully' });
  res.json({ message: 'Server started' });
};

exports.stopServer = async (req, res) => {
  const servers = await fs.readJson(serversFile);
  const server = servers.find(s => s.id == req.params.id && s.userId == req.user.id);
  if (!server) return res.status(404).json({ message: 'Not found' });

  const job = await botQueue.getJob(server.pid);
  if (job) await job.remove();

  server.status = 'stopped';
  server.pid = null;
  await fs.writeJson(serversFile, servers, { spaces: 2 });

  res.json({ message: 'Server stopped' });
};

exports.restartServer = async (req, res) => {
  await exports.stopServer(req, res);
  await exports.startServer(req, res);
};

exports.deleteServer = async (req, res) => {
  const servers = await fs.readJson(serversFile);
  const server = servers.find(s => s.id == req.params.id && s.userId == req.user.id);
  if (!server) return res.status(404).json({ message: 'Not found' });

  const job = await botQueue.getJob(server.pid);
  if (job) await job.remove();

  server.status = 'deleted';
  await fs.writeJson(serversFile, servers, { spaces: 2 });

  res.json({ message: 'Server deleted' });
};

exports.getServers = async (req, res) => {
  const servers = await fs.readJson(serversFile);
  const userServers = servers.filter(s => s.userId == req.user.id && s.status !== 'deleted');
  res.json(userServers);
};