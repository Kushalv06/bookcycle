// Wallet helpers. Money is always a whole number of rupees.
//
// Each user has:
//   balance = money they can spend
//   locked  = money held safely while they are borrowing a book
const { START_BALANCE } = require('./config');
const { newId } = require('../db');

function wallet(user) {
  if (!user.wallet) user.wallet = { balance: START_BALANCE, locked: 0 };
  return user.wallet;
}

// Writes one line in the wallet history.
// type: topup | lock | release | fee_paid | fee_received | penalty_paid |
//       penalty_received | lost_paid | lost_received
function addTx(db, userId, type, amount, note) {
  db.transactions.push({
    id: newId(),
    userId,
    type,
    amount, // always positive; the type tells if it is money in or out
    note,
    date: new Date().toISOString(),
  });
}

module.exports = { wallet, addTx };
