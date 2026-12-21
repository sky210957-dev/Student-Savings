let selectedType = null;

function selectType(type) {
  selectedType = type;
  document.getElementById('btnSave').className =
    'type-btn' + (type === 'deposit' ? ' selected-save' : '');
  document.getElementById('btnWithdraw').className =
    'type-btn' + (type === 'withdraw' ? ' selected-withdraw' : '');
  document.getElementById('errType').classList.remove('show');
}

function updateBalanceHint() {
  const name = document.getElementById('depositorName').value.trim();
  const hint = document.getElementById('balanceHint');
  if (!name) { hint.textContent = ''; return; }
  const s = findStudentByName(name);
  hint.textContent = s
    ? `ยอดคงเหลือปัจจุบัน: ${fmt(studentBalance(s.id))} บาท`
    : 'ยังไม่มีชื่อนี้ในระบบ (จะไม่สามารถบันทึกได้)';
}

function handleConfirm() {
  const nameInput   = document.getElementById('depositorName');
  const amountInput = document.getElementById('amount');
  const name      = nameInput.value.trim();
  const amountRaw = amountInput.value.trim();

  ['errName','errType','errAmount'].forEach(id =>
    document.getElementById(id).classList.remove('show'));
  document.getElementById('successMsg').classList.remove('show');

  const emptyName   = !name;
  const emptyAmount = !amountRaw;
  if (emptyName)   document.getElementById('errName').classList.add('show');
  if (emptyAmount) document.getElementById('errAmount').classList.add('show');
  if (!selectedType) document.getElementById('errType').classList.add('show');

  if (emptyName || emptyAmount || !selectedType) return;

  const amount = parseFloat(amountRaw);
  if (!amount || amount <= 0) {
    const el = document.getElementById('errAmount');
    el.textContent = 'กรุณาใส่จำนวนเงินที่มากกว่า 0';
    el.classList.add('show');
    return;
  }

  const student = findStudentByName(name);
  if (!student) {
    const el = document.getElementById('errName');
    el.textContent = 'ไม่พบชื่อนักเรียนนี้ในระบบ';
    el.classList.add('show');
    return;
  }

  if (selectedType === 'withdraw') {
    const bal = studentBalance(student.id);
    if (amount > bal) {
      const el = document.getElementById('errAmount');
      el.textContent = `ยอดเงินไม่พอถอน (คงเหลือ ${fmt(bal)} บาท)`;
      el.classList.add('show');
      return;
    }
  }

  state.transactions.push({
    id: uid(),
    studentId: student.id,
    type: selectedType,
    amount,
    date: todayStr(),
    receiver: `${currentUser.first} ${currentUser.last}`,
    note: ''
  });
  saveUserData();

  const verb = selectedType === 'deposit' ? 'ออม' : 'ถอน';
  const msg = document.getElementById('successMsg');
  msg.textContent = `✅ บันทึกการ${verb} ${fmt(amount)} บาท ของ ${student.name} เรียบร้อย`;
  msg.classList.add('show');

  nameInput.value = '';
  amountInput.value = '';
  selectedType = null;
  document.getElementById('btnSave').className = 'type-btn';
  document.getElementById('btnWithdraw').className = 'type-btn';
  document.getElementById('balanceHint').textContent = '';
  document.getElementById('errName').textContent = 'กรุณาใส่ข้อมูล';
  document.getElementById('errAmount').textContent = 'กรุณาใส่ข้อมูล';

  renderHistory();
}

function renderHistory() {
  const list = document.getElementById('historyList');
  if (!state.transactions.length) {
    list.innerHTML = '<div class="empty">ยังไม่มีรายการ</div>';
    return;
  }
  const txs = [...state.transactions]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id))
    .slice(0, 10);
  list.innerHTML = txs.map(t => {
    const s = state.students.find(x => x.id === t.studentId);
    const isSave = t.type === 'deposit';
    return `
      <div class="history-item">
        <div>
          <div class="h-name">${escapeHtml(s ? s.name : '(ถูกลบ)')}</div>
          <div class="h-meta">${escapeHtml(formatThaiDate(t.date))} · ${isSave ? 'ออม' : 'ถอน'}</div>
        </div>
        <div class="${isSave ? 'h-amount-save' : 'h-amount-withdraw'}">
          ${isSave ? '+' : '−'}${fmt(t.amount)} ฿
        </div>
      </div>`;
  }).join('');
}

// ---------- เริ่มต้น ----------
(function init() {
  loadUsers();
  loadSession();
  document.getElementById('depositorName').addEventListener('input', updateBalanceHint);

  if (!currentUser) {
    document.getElementById('teacherFormCard').innerHTML = `
      <div style="text-align:center;padding:30px 10px">
        <h2 style="color:#b45309;margin-bottom:10px">⚠️ ยังไม่ได้ลงชื่อเข้าใช้</h2>
        <p style="color:#64748b;line-height:1.6">
          กรุณาเปิด <a href="index.html" style="color:#0f766e;font-weight:600">เว็บหลัก</a>
          เพื่อสมัคร/ลงชื่อเข้าใช้ก่อน
        </p>
      </div>`;
    document.getElementById('historyList').innerHTML = '';
  } else {
    loadUserData();
    renderHistory();
  }
})();
