const fs = require('fs-extra');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const path = require('path');

const usersFile = path.join(__dirname, '../data/users.json');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).pattern(new RegExp('^(?=.[a-z])(?=.[A-Z])(?=.[0-9])(?=.[!@#$%^&*])')).required(),
});

exports.register = async (req, res) => {
  const { error } = registerSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  const { email, password } = req.body;
  const users = await fs.readJson(usersFile);

  if (users.find(u => u.email === email)) {
    return res.status(400).json({ message: 'User exists' });
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = {
    id: users.length ? users[users.length - 1].id + 1 : 1,
    email,
    password: hashedPassword,
    profile: { name: email.split('@')[0], avatar: '' },
  };

  users.push(user);
  await fs.writeJson(usersFile, users, { spaces: 2 });

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token, userId: user.id });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const users = await fs.readJson(usersFile);
  const user = users.find(u => u.email === email);

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token, userId: user.id });
};