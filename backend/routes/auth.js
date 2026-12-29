// Register and login
const express = require('express');
const { load, save, newId } = require('../db');
const { hash, newSalt, newToken } = require('../services/security');
const { wallet } = require('../services/wallet');

const router = express.Router();

function publicUser(user) {
  const isAdmin = Boolean(user.isAdmin || (user.email && user.email.toLowerCase().includes('admin')));
  return { id: user.id, name: user.name, email: user.email, city: user.city, token: user.token, isAdmin };
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password, city } = req.body;
  if (!name || !email || !password || !city) {
    return res.status(400).json({ message: 'Please fill all fields' });
  }

  const db = load();
  const cleanEmail = email.trim().toLowerCase();
  if (db.users.find((u) => u.email === cleanEmail)) {
    return res.status(400).json({ message: 'Email already registered' });
  }

  const salt = newSalt();
  const user = {
    id: newId(),
    name: name.trim(),
    email: cleanEmail,
    city: city.trim(),
    salt,
    passwordHash: hash(password, salt),
    token: newToken(),
    wants: [], // books this user would like to get
  };
  wallet(user); // gives the starting wallet money
  db.users.push(user);
  save(db);
  res.json(publicUser(user));
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const db = load();
  const user = db.users.find((u) => u.email === (email || '').trim().toLowerCase());

  if (!user || user.passwordHash !== hash(password || '', user.salt)) {
    return res.status(400).json({ message: 'Wrong email or password' });
  }

  user.token = newToken(); // new token on each login
  save(db);
  res.json(publicUser(user));
});

module.exports = router;
