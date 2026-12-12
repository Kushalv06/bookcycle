// Password hashing and token creation (shared by the routes and the seed script)
const crypto = require('crypto');

function hash(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 32, 'sha256').toString('hex');
}

function newSalt() {
  return crypto.randomBytes(8).toString('hex');
}

function newToken() {
  return crypto.randomBytes(24).toString('hex');
}

module.exports = { hash, newSalt, newToken };
