// ---------- ค่าคงที่ ----------
const USERS_KEY = 'savings-users-v1';
const SESSION_KEY = 'savings-session-v1';
const DATA_PREFIX = 'savings-data-v2-';

let users = [];
let currentUser = null;
let state = { students: [], transactions: [] };

// ---------- ตัวช่วย ----------
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = n => Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const todayStr = () => new Date().toISOString().slice(0, 10);
const escapeHtml = str => String(str).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const THAI_MONTHS = [
  'มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
  'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'
];
function formatThaiDate(iso) {
  if (!iso) return '-';
  const p = iso.split('-');
  if (p.length !== 3) return iso;
  const y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
  if (!y || !m || !d) return iso;
  return `${d} ${THAI_MONTHS[m - 1]} ${y + 543}`;
}

// ---------- ผู้ใช้ ----------
function loadUsers() {
  try { users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); }
  catch { users = []; }
}
function saveUsers() { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
function loadSession() {
  try {
    const sid = localStorage.getItem(SESSION_KEY);
    if (sid) currentUser = users.find(u => u.id === sid) || null;
  } catch { currentUser = null; }
}
function saveSession(id) {
  if (id) localStorage.setItem(SESSION_KEY, id);
  else localStorage.removeItem(SESSION_KEY);
}

// ---------- ข้อมูลการออม ----------
function loadUserData() {
  if (!currentUser) { state = { students: [], transactions: [] }; return; }
  try {
    state = JSON.parse(localStorage.getItem(DATA_PREFIX + currentUser.id) || 'null')
      || { students: [], transactions: [] };
  } catch {
    state = { students: [], transactions: [] };
  }
}
function saveUserData() {
  if (!currentUser) return;
  localStorage.setItem(DATA_PREFIX + currentUser.id, JSON.stringify(state));
}

// ---------- ค้นหา/ยอด ----------
function findStudent(id) { return state.students.find(s => s.id === id); }
function findStudentByName(name) {
  const key = name.trim().toLowerCase();
  return state.students.find(s => s.name.trim().toLowerCase() === key) || null;
}
function studentBalance(id) {
  return state.transactions
    .filter(t => t.studentId === id)
    .reduce((sum, t) => sum + (t.type === 'deposit' ? t.amount : -t.amount), 0);
}
