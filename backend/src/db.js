// Tiny JSON-file "database". Keeps the project easy to run (no DB install needed)
// and easy to explain in a viva. Swap for MongoDB/SQLite later without touching routes much.
const fs = require('fs');
const path = require('path');

const FILE = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'db.json');
const blank = () => ({ users: [], books: [], exchanges: [] });

function load() {
  try {
    return { ...blank(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
  } catch {
    return blank();
  }
}

let data = load();

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, FILE); // atomic write, avoids a half-written file
}

module.exports = {
  get data() {
    return data;
  },
  save,
  reset() {
    data = blank();
    save();
  },
  newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },
};
