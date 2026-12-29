// npm run seed
// Wipes data/db.json and fills it with 3 demo users and some books.
// Every demo user has the password:  1234
const { load, save, newId, empty, exists } = require('./db');
const { hash, newSalt, newToken } = require('./services/security');
const { wallet } = require('./services/wallet');

function runSeed() {
  const db = empty();

  function addUser(name, email, city, wants, isAdmin = false) {
    const salt = newSalt();
    const user = { id: newId(), name, email, city, salt, passwordHash: hash('1234', salt), token: newToken(), wants, isAdmin };
    wallet(user);
    db.users.push(user);
    return user;
  }

  const asha = addUser('Asha', 'asha@demo.com', 'Bengaluru', ['Operating Systems']);
  const ravi = addUser('Ravi', 'ravi@demo.com', 'Bengaluru', ['Data Structures']);
  const meera = addUser('Meera', 'meera@demo.com', 'Bengaluru', []);
  const admin = addUser('Admin Moderator', 'admin@demo.com', 'Bengaluru', [], true);

  function swapBook(owner, title, author, category) {
    db.books.push({
      id: newId(), title, author, category, condition: 'Good', mode: 'exchange',
      finishedReading: true, ownerId: owner.id, status: 'available',
    });
  }

  function lendBook(owner, title, author, category, price, rare) {
    db.books.push({
      id: newId(), title, author, category, condition: 'Good', mode: 'lend',
      price, rare, ownerId: owner.id, status: 'available',
    });
  }

  // Books to swap (both have finished reading them)
  swapBook(asha, 'Data Structures', 'Mark Allen Weiss', 'Textbook');
  swapBook(asha, 'Wings of Fire', 'A. P. J. Abdul Kalam', 'Non-fiction');
  swapBook(ravi, 'Operating Systems', 'Galvin', 'Textbook');
  swapBook(ravi, 'The Alchemist', 'Paulo Coelho', 'Fiction');

  // Rare books to lend (fee = 1/5 of price, penalty = 1/3 of price)
  lendBook(meera, 'Selected Poems (Out of print)', 'R. K. Narayan', 'Other', 600, true);
  lendBook(ravi, 'Signals and Systems (1st Edition)', 'Oppenheim', 'Textbook', 450, true);

  save(db);
  console.log('Demo data ready. Logins: asha@demo.com, ravi@demo.com, meera@demo.com  (password 1234)');
}

function seedIfEmpty() {
  if (!exists() || load().users.length === 0) {
    runSeed();
  }
}

if (require.main === module) {
  runSeed();
}

module.exports = { runSeed, seedIfEmpty };
