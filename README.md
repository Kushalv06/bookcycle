# BookCycle – Swap, Lend and Borrow Books (Mobile Application)

Mini project – Mobile Application Development Lab, Dept. of CSE, DSCE.
**Frontend:** React Native (JavaScript) · **Backend:** Express (Node.js) · **Storage:** JSON file · **Tool:** Android Studio

---

## 1. The idea

BookCycle keeps books in use in two ways.

**A. Swap (exchange).** Person 1 has finished a book and wants another. Person 2 has finished a book and wants Person 1's. They swap. A book can be listed for swapping **only if the owner has completely finished reading it**. The person asking for a book must offer one of their own finished books in return.

**B. Lend / Borrow (rare books).** Some books are not available in shops. The owner lists the book with its actual price **P**. Another user can borrow it:

| Item | Rule |
|---|---|
| Borrowing fee | **P ÷ 5** (1/5 of the price), paid to the owner |
| Late penalty | **P ÷ 3** (1/3 of the price), paid to the owner if the book is not returned in time |
| Wallet hold | When the owner approves, **fee + penalty** is held (locked) in the borrower's wallet |
| Lost book | If still not returned after an extra waiting time, the borrower pays the rest of the price (owner gets the full price in total) |

**Wallet:** every user has a wallet with *available* money and *held* money. New users get ₹500 of virtual demo money. (No real payments: this is a simulation for the lab.)

### Example: book price ₹600
Fee = ₹120, penalty = ₹200, held in wallet = ₹320.
- **Returned on time:** owner gets ₹120, borrower gets ₹200 deposit back (total cost ₹120).
- **Returned late:** owner gets ₹120 + ₹200 = ₹320 (total cost ₹320).
- **Never returned:** owner gets the full ₹600 in total; the borrower's balance can go negative.

### Loan steps
1. Borrower taps **Request to Borrow** (wallet must cover fee + penalty).
2. Owner **approves** → money is held, due date starts (14 days).
3. Borrower taps **I have returned the book**.
4. Owner taps **Confirm book received** → money is settled and the book is available again.

Late and lost checks run automatically whenever loans or the wallet are opened (no timer needed).

## 2. SDG alignment

| SDG | Target | How BookCycle helps |
|---|---|---|
| **SDG 12 – Responsible Consumption and Production** | 12.5: reduce waste through reuse | Books are swapped and lent instead of thrown away or bought new |
| **SDG 4 – Quality Education** | 4.1 / 4.5: access to education | Students get costly or rare books by swapping, or for 1/5 of the price |
| SDG 11 (supporting) | 11.6: reduce environmental impact | Local reading community, less waste |

## 3. Screens

| Tab / screen | Purpose |
|---|---|
| Login / Register | Create account (gets ₹500 demo wallet) |
| **Browse** | Toggle **Swap** / **Borrow**; search; ⭐ *Perfect match* badge; 💎 *Rare* badge and fee on borrow books |
| Book Details | Swap: choose your finished book to offer. Borrow: see fee, penalty, held amount, your wallet |
| **Add Book** | Choose *Swap* (tick "finished reading") or *Lend* (enter price, rare toggle, earnings preview) |
| **My Books** | Your books with status: Available / Exchanged / With a borrower / Lost |
| **Activity** | *Swaps* (received / sent, accept / reject) and *Loans* (borrowing / lending, approve, return, confirm) |
| **Wallet** | Available and held money, add demo money, rules, history |
| Profile (👤 top right) | Details, **Want List**, SDG message, logout |

**Perfect match:** a user's Want List holds books they want. If you own a finished book that the owner wants, their books show ⭐ in your Browse list.

## 4. Architecture

```
 React Native app  ──HTTP + JSON──►  Express server (port 5000)  ──►  data/db.json
```

```
BookCycle/
├── backend/
│   ├── server.js              starts Express, mounts the routes
│   ├── db.js                  read / write data/db.json
│   ├── seed.js                demo users and books (npm run seed)
│   ├── middleware/            auth.js (login token), loanRules.js (late/lost check)
│   ├── services/
│   │   ├── config.js          THE RULES: fee 1/5, penalty 1/3, loan period, demo mode
│   │   ├── wallet.js          wallet + history helpers
│   │   ├── loanRules.js       overdue and lost logic
│   │   └── security.js        password hash, tokens
│   └── routes/                auth, books, requests (swaps), loans, wallet, wants
└── mobile/
    ├── App.js
    └── src/
        ├── config.js          BACKEND ADDRESS (only file to edit)
        ├── api/api.js         every call to the backend
        ├── context/AuthContext.js
        ├── navigation/AppNavigator.js
        ├── components/        Button, Input, BookCard, Segmented
        └── screens/           12 screens
```
Layers: **Screens** → **api.js** → **routes** → **services** (rules) → **db.js**.

### API list (all except register/login/config need the login token)

