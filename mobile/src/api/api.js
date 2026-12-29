// All communication with the Express backend lives in this one file.
import { getApiUrl } from '../config';

let token = null;
export function setToken(newToken) {
  token = newToken;
}

// One helper that every call uses
async function request(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(getApiUrl() + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    // fetch fails only when the server cannot be reached at all
    throw new Error('Cannot reach the server. Is the backend running? Check Server Address in settings.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}

export const api = {
  // rules shown in the app (loan period, demo mode)
  getConfig: () => request('/config'),

  // auth
  register: (form) => request('/auth/register', 'POST', form),
  login: (email, password) => request('/auth/login', 'POST', { email, password }),

  // books   mode = 'exchange' | 'lend'
  getBooks: (mode = 'exchange', search = '') =>
    request('/books?mode=' + mode + '&search=' + encodeURIComponent(search)),
  getMyBooks: () => request('/books/mine'),
  addBook: (book) => request('/books', 'POST', book),
  deleteBook: (id) => request('/books/' + id, 'DELETE'),

  // swap requests
  requestBook: (bookId, offeredBookId, message) =>
    request('/requests', 'POST', { bookId, offeredBookId, message }),
  getReceived: () => request('/requests/received'),
  getSent: () => request('/requests/sent'),
  answerRequest: (id, status) => request('/requests/' + id, 'PUT', { status }),

  // wallet
  getWallet: () => request('/wallet'),
  addMoney: (amount) => request('/wallet/add', 'POST', { amount }),

  // loans (lend / borrow)
  requestLoan: (bookId) => request('/loans', 'POST', { bookId }),
  getBorrowed: () => request('/loans/borrowed'),
  getLent: () => request('/loans/lent'),
  approveLoan: (id) => request('/loans/' + id + '/approve', 'PUT'),
  rejectLoan: (id) => request('/loans/' + id + '/reject', 'PUT'),
  markReturned: (id) => request('/loans/' + id + '/returned', 'PUT'),
  confirmReceived: (id) => request('/loans/' + id + '/received', 'PUT'),

  // want list
  getWants: () => request('/wants'),
  saveWants: (wants) => request('/wants', 'PUT', { wants }),

  // disputes & admin
  disputeRequest: (id, reason) => request('/requests/' + id + '/dispute', 'POST', { reason }),
  disputeLoan: (id, reason) => request('/loans/' + id + '/dispute', 'POST', { reason }),
  getAdminDisputes: () => request('/admin/disputes'),
  resolveAdminRequestDispute: (id, action) =>
    request('/admin/disputes/requests/' + id + '/resolve', 'PUT', { action }),
  resolveAdminLoanDispute: (id, action) =>
    request('/admin/disputes/loans/' + id + '/resolve', 'PUT', { action }),
};
