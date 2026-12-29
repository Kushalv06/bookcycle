// Swap requests.
// Person 2 asks for Person 1's book AND offers one of their own finished books in return.
// If Person 1 accepts, both books are marked as exchanged.
const express = require('express');
const { load, save, newId } = require('../db');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// Adds book titles and user names so the app can show them directly
function describe(db, r) {
  const book = db.books.find((b) => b.id === r.bookId);
  const offered = db.books.find((b) => b.id === r.offeredBookId);
  const from = db.users.find((u) => u.id === r.fromUserId);
  const to = db.users.find((u) => u.id === r.toUserId);
  return {
    ...r,
    bookTitle: book ? book.title : 'Deleted book',
    offeredBookTitle: offered ? offered.title : 'Deleted book',
    fromName: from ? from.name : '',
    toName: to ? to.name : '',
  };
}

// POST /api/requests   body: { bookId, offeredBookId, message }
router.post('/', (req, res) => {
  const { bookId, offeredBookId, message } = req.body;
  const db = load();
  const book = db.books.find((b) => b.id === bookId);
  const offered = db.books.find((b) => b.id === offeredBookId);

  if (!book || book.mode !== 'exchange' || book.status !== 'available') {
    return res.status(400).json({ message: 'Book is not available for exchange' });
  }
  if (book.ownerId === req.user.id) {
    return res.status(400).json({ message: 'This is your own book' });
  }
  // The book you offer must be yours, finished, and still free
  if (!offered || offered.ownerId !== req.user.id || offered.mode !== 'exchange' || offered.status !== 'available') {
    return res.status(400).json({ message: 'Choose one of your finished books to offer in return' });
  }
  const already = db.requests.find(
    (r) => r.bookId === bookId && r.fromUserId === req.user.id && r.status === 'pending'
  );
  if (already) {
    return res.status(400).json({ message: 'You already requested this book' });
  }

  const request = {
    id: newId(),
    bookId,
    offeredBookId,
    fromUserId: req.user.id, // person who wants the book
    toUserId: book.ownerId, // owner of the book
    message: message || '',
    status: 'pending', // pending | accepted | rejected
  };
  db.requests.push(request);
  save(db);
  res.json(describe(db, request));
});

// GET /api/requests/received  -> people asking for MY books
router.get('/received', (req, res) => {
  const db = load();
  const list = db.requests.filter((r) => r.toUserId === req.user.id).reverse();
  res.json(list.map((r) => describe(db, r)));
});

// GET /api/requests/sent  -> books I asked for
router.get('/sent', (req, res) => {
  const db = load();
  const list = db.requests.filter((r) => r.fromUserId === req.user.id).reverse();
  res.json(list.map((r) => describe(db, r)));
});

// PUT /api/requests/:id   body: { status: 'accepted' | 'rejected' }
router.put('/:id', (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  const db = load();
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request || request.toUserId !== req.user.id) {
    return res.status(404).json({ message: 'Request not found' });
  }
  if (request.status !== 'pending') {
    return res.status(400).json({ message: 'Already answered' });
  }

  if (status === 'accepted') {
    const book = db.books.find((b) => b.id === request.bookId);
    const offered = db.books.find((b) => b.id === request.offeredBookId);
    if (!book || !offered || book.status !== 'available' || offered.status !== 'available') {
      return res.status(400).json({ message: 'One of the books is no longer available' });
    }
    // Both books are now exchanged
    book.status = 'exchanged';
    offered.status = 'exchanged';
    // Any other pending request that uses either book can no longer happen
    db.requests.forEach((r) => {
      const usesBook = [r.bookId, r.offeredBookId].some((id) => id === book.id || id === offered.id);
      if (r.id !== request.id && r.status === 'pending' && usesBook) r.status = 'rejected';
    });
  }

  request.status = status;
  save(db);
  res.json(describe(db, request));
});

// POST /api/requests/:id/dispute  -> report issue with swap
router.post('/:id/dispute', (req, res) => {
  const { reason } = req.body;
  const db = load();
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (request.fromUserId !== req.user.id && request.toUserId !== req.user.id) {
    return res.status(403).json({ message: 'Unauthorized' });
  }

  request.status = 'disputed';
  request.disputeReason = reason || 'Issue reported by user';
  request.disputedByUserId = req.user.id;
  request.disputedAt = new Date().toISOString();

  save(db);
  res.json(describe(db, request));
});

module.exports = router;
