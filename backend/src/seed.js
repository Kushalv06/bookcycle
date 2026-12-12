// npm run seed  -> wipes the data file and loads demo readers + books for the review/demo
const bcrypt = require('bcryptjs');
const db = require('./db');

db.reset();
const now = Date.now();
const hash = bcrypt.hashSync('demo1234', 10);

const users = [
  { name: 'Demo Reader', email: 'demo@bookcycle.app', city: 'Bengaluru' },
  { name: 'Ananya Rao', email: 'ananya@bookcycle.app', city: 'Bengaluru' },
  { name: 'Rahul Mehta', email: 'rahul@bookcycle.app', city: 'Bengaluru' },
].map((u) => ({ id: db.newId(), ...u, passwordHash: hash, createdAt: new Date(now).toISOString() }));
db.data.users.push(...users);

const [demo, ananya, rahul] = users;
const books = [
  [demo, 'Wings of Fire', 'A. P. J. Abdul Kalam', 'Non-fiction', 'Good', 'Autobiography of the Missile Man of India.'],
  [demo, 'Introduction to Algorithms', 'Cormen, Leiserson, Rivest, Stein', 'Textbook', 'Fair', 'Classic CLRS. Some highlighting in early chapters.'],
  [ananya, 'The Alchemist', 'Paulo Coelho', 'Fiction', 'Like new', 'Read once. A story about following your dreams.'],
  [ananya, 'Clean Code', 'Robert C. Martin', 'Technology', 'Good', 'A handbook of agile software craftsmanship.'],
  [ananya, 'A Brief History of Time', 'Stephen Hawking', 'Science', 'Good', 'From the Big Bang to black holes.'],
  [rahul, 'Atomic Habits', 'James Clear', 'Self-help', 'Like new', 'Tiny changes, remarkable results.'],
  [rahul, 'Operating System Concepts', 'Silberschatz, Galvin, Gagne', 'Textbook', 'Fair', 'The dinosaur book. Great for the OS course.'],
  [rahul, 'Malgudi Days', 'R. K. Narayan', 'Fiction', 'Good', 'Short stories set in a fictional South Indian town.'],
  [rahul, 'Sapiens', 'Yuval Noah Harari', 'Non-fiction', 'Good', 'A brief history of humankind.'],
].map(([owner, title, author, genre, condition, description], i) => ({
  id: db.newId(),
  ownerId: owner.id,
  title,
  author,
  genre,
  condition,
  description,
  status: 'available',
  timesExchanged: 0,
  createdAt: new Date(now - i * 60000).toISOString(),
}));
db.data.books.push(...books);

db.save();
console.log('Seeded demo data.');
console.log('Login with: demo@bookcycle.app / demo1234');
console.log('Other readers: ananya@bookcycle.app, rahul@bookcycle.app (same password)');
