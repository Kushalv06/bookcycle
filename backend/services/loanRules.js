// The "time" rules of lending. No timer or scheduler is needed:
// we simply check every loan whenever someone opens the loans or wallet.
//
//  1. Due date passes, book not returned  -> OVERDUE
//        the borrower's locked money (fee + penalty) goes to the lender
//  2. Still not returned after the extra waiting time -> LOST
//        the borrower pays the rest of the book's price, the book is marked lost
const { LOST_AFTER_MS } = require('./config');
const { wallet, addTx } = require('./wallet');

// Move money that is locked in the borrower's wallet to the lender
function payFromLocked(db, loan, borrower, lender, amount, paidType, receivedType, note) {
  wallet(borrower).locked -= amount;
  wallet(lender).balance += amount;
  addTx(db, borrower.id, paidType, amount, note);
  addTx(db, lender.id, receivedType, amount, note);
}

// Returns true if anything changed (so the caller knows to save)
function processLoans(db) {
  const now = Date.now();
  let changed = false;

  db.loans.forEach((loan) => {
    const borrower = db.users.find((u) => u.id === loan.borrowerId);
    const lender = db.users.find((u) => u.id === loan.lenderId);
    const book = db.books.find((b) => b.id === loan.bookId);
    if (!borrower || !lender) return;
    const title = book ? book.title : 'a book';

    // 1) late: due date has passed and borrower has not already returned the book
    if (loan.status === 'active' && !loan.returnRequested && now > Date.parse(loan.dueDate)) {
      payFromLocked(db, loan, borrower, lender, loan.fee, 'fee_paid', 'fee_received', `Borrowing fee for "${title}"`);
      payFromLocked(db, loan, borrower, lender, loan.penalty, 'penalty_paid', 'penalty_received', `Late penalty for "${title}"`);
      loan.lockedAmount = 0;
      loan.status = 'overdue';
      changed = true;
    }

    // 2) lost: very late
    if (loan.status === 'overdue' && now > Date.parse(loan.dueDate) + LOST_AFTER_MS) {
      const rest = loan.price - loan.fee - loan.penalty; // so the lender gets the full price in total
      wallet(borrower).balance -= rest; // can go below zero: the borrower now "owes" money
      wallet(lender).balance += rest;
      addTx(db, borrower.id, 'lost_paid', rest, `Lost book "${title}"`);
      addTx(db, lender.id, 'lost_received', rest, `Lost book "${title}"`);
      loan.status = 'lost';
      if (book) book.status = 'lost';
      changed = true;
    }
  });

  return changed;
}

module.exports = { processLoans, payFromLocked };
