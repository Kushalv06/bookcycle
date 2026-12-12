const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

/*
  Exchange life-cycle (this IS the "book cycle"):

    pending --accept--> accepted --both confirm--> completed
       |
       +--reject / cancel

  - accept   : both books become "reserved" and the two readers can see each other's contact
  - completed: the books swap owners and go back to "available", so they keep circulating
*/

const snapshot = (b) => ({ id: b.id, title: b.title, author: b.author, genre: b.genre });
const findUser = (id) => db.data.users.find((u) => u.id === id);
const findBook = (id) => db.data.books.find((b) => b.id === id);

function present(ex, userId) {
  const incoming = ex.ownerId === userId;
  const other = findUser(incoming ? ex.requesterId : ex.ownerId);
  const showContact = ex.status === 'accepted' || ex.status === 'completed';
  return {
    id: ex.id,
    role: incoming ? 'incoming' : 'outgoing',
    status: ex.status,
    message: ex.message,
    requestedBook: ex.requestedBook, // the book the requester wants (owned by the owner)
    offeredBook: ex.offeredBook, // the book the requester gives in return
    otherUser: other ? { name: other.name, city: other.city } : null,
    contact: showContact && other ? { email: other.email, city: other.city } : null,
    confirmedByMe: ex.confirmations.includes(userId),
    createdAt: ex.createdAt,
  };
}

// GET /api/exchanges  -> everything I am part of, newest first
router.get('/', (req, res) => {
  const mine = db.data.exchanges
    .filter((e) => e.ownerId === req.userId || e.requesterId === req.userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(mine.map((e) => present(e, req.userId)));
});

// POST /api/exchanges  { requestedBookId, offeredBookId, message }
router.post('/', (req, res) => {
  const requested = findBook(req.body.requestedBookId);
  const offered = findBook(req.body.offeredBookId);

  if (!requested || !offered) return res.status(404).json({ error: 'Book not found' });
  if (requested.ownerId === req.userId) return res.status(400).json({ error: 'You cannot request your own book' });
  if (offered.ownerId !== req.userId) return res.status(403).json({ error: 'You can only offer your own book' });
  if (requested.status !== 'available') return res.status(409).json({ error: 'That book is no longer available' });
  if (offered.status !== 'available') return res.status(409).json({ error: 'Your offered book is already in an exchange' });

  const duplicate = db.data.exchanges.some(
    (e) => e.status === 'pending' && e.requesterId === req.userId && e.requestedBook.id === requested.id
  );
  if (duplicate) return res.status(409).json({ error: 'You already requested this book' });

  const ex = {
    id: db.newId(),
    requesterId: req.userId,
    ownerId: requested.ownerId,
    requestedBook: snapshot(requested),
    offeredBook: snapshot(offered),
    message: String(req.body.message || '').trim().slice(0, 200),
    status: 'pending',
    confirmations: [],
    createdAt: new Date().toISOString(),
  };
  db.data.exchanges.push(ex);
  db.save();
  res.status(201).json(present(ex, req.userId));
});

function loadExchange(req, res) {
  const ex = db.data.exchanges.find((e) => e.id === req.params.id);
  if (!ex) {
    res.status(404).json({ error: 'Exchange not found' });
    return null;
  }
  if (ex.ownerId !== req.userId && ex.requesterId !== req.userId) {
    res.status(403).json({ error: 'Not your exchange' });
    return null;
  }
  return ex;
}

// PATCH /api/exchanges/:id/accept   (book owner)
router.patch('/:id/accept', (req, res) => {
  const ex = loadExchange(req, res);
  if (!ex) return;
  if (ex.ownerId !== req.userId) return res.status(403).json({ error: 'Only the book owner can accept' });
  if (ex.status !== 'pending') return res.status(409).json({ error: `Request is already ${ex.status}` });

  const a = findBook(ex.requestedBook.id);
  const b = findBook(ex.offeredBook.id);
  if (!a || !b || a.status !== 'available' || b.status !== 'available') {
    ex.status = 'cancelled';
    db.save();
    return res.status(409).json({ error: 'One of the books is no longer available' });
  }

  a.status = 'reserved';
  b.status = 'reserved';
  ex.status = 'accepted';
  // Any other open request that touches these books can no longer happen
  db.data.exchanges.forEach((o) => {
    if (o.id !== ex.id && o.status === 'pending') {
      const ids = [o.requestedBook.id, o.offeredBook.id];
      if (ids.includes(a.id) || ids.includes(b.id)) o.status = 'rejected';
    }
  });
  db.save();
  res.json(present(ex, req.userId));
});

// PATCH /api/exchanges/:id/reject   (book owner)
router.patch('/:id/reject', (req, res) => {
  const ex = loadExchange(req, res);
  if (!ex) return;
  if (ex.ownerId !== req.userId) return res.status(403).json({ error: 'Only the book owner can reject' });
  if (ex.status !== 'pending') return res.status(409).json({ error: `Request is already ${ex.status}` });
  ex.status = 'rejected';
  db.save();
  res.json(present(ex, req.userId));
});

// PATCH /api/exchanges/:id/cancel   (requester)
router.patch('/:id/cancel', (req, res) => {
  const ex = loadExchange(req, res);
  if (!ex) return;
  if (ex.requesterId !== req.userId) return res.status(403).json({ error: 'Only the requester can cancel' });
  if (ex.status !== 'pending') return res.status(409).json({ error: `Request is already ${ex.status}` });
  ex.status = 'cancelled';
  db.save();
  res.json(present(ex, req.userId));
});

// PATCH /api/exchanges/:id/complete  (either reader, after meeting). Needs both to confirm.
router.patch('/:id/complete', (req, res) => {
  const ex = loadExchange(req, res);
  if (!ex) return;
  if (ex.status !== 'accepted') return res.status(409).json({ error: 'Only accepted exchanges can be completed' });

  if (!ex.confirmations.includes(req.userId)) ex.confirmations.push(req.userId);

  if (ex.confirmations.length === 2) {
    const a = findBook(ex.requestedBook.id); // owner's book -> goes to requester
    const b = findBook(ex.offeredBook.id); // requester's book -> goes to owner
    if (a && b) {
      a.ownerId = ex.requesterId;
      b.ownerId = ex.ownerId;
      [a, b].forEach((bk) => {
        bk.status = 'available'; // back in circulation for the next reader
        bk.timesExchanged += 1;
      });
    }
    ex.status = 'completed';
    ex.completedAt = new Date().toISOString();
  }
  db.save();
  res.json(present(ex, req.userId));
});

module.exports = router;
