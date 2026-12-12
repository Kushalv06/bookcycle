// Books. Every book is either:
//   mode 'exchange' -> a book the owner has FINISHED reading, offered for a swap
//   mode 'lend'     -> a book (often rare) that can be borrowed for a fee
const express = require('express');
const { load, save, newId } = require('../db');
const requireAuth = require('../middleware/auth');
const applyLoanRules = require('../middleware/loanRules');
const { fee, penalty } = require('../services/config');

const router = express.Router();
router.use(requireAuth); // every route below needs login
router.use(applyLoanRules); // updates overdue / lost loans before reading books

// GET /api/books?mode=exchange|lend&search=harry
// Available books that belong to OTHER users.
router.get('/', (req, res) => {
  const mode = req.query.mode === 'lend' ? 'lend' : 'exchange';
  const search = (req.query.search || '').toLowerCase();
  const db = load();

  // titles of MY books that I could offer in a swap (used for the "perfect match" badge)
  const myTitles = db.books
    .filter((b) => b.ownerId === req.user.id && b.mode === 'exchange' && b.status === 'available')
    .map((b) => b.title.toLowerCase());

  const books = db.books
    .filter((b) => b.mode === mode && b.status === 'available' && b.ownerId !== req.user.id)
    .filter(
      (b) =>
        b.title.toLowerCase().includes(search) ||
        b.author.toLowerCase().includes(search) ||
        b.category.toLowerCase().includes(search)
    )
    .map((b) => {
      const owner = db.users.find((u) => u.id === b.ownerId);
      const wants = ((owner && owner.wants) || []).map((w) => w.toLowerCase());
      const extra = {};

      if (b.mode === 'exchange') {
        // perfect match = the owner wants a book that I own (meaningful match of at least 3 chars)
        extra.perfectMatch = wants.some((w) => {
          const cleanW = (w || '').trim().toLowerCase();
          if (cleanW.length < 3) return false;
          return myTitles.some((t) => t === cleanW || t.includes(cleanW) || cleanW.includes(t));
        });
      } else {
        extra.fee = fee(b.price);
        extra.penalty = penalty(b.price);
      }
      return { ...b, ...extra, ownerName: owner ? owner.name : 'Unknown', city: owner ? owner.city : '' };
    })
    .reverse(); // newest first

  res.json(books);
});

// GET /api/books/mine
router.get('/mine', (req, res) => {
  const books = load()
    .books.filter((b) => b.ownerId === req.user.id)
    .map((b) => (b.mode === 'lend' ? { ...b, fee: fee(b.price), penalty: penalty(b.price) } : b))
    .reverse();
  res.json(books);
});

// POST /api/books
router.post('/', (req, res) => {
  const { title, author, category, condition, mode, finishedReading, price, rare } = req.body;
  if (!title || !author) {
    return res.status(400).json({ message: 'Title and author are required' });
  }
  if (!['exchange', 'lend'].includes(mode)) {
    return res.status(400).json({ message: 'Choose Exchange or Lend' });
  }

  const book = {
    id: newId(),
    title: title.trim(),
    author: author.trim(),
    category: (category || 'General').trim(),
    condition: condition || 'Good',
    mode,
    ownerId: req.user.id,
    status: 'available', // available | exchanged | lent | lost
  };

  if (mode === 'exchange') {
    // RULE: only a book you have completely finished can be swapped
    if (finishedReading !== true) {
      return res.status(400).json({ message: 'Only books you have completely finished reading can be exchanged' });
    }
    book.finishedReading = true;
  } else {
    const p = Math.round(Number(price));
    if (!p || p < 10) {
      return res.status(400).json({ message: 'Enter the actual price of the book (minimum ₹10)' });
    }
    book.price = p;
    book.rare = rare === true;
  }

  const db = load();
  db.books.push(book);
  save(db);
  res.json(book);
});

// DELETE /api/books/:id  (only the owner, and not while the book is lent out)
router.delete('/:id', (req, res) => {
  const db = load();
  const book = db.books.find((b) => b.id === req.params.id);
  if (!book || book.ownerId !== req.user.id) {
    return res.status(404).json({ message: 'Book not found' });
  }
  if (book.status === 'lent') {
    return res.status(400).json({ message: 'This book is with a borrower right now' });
  }
  db.books = db.books.filter((b) => b.id !== book.id);
  db.requests = db.requests.filter((r) => r.bookId !== book.id && r.offeredBookId !== book.id);
  db.loans = db.loans.filter((l) => l.bookId !== book.id || ['returned', 'lost'].includes(l.status));
  save(db);
  res.json({ message: 'Deleted' });
});

module.exports = router;
