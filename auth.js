// ---------- สลับหน้า ----------
function hideAllPages() {
  ['welcomePage','signupPage','loginPage','appPage']
    .forEach(id => document.getElementById(id).classList.add('hidden'));
}
function showWelcome() {
  hideAllPages();
  document.getElementById('welcomePage').classList.remove('hidden');
}
function showSignup() {
  hideAllPages(); clearSignupForm();
  document.getElementById('signupPage').classList.remove('hidden');
}
function showLogin() {
  hideAllPages(); clearLoginForm();
  document.getElementById('loginPage').classList.remove('hidden');
}
function showApp() {
  hideAllPages();
  document.getElementById('appPage').classList.remove('hidden');
  document.getElementById('userDisplay').textContent =
    `${currentUser.first} ${currentUser.last}`;
  loadUserData();
  goToPage('overview');
  renderAll();
}

// ---------- เปลี่ยนหน้าภายในแอป ----------
function goToPage(page) {
  document.querySelectorAll('.page-section').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.remove('hidden');
  document.querySelectorAll('.nav-btn[data-page]').forEach(btn => btn.classList.remove('active'));
  const activeBtn = document.querySelector(`.nav-btn[data-page="${page}"]`);
  if (activeBtn) activeBtn.classList.add('active');
  if (page === 'settings' && currentUser) {
    const el = document.getElementById('settingsName');
    if (el) el.textContent = `${currentUser.first} ${currentUser.last}`;
  }
  if (page === 'ledger') renderLedger();
  if (page === 'overview') renderStudents();
}

// ---------- ฟอร์มสมัคร ----------
function setFieldError(id, show) {
  const el = document.getElementById(id);
  if (show) el.classList.add('show'); else el.classList.remove('show');
}
function clearSignupForm() {
  ['suFirst','suLast','suPin'].forEach(id => document.getElementById(id).value = '');
  ['errSuFirst','errSuLast','errSuPin'].forEach(id => {
    setFieldError(id, false);
    document.getElementById(id).textContent = 'กรุณากรอกข้อมูลช่องนี้';
  });
}
function clearLoginForm() {
  ['liFirst','liLast','liPin'].forEach(id => document.getElementById(id).value = '');
  ['errLiFirst','errLiLast','errLiPin'].forEach(id => setFieldError(id, false));
  document.getElementById('loginFormError').classList.remove('show');
}

function handleSignup() {
  const first = document.getElementById('suFirst').value.trim();
  const last  = document.getElementById('suLast').value.trim();
  const pin   = document.getElementById('suPin').value.trim();

  const emptyFirst = !first, emptyLast = !last, emptyPin = !pin;
  setFieldError('errSuFirst', emptyFirst);
  setFieldError('errSuLast', emptyLast);
  setFieldError('errSuPin', emptyPin);

  let pinInvalid = false;
  const pinErrEl = document.getElementById('errSuPin');
  if (!emptyPin && !/^\d{4}$/.test(pin)) {
    pinInvalid = true;
    pinErrEl.textContent = 'รหัสผ่านต้องเป็นตัวเลข 4 หลัก';
    pinErrEl.classList.add('show');
  } else if (!emptyPin) {
    pinErrEl.textContent = 'กรุณากรอกข้อมูลช่องนี้';
  }
  if (emptyFirst || emptyLast || emptyPin || pinInvalid) return;

  const exists = users.some(u =>
    u.first.toLowerCase() === first.toLowerCase() &&
    u.last.toLowerCase() === last.toLowerCase()
  );
  if (exists) {
    const el = document.getElementById('errSuFirst');
    el.textContent = 'ชื่อ–นามสกุลนี้มีบัญชีอยู่แล้ว';
    el.classList.add('show');
    return;
  }

  const newUser = { id: uid(), first, last, pin };
  users.push(newUser);
  saveUsers();
  currentUser = newUser;
  saveSession(newUser.id);
  showApp();
}

// ---------- ฟอร์มเข้าใช้ ----------
function handleLogin() {
  const first = document.getElementById('liFirst').value.trim();
  const last  = document.getElementById('liLast').value.trim();
  const pin   = document.getElementById('liPin').value.trim();

  ['errLiFirst','errLiLast','errLiPin'].forEach(id => setFieldError(id, false));
  document.getElementById('loginFormError').classList.remove('show');

  const emptyFirst = !first, emptyLast = !last, emptyPin = !pin;
  setFieldError('errLiFirst', emptyFirst);
  setFieldError('errLiLast', emptyLast);
  setFieldError('errLiPin', emptyPin);
  if (emptyFirst || emptyLast || emptyPin) return;

  const found = users.find(u =>
    u.first.toLowerCase() === first.toLowerCase() &&
    u.last.toLowerCase() === last.toLowerCase() &&
    u.pin === pin
  );
  if (!found) {
    document.getElementById('loginFormError').classList.add('show');
    return;
  }
  currentUser = found;
  saveSession(found.id);
  showApp();
}

