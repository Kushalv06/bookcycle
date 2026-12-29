// Lending and borrowing.
//
// Flow:  borrower REQUESTS -> lender APPROVES (money is locked) -> borrower reads
//        -> borrower taps "I returned it" -> lender taps "Received" (money settled)
//
// Money (price = P):  fee = P/5 goes to the lender, penalty = P/3 if late.
// When the lender approves, fee + penalty is LOCKED in the borrower's wallet.
const express = require('express');
const { load, save, newId } = require('../db');
const requireAuth = require('../middleware/auth');
const applyLoanRules = require('../middleware/loanRules');
const { LOAN_MS, fee, penalty } = require('../services/config');
const { wallet, addTx } = require('../services/wallet');
const { payFromLocked } = require('../services/loanRules');

const router = express.Router();
router.use(requireAuth);
router.use(applyLoanRules); // makes sure late / lost loans are up to date first

function describe(db, loan) {
  const book = db.books.find((b) => b.id === loan.bookId);
  const lender = db.users.find((u) => u.id === loan.lenderId);
  const borrower = db.users.find((u) => u.id === loan.borrowerId);
  return {
    ...loan,
    bookTitle: book ? book.title : 'Deleted book',
    lenderName: lender ? lender.name : '',
    borrowerName: borrower ? borrower.name : '',
  };
}

// POST /api/loans   body: { bookId }   -> ask to borrow a book
router.post('/', (req, res) => {
  const db = load();
  const book = db.books.find((b) => b.id === req.body.bookId);
  const me = db.users.find((u) => u.id === req.user.id);

  if (!book || book.mode !== 'lend' || book.status !== 'available') {
    return res.status(400).json({ message: 'Book is not available to borrow' });
  }
  if (book.ownerId === me.id) {
    return res.status(400).json({ message: 'This is your own book' });
  }
  const already = db.loans.find(
    (l) => l.bookId === book.id && l.borrowerId === me.id && ['requested', 'active', 'overdue'].includes(l.status)
  );
  if (already) {
    return res.status(400).json({ message: 'You already requested or borrowed this book' });
  }

  const f = fee(book.price);
  const p = penalty(book.price);
  if (wallet(me).balance < f + p) {
    return res.status(400).json({
      message: `Not enough money in your wallet. You need Rs ${f + p} (fee Rs ${f} + deposit Rs ${p}).`,
    });
  }

  const loan = {
    id: newId(),
    bookId: book.id,
    lenderId: book.ownerId,
    borrowerId: me.id,
    price: book.price,
    fee: f,
    penalty: p,
    lockedAmount: 0,
    status: 'requested', // requested | rejected | active | overdue | returned | lost
    returnRequested: false,
    requestedAt: new Date().toISOString(),
    dueDate: null,
  };
  db.loans.push(loan);
  save(db);
  res.json(describe(db, loan));
});

// GET /api/loans/borrowed  -> books I borrow
router.get('/borrowed', (req, res) => {
  const db = load();
  const list = db.loans.filter((l) => l.borrowerId === req.user.id).reverse();
  res.json(list.map((l) => describe(db, l)));
});

// GET /api/loans/lent  -> books I lend to others
router.get('/lent', (req, res) => {
  const db = load();
  const list = db.loans.filter((l) => l.lenderId === req.user.id).reverse();
  res.json(list.map((l) => describe(db, l)));
});

