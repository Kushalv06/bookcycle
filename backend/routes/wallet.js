// Wallet: see balance and history, add (demo) money
const express = require('express');
const { load, save } = require('../db');
const requireAuth = require('../middleware/auth');
const applyLoanRules = require('../middleware/loanRules');
const { wallet, addTx } = require('../services/wallet');

const router = express.Router();
router.use(requireAuth);
router.use(applyLoanRules);

// GET /api/wallet
router.get('/', (req, res) => {
  const db = load();
  const user = db.users.find((u) => u.id === req.user.id);
  const w = wallet(user);
  const history = db.transactions
    .filter((t) => t.userId === user.id)
    .reverse()
    .slice(0, 30);
  save(db); // in case an old user just got a wallet
  res.json({ balance: w.balance, locked: w.locked, transactions: history });
});

// POST /api/wallet/add   body: { amount }
// DEMO ONLY: no real payment happens, the money is virtual.
router.post('/add', (req, res) => {
  const amount = Math.round(Number(req.body.amount));
  if (!amount || amount < 1 || amount > 10000) {
    return res.status(400).json({ message: 'Enter an amount between 1 and 10000' });
  }
  const db = load();
  const user = db.users.find((u) => u.id === req.user.id);
  wallet(user).balance += amount;
  addTx(db, user.id, 'topup', amount, 'Money added (demo)');
  save(db);
  res.json({ balance: user.wallet.balance, locked: user.wallet.locked });
});

module.exports = router;