| Method | URL | Description |
|---|---|---|
| GET | /api/config | loan period, demo mode |
| POST | /api/auth/register, /login | account |
| GET | /api/books?mode=exchange\|lend&search= | books of others |
| GET | /api/books/mine | my books |
| POST | /api/books | add (swap needs `finishedReading: true`; lend needs `price`) |
| DELETE | /api/books/:id | delete (not while lent out) |
| POST | /api/requests | request a swap `{bookId, offeredBookId, message}` |
| GET | /api/requests/received, /sent | swap requests |
| PUT | /api/requests/:id | accept / reject |
| GET | /api/wallet | balance, held, history |
| POST | /api/wallet/add | add demo money |
| POST | /api/loans | request to borrow `{bookId}` |
| GET | /api/loans/borrowed, /lent | my loans |
| PUT | /api/loans/:id/approve, /reject | owner answers |
| PUT | /api/loans/:id/returned | borrower: "I returned it" |
| PUT | /api/loans/:id/received | owner: "I got it back" (settles money) |
| GET / PUT | /api/wants | want list |

---

## 5. Setup, step by step

**Prerequisites:** Node.js 18+, JDK 17, Android Studio with an emulator, `ANDROID_HOME` set
(official guide: https://reactnative.dev/docs/set-up-your-development-environment → Android).

### Step 1 – Backend
```bash
cd BookCycle/backend
npm install
npm run seed      # optional: demo users and books (password 1234 for all)
npm start         # or:  npm run demo   (loans last 2 minutes, see section 7)
```
Open `http://localhost:5000/` → you should see `{"message":"BookCycle API is running"}`. Keep it running.

Demo logins after `npm run seed`: `asha@demo.com`, `ravi@demo.com`, `meera@demo.com`.

### Step 2 – React Native project
```bash
cd BookCycle
npx @react-native-community/cli init BookCycleApp
cd BookCycleApp
npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage
```

### Step 3 – Copy the code
Copy `mobile/src/` and `mobile/App.js` into `BookCycleApp/` (delete the generated `App.tsx`).

### Step 4 – Run
1. Android Studio → **Open** → `BookCycleApp/android` → wait for Gradle sync → start the emulator.
2. In `BookCycleApp`: `npx react-native start` (terminal 1), `npx react-native run-android` (terminal 2).

## 6. Connecting the app to the backend

Set the address in `mobile/src/config.js`:

| Where the app runs | Address | Why |
|---|---|---|
| Android Studio emulator (default) | `http://10.0.2.2:5000` | inside the emulator `localhost` is the emulator itself; `10.0.2.2` is the laptop |
| Real phone, same Wi-Fi | `http://<laptop-IP>:5000` and `USE_REAL_PHONE = true` | allow port 5000 in the firewall |
| Real phone, USB | `adb reverse tcp:5000 tcp:5000` then `http://localhost:5000` | no IP needed |

The server listens on `0.0.0.0` and uses `cors()`. Plain `http://` works in debug builds; for a release build add `android:usesCleartextTraffic="true"` to `<application>` in `AndroidManifest.xml`.
Test: open `http://10.0.2.2:5000/` in the emulator browser.

## 7. Demo script for Review 2

Start the backend with **`npm run demo`** so a loan lasts **2 minutes** (and "lost" after 2 more). Run `npm run seed` first for ready-made users.

**Swap**
1. Log in as **Ravi** → Browse → Swap: Asha's books show ⭐ Perfect match (Asha wants *Operating Systems*, which Ravi owns).
2. Open *Data Structures* → choose *Operating Systems* as the offer → Request Swap.
3. Log in as **Asha** → Activity → Swaps → Received → Accept. Both books show *Exchanged ✔*.
4. Try Add Book → Swap without the "finished reading" switch → the app refuses.

**Borrow, on time**
5. Log in as **Asha** → Browse → Borrow → *Selected Poems* (₹600: fee ₹120, held ₹320) → Request.
6. Log in as **Meera** → Activity → Loans → Lending → Approve. Asha's Wallet: available ₹180, held ₹320.
7. Asha: *I have returned the book*. Meera: *Confirm book received*. Asha ends with ₹380 (paid only ₹120); Meera gains ₹120.

**Borrow, late**
8. Ravi lends *Signals and Systems* (₹450: fee ₹90, penalty ₹150). Meera borrows it, Ravi approves.
9. Wait 2 minutes without returning, then open Wallet / Loans: status **OVERDUE**, ₹240 moved to Ravi.
10. Wait 2 more minutes: status **LOST**, the borrower is charged the rest (₹210), the book is marked lost.

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot reach the server" | Backend not running, or wrong address in `config.js` |
| Works on emulator, not phone | `USE_REAL_PHONE = true`, correct IP, same Wi-Fi, firewall, or use `adb reverse` |
| "Unable to resolve module" | Run the `npm install` from Step 2, then `npx react-native start --reset-cache` |
| Gradle / SDK errors | JDK 17 and `ANDROID_HOME` per the official guide |
| Fresh start | Stop the server, run `npm run seed` again |

## 9. Limits and future work
- The wallet is virtual; real payments would need a payment gateway and compliance.
- Data is a JSON file; MongoDB or MySQL can replace `db.js`.
- Ideas: book photos, in-app chat, location search, push notifications, ratings.