// ---------- ลงชื่อออก ----------
function handleLogout() {
  currentUser = null;
  state = { students: [], transactions: [] };
  saveSession(null);
  showLogin();
}

// ---------- นักเรียน / รายการ ----------
function addStudent() {
  const name = document.getElementById('studentName').value.trim();
  const cls  = document.getElementById('studentClass').value.trim();
  if (!name) { alert('กรุณากรอกชื่อนักเรียน'); return; }
  state.students.push({ id: uid(), name, className: cls });
  saveUserData();
  document.getElementById('studentName').value = '';
  document.getElementById('studentClass').value = '';
  renderAll();
  goToPage('overview');
}
function deleteStudent(id) {
  const s = findStudent(id);
  if (!s) return;
  if (!confirm(`ลบนักเรียน "${s.name}" และรายการทั้งหมด?`)) return;
  state.students = state.students.filter(x => x.id !== id);
  state.transactions = state.transactions.filter(t => t.studentId !== id);
  saveUserData();
  renderAll();
}

// ---------- แสดงผล ----------
function renderStudents() {
  const q = document.getElementById('searchStudent').value.trim().toLowerCase();
  const list = document.getElementById('studentList');
  const students = state.students.filter(s =>
    s.name.toLowerCase().includes(q) || (s.className || '').toLowerCase().includes(q)
  );
  if (students.length === 0) {
    list.innerHTML = '<li class="empty">ยังไม่มีนักเรียน</li>';
    return;
  }
  list.innerHTML = students.map(s => {
    const bal = studentBalance(s.id);
    return `
      <li class="student-item">
        <div>
          <div class="student-name">${escapeHtml(s.name)}</div>
          <div class="student-meta">${escapeHtml(s.className || '-')}</div>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <span class="balance">${fmt(bal)} ฿</span>
          <button class="btn btn-danger btn-sm" onclick="deleteStudent('${s.id}')">ลบ</button>
        </div>
      </li>`;
  }).join('');
}

function renderLedger() {
  const sel = document.getElementById('ledgerStudent').value;
  const tbody = document.getElementById('ledgerTable');
  let txs = [...state.transactions];
  if (sel !== 'all') txs = txs.filter(t => t.studentId === sel);
  txs.sort((a, b) => {
    const da = a.date || '', db = b.date || '';
    if (da !== db) return da.localeCompare(db);
    return String(a.id).localeCompare(String(b.id));
  });
  if (txs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">ยังไม่มีรายการ</td></tr>';
    return;
  }
  const running = {};
  let grandDeposit = 0, grandTotal = 0;
  const rows = txs.map(t => {
    const s = findStudent(t.studentId);
    const name = s ? s.name : '(ถูกลบ)';
    const prev = running[t.studentId] || 0;
    const depositAmount = t.type === 'deposit' ? t.amount : 0;
    const newBal = t.type === 'deposit' ? prev + t.amount : prev - t.amount;
    running[t.studentId] = newBal;
    grandDeposit += depositAmount;
    grandTotal += t.amount;
    return `
      <tr>
        <td>${escapeHtml(formatThaiDate(t.date))}</td>
        <td>${escapeHtml(name)}</td>
        <td class="num">${fmt(prev)}</td>
        <td class="num">${fmt(depositAmount)}</td>
        <td class="num">${fmt(newBal)}</td>
        <td>${escapeHtml(t.receiver || '-')}</td>
      </tr>`;
  }).join('');
  tbody.innerHTML = rows + `
    <tr class="total-row">
      <td colspan="3">รวม</td>
      <td class="num">${fmt(grandDeposit)}</td>
      <td class="num">${fmt(grandTotal)}</td>
      <td></td>
    </tr>`;
}

function renderSummary() {
  const total = state.transactions.reduce(
    (sum, t) => sum + (t.type === 'deposit' ? t.amount : -t.amount), 0
  );
  document.getElementById('statStudents').textContent = state.students.length;
  document.getElementById('statTotal').textContent = fmt(total) + ' ฿';
  document.getElementById('statTx').textContent = state.transactions.length;
}

function renderSelects() {
  const prev = document.getElementById('ledgerStudent').value;
  const optionsAll = state.students.length
    ? state.students.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')
    : '';
  document.getElementById('ledgerStudent').innerHTML =
    '<option value="all">นักเรียนทุกคน</option>' + optionsAll;
  if (prev === 'all' || state.students.some(s => s.id === prev)) {
    document.getElementById('ledgerStudent').value = prev;
  }
}

function renderAll() {
  renderSummary();
  renderSelects();
  renderStudents();
  renderLedger();
}
