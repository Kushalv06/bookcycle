// A very small "database": everything is kept in data/db.json.
// No MongoDB/MySQL install needed, so the project is easy to run and explain.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data', 'db.json');

// users, books, swap requests, loans (lend/borrow) and wallet history
function empty() {
  return { users: [], books: [], requests: [], loans: [], transactions: [] };
}

function load() {
  try {
    return { ...empty(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
  } catch (e) {
    return empty();
  }
}

function save(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

function exists() {
  return fs.existsSync(FILE);
}

// Small helper to make ids like "k3j2h1x9a"
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

module.exports = { load, save, newId, empty, exists };
