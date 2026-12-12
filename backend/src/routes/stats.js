const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { AVG_BOOK_PRICE_INR } = require('../constants');

const router = express.Router();
router.use(requireAuth);

// GET /api/stats  -> community-wide impact + my own numbers (used by the Profile / SDG screen)
router.get('/', (req, res) => {
  const { users, books, exchanges } = db.data;
  const done = exchanges.filter((e) => e.status === 'completed');
  const mine = done.filter((e) => e.ownerId === req.userId || e.requesterId === req.userId);

  res.json({
    community: {
      readers: users.length,
      booksListed: books.length,
      booksAvailable: books.filter((b) => b.status === 'available').length,
      exchangesCompleted: done.length,
      booksGivenSecondLife: done.length * 2, // each exchange moves two books to new readers
    },
    me: {
      booksListed: books.filter((b) => b.ownerId === req.userId).length,
      exchangesCompleted: mine.length,
      booksReceived: mine.length,
      // Estimate only: one book you did not have to buy new
      estimatedSavingsInr: mine.length * AVG_BOOK_PRICE_INR,
    },
  });
});

module.exports = router;
