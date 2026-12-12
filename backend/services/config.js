// All the rules of the lending system are here, in one place.
//
//   fee     = 1/5 of the book's price   (paid to the lender)
//   penalty = 1/3 of the book's price   (paid to the lender if the book is late)
//
// Start the server with  npm run demo  to make the loan period 2 minutes
// instead of 14 days, so you can show a late return live in the review.

const DEMO = process.env.DEMO === '1' || process.argv.includes('--demo');
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

module.exports = {
  DEMO,
  START_BALANCE: 500, // free demo money every new user gets (Rs)
  LOAN_MS: DEMO ? 2 * MINUTE : 14 * DAY, // time allowed to keep the book
  LOST_AFTER_MS: DEMO ? 2 * MINUTE : 7 * DAY, // extra time after the due date before the book is "lost"
  loanText: DEMO ? '2 minutes (demo mode)' : '14 days',
  lostText: DEMO ? '2 minutes (demo mode)' : '7 days',

  fee: (price) => Math.round(price / 5),
  penalty: (price) => Math.round(price / 3),
};
