const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { GENRES, CONDITIONS } = require('../constants');

const router = express.Router();
router.use(requireAuth);

function present(book) {
  const owner = db.data.users.find((u) => u.id === book.ownerId);
  return { ...book, owner: owner ? { id: owner.id, name: owner.name, city: owner.city } : null };
}

function validate(body) {
  const title = String(body.title || '').trim();
  const author = String(body.author || '').trim();
  const genre = GENRES.includes(body.genre) ? body.genre : null;
  const condition = CONDITIONS.includes(body.condition) ? body.condition : null;
  const description = String(body.description || '').trim().slice(0, 500);
  if (!title) return { error: 'Book title is required' };
  if (!author) return { error: 'Author is required' };
  if (!genre) return { error: 'Please pick a genre' };
  if (!condition) return { error: 'Please pick the condition of the book' };
  return { value: { title, author, genre, condition, description } };
}

// GET /api/books?q=&genre=         -> books from other readers that are up for exchange
// GET /api/books?mine=true         -> my own books (any status)
router.get('/', (req, res) => {
  const { q = '', genre = '', mine } = req.query;
  const needle = String(q).trim().toLowerCase();

  let list = db.data.books.filter((b) =>
    mine === 'true' ? b.ownerId === req.userId : b.ownerId !== req.userId && b.status === 'available'
  );
  if (genre && genre !== 'All') list = list.filter((b) => b.genre === genre);
  if (needle) list = list.filter((b) => `${b.title} ${b.author}`.toLowerCase().includes(needle));

  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list.map(present));
});

// GET /api/books/:id
router.get('/:id', (req, res) => {
  const book = db.data.books.find((b) => b.id === req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(present(book));
});

// POST /api/books
router.post('/', (req, res) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  const book = {
    id: db.newId(),
    ownerId: req.userId,
    ...value,
    status: 'available', // available | reserved
    timesExchanged: 0, // how many readers this book has already travelled through
    createdAt: new Date().toISOString(),
  };
  db.data.books.push(book);
  db.save();
  res.status(201).json(present(book));
});

// PUT /api/books/:id
router.put('/:id', (req, res) => {
  const book = db.data.books.find((b) => b.id === req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  if (book.ownerId !== req.userId) return res.status(403).json({ error: 'This is not your book' });
  if (book.status !== 'available') return res.status(409).json({ error: 'Book is part of an active exchange' });
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  Object.assign(book, value);
  db.save();
  res.json(present(book));
});

// DELETE /api/books/:id
router.delete('/:id', (req, res) => {
  const idx = db.data.books.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Book not found' });
  const book = db.data.books[idx];
  if (book.ownerId !== req.userId) return res.status(403).json({ error: 'This is not your book' });
  if (book.status !== 'available') return res.status(409).json({ error: 'Book is part of an active exchange' });
  db.data.books.splice(idx, 1);
  // Close any pending requests that involved this book
  db.data.exchanges.forEach((e) => {
    if (e.status === 'pending' && (e.requestedBook.id === book.id || e.offeredBook.id === book.id)) {
      e.status = 'cancelled';
    }
  });
  db.save();
  res.json({ ok: true });
});

module.exports = router;
