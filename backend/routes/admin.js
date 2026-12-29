// Admin moderator routes for reviewing and resolving disputes.
const express = require('express');
const { load, save } = require('../db');
const requireAuth = require('../middleware/auth');
const { wallet, addTx } = require('../services/wallet');

const router = express.Router();
router.use(requireAuth);

// Admin check middleware
router.use((req, res, next) => {
  const isAdmin = Boolean(req.user.isAdmin || (req.user.email && req.user.email.toLowerCase().includes('admin')));
  if (!isAdmin) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
});

// GET /api/admin/disputes  -> list all disputed requests and loans
router.get('/disputes', (req, res) => {
  const db = load();

  const requests = (db.requests || []).filter((r) => r.status === 'disputed').map((r) => {
    const book = db.books.find((b) => b.id === r.bookId);
    const offered = db.books.find((b) => b.id === r.offeredBookId);
    const from = db.users.find((u) => u.id === r.fromUserId);
    const to = db.users.find((u) => u.id === r.toUserId);
    return {
      ...r,
      bookTitle: book ? book.title : 'Deleted book',
      offeredBookTitle: offered ? offered.title : 'Deleted book',
      fromName: from ? from.name : '',
      fromEmail: from ? from.email : '',
      toName: to ? to.name : '',
      toEmail: to ? to.email : '',
    };
  });

  const loans = (db.loans || []).filter((l) => l.status === 'disputed').map((l) => {
    const book = db.books.find((b) => b.id === l.bookId);
    const lender = db.users.find((u) => u.id === l.lenderId);
    const borrower = db.users.find((u) => u.id === l.borrowerId);
    const bWallet = borrower ? wallet(borrower) : { balance: 0, locked: 0 };
    return {
      ...l,
      bookTitle: book ? book.title : 'Deleted book',
      lenderName: lender ? lender.name : '',
      lenderEmail: lender ? lender.email : '',
      borrowerName: borrower ? borrower.name : '',
      borrowerEmail: borrower ? borrower.email : '',
      borrowerBalance: bWallet.balance,
      borrowerLocked: bWallet.locked,
    };
  });

  res.json({ requests, loans });
});

// PUT /api/admin/disputes/requests/:id/resolve  -> body { action: 'cancel' | 'complete' }
router.put('/disputes/requests/:id/resolve', (req, res) => {
  const { action } = req.body;
  const db = load();
  const request = db.requests.find((r) => r.id === req.params.id);
  if (!request || request.status !== 'disputed') {
    return res.status(404).json({ message: 'Disputed request not found' });
  }

  const book = db.books.find((b) => b.id === request.bookId);
  const offered = db.books.find((b) => b.id === request.offeredBookId);

  if (action === 'cancel') {
    request.status = 'rejected';
    if (book && book.status === 'exchanged') book.status = 'available';
    if (offered && offered.status === 'exchanged') offered.status = 'available';
  } else if (action === 'complete') {
    request.status = 'accepted';
    if (book) book.status = 'exchanged';
    if (offered) offered.status = 'exchanged';
  } else {
    return res.status(400).json({ message: 'Invalid action' });
  }

  request.resolvedAt = new Date().toISOString();
  save(db);
  res.json({ message: 'Swap dispute resolved', status: request.status });
});

// PUT /api/admin/disputes/loans/:id/resolve  -> body { action: 'refund' | 'pay_lender' }
router.put('/disputes/loans/:id/resolve', (req, res) => {
  const { action } = req.body;
  const db = load();
  const loan = db.loans.find((l) => l.id === req.params.id);
  if (!loan || loan.status !== 'disputed') {
    return res.status(404).json({ message: 'Disputed loan not found' });
  }

  const book = db.books.find((b) => b.id === loan.bookId);
  const borrower = db.users.find((u) => u.id === loan.borrowerId);
  const lender = db.users.find((u) => u.id === loan.lenderId);
  const lockedAmt = loan.lockedAmount || (loan.fee + loan.penalty);

  if (action === 'refund') {
    // Admin refunds borrower: unlock locked money back to balance
    if (borrower) {
      const w = wallet(borrower);
      w.locked = Math.max(0, w.locked - lockedAmt);
      w.balance += lockedAmt;
      addTx(db, borrower.id, 'release', lockedAmt, `Admin Dispute Refund for "${book ? book.title : 'loan'}"`);
    }
    loan.status = 'rejected';
    if (book) book.status = 'available';
  } else if (action === 'pay_lender') {
    // Admin releases money to lender
    if (borrower) {
      const w = wallet(borrower);
      w.locked = Math.max(0, w.locked - lockedAmt);
      addTx(db, borrower.id, 'pay', lockedAmt, `Admin Dispute Payment to lender for "${book ? book.title : 'loan'}"`);
    }
    if (lender) {
      const w = wallet(lender);
      w.balance += lockedAmt;
      addTx(db, lender.id, 'receive', lockedAmt, `Admin Dispute Settlement for "${book ? book.title : 'loan'}"`);
    }
    loan.status = 'returned';
    if (book) book.status = 'available';
  } else {
    return res.status(400).json({ message: 'Invalid action' });
  }

  loan.resolvedAt = new Date().toISOString();
  loan.lockedAmount = 0;
  save(db);
  res.json({ message: 'Loan dispute resolved', status: loan.status });
});

module.exports = router;
