// Runs the late/lost checks before loan and wallet routes, so numbers are always up to date.
const { load, save } = require('../db');
const { processLoans } = require('../services/loanRules');

module.exports = function applyLoanRules(req, res, next) {
  const db = load();
  if (processLoans(db)) save(db);
  next();
};
