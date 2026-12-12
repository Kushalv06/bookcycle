// Want list: the books a user would like to get. Used for the "Perfect match" badge.
const express = require('express');
const { load, save } = require('../db');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/wants
router.get('/', (req, res) => {
  const user = load().users.find((u) => u.id === req.user.id);
  res.json(user.wants || []);
});

// PUT /api/wants   body: { wants: ['Operating Systems', 'The Alchemist'] }
router.put('/', (req, res) => {
  const wants = Array.isArray(req.body.wants) ? req.body.wants : [];
  const unique = [];
  const seen = new Set();
  for (const w of wants) {
    const str = String(w).trim();
    if (!str) continue;
    const lower = str.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(str);
    }
  }
  const clean = unique.slice(0, 20);

  const db = load();
  db.users.find((u) => u.id === req.user.id).wants = clean;
  save(db);
  res.json(clean);
});

module.exports = router;