// PUT /api/loans/:id/approve   (lender) -> lock the borrower's money and start the loan
router.put('/:id/approve', (req, res) => {
  const db = load();
  const loan = db.loans.find((l) => l.id === req.params.id);
  if (!loan || loan.lenderId !== req.user.id) return res.status(404).json({ message: 'Loan not found' });
  if (loan.status !== 'requested') return res.status(400).json({ message: 'Already answered' });

  const book = db.books.find((b) => b.id === loan.bookId);
  const borrower = db.users.find((u) => u.id === loan.borrowerId);
  if (!book || book.status !== 'available') {
    return res.status(400).json({ message: 'This book is not available any more' });
  }

  const need = loan.fee + loan.penalty;
  const w = wallet(borrower);
  if (w.balance < need) {
    return res.status(400).json({ message: 'The borrower does not have enough money in the wallet' });
  }

  // lock the money
  w.balance -= need;
  w.locked += need;
  addTx(db, borrower.id, 'lock', need, `Held for borrowing "${book.title}"`);

  loan.lockedAmount = need;
  loan.status = 'active';
  loan.startDate = new Date().toISOString();
  loan.dueDate = new Date(Date.now() + LOAN_MS).toISOString();
  book.status = 'lent';

  // other people waiting for this book are declined
  db.loans.forEach((l) => {
    if (l.bookId === loan.bookId && l.id !== loan.id && l.status === 'requested') l.status = 'rejected';
  });

  save(db);
  res.json(describe(db, loan));
});

// PUT /api/loans/:id/reject   (lender)
router.put('/:id/reject', (req, res) => {
  const db = load();
  const loan = db.loans.find((l) => l.id === req.params.id);
  if (!loan || loan.lenderId !== req.user.id) return res.status(404).json({ message: 'Loan not found' });
  if (loan.status !== 'requested') return res.status(400).json({ message: 'Already answered' });
  loan.status = 'rejected';
  save(db);
  res.json(describe(db, loan));
});

// PUT /api/loans/:id/returned   (borrower) -> "I have returned the book"
router.put('/:id/returned', (req, res) => {
  const db = load();
  const loan = db.loans.find((l) => l.id === req.params.id);
  if (!loan || loan.borrowerId !== req.user.id) return res.status(404).json({ message: 'Loan not found' });
  if (!['active', 'overdue'].includes(loan.status)) {
    return res.status(400).json({ message: 'This loan is not running' });
  }
  loan.returnRequested = true;
  save(db);
  res.json(describe(db, loan));
});

// PUT /api/loans/:id/received   (lender) -> "I got my book back" -> settle the money
router.put('/:id/received', (req, res) => {
  const db = load();
  const loan = db.loans.find((l) => l.id === req.params.id);
  if (!loan || loan.lenderId !== req.user.id) return res.status(404).json({ message: 'Loan not found' });
  if (!['active', 'overdue'].includes(loan.status)) {
    return res.status(400).json({ message: 'This loan is not running' });
  }

  const book = db.books.find((b) => b.id === loan.bookId);
  const borrower = db.users.find((u) => u.id === loan.borrowerId);
  const lender = db.users.find((u) => u.id === loan.lenderId);
  const title = book ? book.title : 'a book';

  if (loan.status === 'active') {
    // On time: lender gets the fee, borrower gets the penalty deposit back
    payFromLocked(db, loan, borrower, lender, loan.fee, 'fee_paid', 'fee_received', `Borrowing fee for "${title}"`);
    wallet(borrower).locked -= loan.penalty;
    wallet(borrower).balance += loan.penalty;
    addTx(db, borrower.id, 'release', loan.penalty, `Deposit returned for "${title}"`);
    loan.lockedAmount = 0;
  }
  // If it was overdue, the fee and penalty were already paid to the lender.

  loan.late = loan.status === 'overdue';
  loan.status = 'returned';
  loan.returnedAt = new Date().toISOString();
  if (book) book.status = 'available';

  save(db);
  res.json(describe(db, loan));
});

// POST /api/loans/:id/dispute  -> report issue with loan
router.post('/:id/dispute', (req, res) => {
  const { reason } = req.body;
  const db = load();
  const loan = db.loans.find((l) => l.id === req.params.id);
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  if (loan.borrowerId !== req.user.id && loan.lenderId !== req.user.id) {
    return res.status(403).json({ message: 'Unauthorized' });
  }

  loan.status = 'disputed';
  loan.disputeReason = reason || 'Issue reported by user';
  loan.disputedByUserId = req.user.id;
  loan.disputedAt = new Date().toISOString();

  save(db);
  res.json(describe(db, loan));
});

module.exports = router;
