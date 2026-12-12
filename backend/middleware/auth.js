// Checks the "Authorization: Bearer <token>" header on protected routes
// and attaches the logged-in user to req.user.
const { load } = require('../db');

module.exports = function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');
  const user = load().users.find((u) => u.token && u.token === token);

  if (!user) {
    return res.status(401).json({ message: 'Please log in again' });
  }
  req.user = user;
  next();
};
