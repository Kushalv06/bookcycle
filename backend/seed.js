// npm run seed
// Wipes data/db.json and fills it with 4 demo users, books, pre-created active loans, and swap requests.
// Every demo user has the password:  1234
const { save, newId, empty, exists, load } = require('./db');
const { hash, newSalt, newToken } = require('./services/security');
const { wallet, addTx } = require('./services/wallet');
const { LOAN_MS, fee, penalty } = require('./services/config');

function runSeed() {
  const db = empty();

  function addUser(name, email, city, wants, isAdmin = false) {
    const salt = newSalt();
    const user = {
      id: newId(),
      name,
      email,
      city,
      salt,
      passwordHash: hash('1234', salt),
      token: newToken(),
      wants,
      isAdmin,
    };
    wallet(user);
    db.users.push(user);
    return user;
  }

  const asha = addUser('Asha', 'asha@demo.com', 'Bengaluru', ['Operating Systems']);
  const ravi = addUser('Ravi', 'ravi@demo.com', 'Bengaluru', ['Data Structures']);
  const meera = addUser('Meera', 'meera@demo.com', 'Bengaluru', []);
  const admin = addUser('Admin Moderator', 'admin@demo.com', 'Bengaluru', [], true);

  function swapBook(owner, title, author, category, status = 'available') {
    const book = {
      id: newId(),
      title,
      author,
      category,
      condition: 'Good',
      mode: 'exchange',
      finishedReading: true,
      ownerId: owner.id,
      status,
    };
    db.books.push(book);
    return book;
  }

  function lendBook(owner, title, author, category, price, rare, status = 'available') {
    const book = {
      id: newId(),
      title,
      author,
      category,
      condition: 'Good',
      mode: 'lend',
      price,
      rare,
      ownerId: owner.id,
      status,
    };
    db.books.push(book);
    return book;
  }

  // Books
  const dataStruct = swapBook(asha, 'Data Structures', 'Mark Allen Weiss', 'Textbook', 'exchanged');
  const wingsOfFire = swapBook(asha, 'Wings of Fire', 'A. P. J. Abdul Kalam', 'Non-fiction', 'available');
  const opSystems = swapBook(ravi, 'Operating Systems', 'Galvin', 'Textbook', 'exchanged');
  const alchemist = swapBook(ravi, 'The Alchemist', 'Paulo Coelho', 'Fiction', 'available');

  const selectedPoems = lendBook(meera, 'Selected Poems (Out of print)', 'R. K. Narayan', 'Other', 600, true, 'available');
  const signalsSystems = lendBook(ravi, 'Signals and Systems (1st Edition)', 'Oppenheim', 'Textbook', 450, true, 'lent');

  // Pre-created Accepted Swap Request (Asha offered Data Structures for Ravi's Operating Systems)
  db.requests.push({
    id: newId(),
    bookId: opSystems.id,
    offeredBookId: dataStruct.id,
    fromUserId: asha.id,
    toUserId: ravi.id,
    message: 'Let us exchange textbooks for this semester!',
    status: 'accepted',
  });

  // Pre-created Active Loan (Asha borrowed Ravi's Signals & Systems)
  const f = fee(signalsSystems.price); // 90
  const p = penalty(signalsSystems.price); // 150
  const lockedAmt = f + p; // 240

  // Lock Asha's wallet funds in Escrow
  const ashaWallet = wallet(asha);
  ashaWallet.balance -= lockedAmt;
  ashaWallet.locked += lockedAmt;
  addTx(db, asha.id, 'lock', lockedAmt, `Held for borrowing "${signalsSystems.title}"`);

  db.loans.push({
    id: newId(),
    bookId: signalsSystems.id,
    lenderId: ravi.id,
    borrowerId: asha.id,
    price: signalsSystems.price,
    fee: f,
    penalty: p,
    lockedAmount: lockedAmt,
    status: 'active',
    returnRequested: false,
    requestedAt: new Date().toISOString(),
    startDate: new Date().toISOString(),
    dueDate: new Date(Date.now() + LOAN_MS).toISOString(),
  });

  // Pre-created Pending Loan Request (Asha requested Selected Poems from Meera)
  db.loans.push({
    id: newId(),
    bookId: selectedPoems.id,
    lenderId: meera.id,
    borrowerId: asha.id,
    price: selectedPoems.price,
    fee: fee(selectedPoems.price),
    penalty: penalty(selectedPoems.price),
    lockedAmount: 0,
    status: 'requested',
    returnRequested: false,
    requestedAt: new Date().toISOString(),
    dueDate: null,
  });

  save(db);
  console.log('Demo data ready with pre-created active loan and accepted swap!');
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
