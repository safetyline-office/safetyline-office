'use strict';
/* Safety line — 3D virtual office. Vanilla JS, no dependencies, saves on the device. */

const KEY = 'safetyline_office_v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = p => p + '_' + Math.random().toString(36).slice(2, 9);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
}
function fmtStamp(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function dayDiff(iso) {
  if (!iso) return null;
  const a = new Date(iso + 'T00:00:00'), b = new Date(todayISO() + 'T00:00:00');
  if (isNaN(a)) return null;
  return Math.round((a - b) / 86400000);
}

const STATUSES = [
  { id: 'new',    label: 'جديدة',           color: '#8aa0b8' },
  { id: 'doing',  label: 'قيد التنفيذ',      color: '#4aa3ff' },
  { id: 'review', label: 'بانتظار المراجعة', color: '#f5b942' },
  { id: 'done',   label: 'مكتملة',           color: '#2fb3a5' }
];
const statusOf = id => STATUSES.find(s => s.id === id) || STATUSES[0];
const AVAIL = { available: 'متاح', busy: 'مشغول', away: 'بعيد' };
const KIND = { owner: 'المالك', demo: 'ديمو', member: 'حساب حقيقي', ai: 'مساعد AI' };
const STAGES = ['جديد', 'تم التواصل', 'عرض سعر', 'تفاوض', 'تم البيع', 'خسارة'];

const SLOTS = {
  a:    { x: 4,  y: 5,  w: 28, h: 26, label: 'شمال أعلى' },
  b:    { x: 36, y: 5,  w: 28, h: 26, label: 'وسط أعلى' },
  c:    { x: 68, y: 5,  w: 28, h: 26, label: 'يمين أعلى' },
  meet: { x: 30, y: 36, w: 40, h: 19, label: 'غرفة الاجتماعات' },
  d:    { x: 4,  y: 60, w: 28, h: 26, label: 'شمال أسفل' },
  e:    { x: 36, y: 60, w: 28, h: 26, label: 'وسط أسفل' },
  f:    { x: 68, y: 60, w: 28, h: 26, label: 'يمين أسفل' },
  hall: { x: 36, y: 89, w: 28, h: 9,  label: 'الاستقبال' }
};

const AVATARS = [
  { skin: '#e3b58f', hair: '#2a2320', shirt: '#4aa3ff' },
  { skin: '#c98d63', hair: '#1d1815', shirt: '#2fb3a5' },
  { skin: '#efc7a4', hair: '#4a3a2c', shirt: '#e8604c' },
  { skin: '#b97a52', hair: '#12100e', shirt: '#b98cff' },
  { skin: '#e8bd96', hair: '#3a2f28', shirt: '#5fd08a' },
  { skin: '#d7a273', hair: '#241c16', shirt: '#f5b942' }
];

function demoState() {
  const now = Date.now();
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  return {
    version: 1,
    settings: {
      company: 'Safety line',
      tagline: 'بوابات إنذار سرقة الملابس',
      goals: ['متابعة التسليم', 'تنظيم الفريق', 'إدارة المبيعات'],
      enableLeads: true,
      enableClient: false,
      view: '3d',
      role: 'owner'
    },
    departments: [
      { id: 'd_admin',       name: 'الإدارة',           color: '#f5b942', slot: 'a',    desc: 'قرارات وأسعار وصلاحيات', demo: true },
      { id: 'd_sales',       name: 'المبيعات',          color: '#4aa3ff', slot: 'b',    desc: 'عروض أسعار ومتابعة عملاء', demo: true },
      { id: 'd_orders',      name: 'الأوردرات الجديدة', color: '#2fb3a5', slot: 'c',    desc: 'استلام الطلبات وتأكيدها', demo: true },
      { id: 'd_marketing',   name: 'التسويق',           color: '#b98cff', slot: 'd',    desc: 'حملات ومحتوى', demo: true },
      { id: 'd_maintenance', name: 'الصيانة',           color: '#e8604c', slot: 'e',    desc: 'إصلاح وتركيب البوابات', demo: true },
      { id: 'd_shipping',    name: 'الشحن',             color: '#5fd08a', slot: 'f',    desc: 'تسليم للعملاء والمحافظات', demo: true }
    ],
    people: [
      { id: 'p_owner', name: 'إبراهيم شحاتة', role: 'المالك', deptId: 'd_admin', kind: 'owner', availability: 'available',
        responsibilities: ['الأسعار والتفاوض', 'متابعة التسليم', 'قرارات الشراء'], avatar: AVATARS[0], lastUpdate: now - 3600e3, demo: false },
      { id: 'p_sales', name: 'موظف مبيعات', role: 'مسؤول مبيعات', deptId: 'd_sales', kind: 'demo', availability: 'available',
        responsibilities: ['عروض الأسعار', 'زيارات المحلات', 'متابعة العملاء'], avatar: AVATARS[1], lastUpdate: now - 7200e3, demo: true },
      { id: 'p_orders', name: 'مسؤول أوردرات', role: 'مسؤول طلبات', deptId: 'd_orders', kind: 'demo', availability: 'busy',
        responsibilities: ['تأكيد الطلبات', 'تسجيل الدفعات', 'التنسيق مع الشحن'], avatar: AVATARS[2], lastUpdate: now - 5400e3, demo: true },
      { id: 'p_marketing', name: 'مسؤول تسويق', role: 'مسؤول تسويق', deptId: 'd_marketing', kind: 'demo', availability: 'away',
        responsibilities: ['حملات السوشيال', 'تصوير المنتجات', 'عروض المواسم'], avatar: AVATARS[3], lastUpdate: now - 86400e3, demo: true },
      { id: 'p_maint', name: 'فني صيانة', role: 'فني صيانة', deptId: 'd_maintenance', kind: 'demo', availability: 'busy',
        responsibilities: ['تركيب البوابات', 'إصلاح الأعطال', 'تقارير الزيارات'], avatar: AVATARS[4], lastUpdate: now - 10800e3, demo: true },
      { id: 'p_ship', name: 'مسؤول شحن', role: 'مسؤول شحن', deptId: 'd_shipping', kind: 'demo', availability: 'available',
        responsibilities: ['تجهيز الشحنات', 'متابعة شركات النقل', 'إثبات التسليم'], avatar: AVATARS[5], lastUpdate: now - 9000e3, demo: true }
    ],
    projects: [
      { id: 'pr_ramadan', name: 'عرض رمضان', clientName: '—' },
      { id: 'pr_nour', name: 'توريد محل النور', clientName: 'محل النور' },
      { id: 'pr_maint', name: 'صيانة دورية', clientName: '—' }
    ],
    tasks: [
      { id: 't_quote', title: 'تجهيز عرض سعر لبوابة ٤ أبواب', project: 'pr_ramadan', deptId: 'd_sales', ownerId: 'p_sales',
        due: d(0), status: 'doing', output: 'ملف عرض سعر PDF', waitingOwner: false, demo: true,
        history: [{ at: now - 7200e3, fromDept: 'd_admin', toDept: 'd_sales', fromPerson: 'p_owner', toPerson: 'p_sales',
          delivered: 'قائمة الموديلات والأسعار', next: 'تجهيز العرض وإرساله للمالك قبل نهاية اليوم' }] },
      { id: 't_nour', title: 'زيارة محل النور لقياس المدخل', project: 'pr_nour', deptId: 'd_admin', ownerId: 'p_owner',
        due: d(-2), status: 'new', output: 'قياسات + صورة الموقع', waitingOwner: true, demo: true, history: [] },
      { id: 't_install', title: 'تركيب بوابة عميل المعادي', project: 'pr_maint', deptId: 'd_maintenance', ownerId: 'p_maint',
        due: d(-1), status: 'doing', output: 'تقرير تركيب موقّع', waitingOwner: false, demo: true,
        history: [{ at: now - 172800e3, fromDept: 'd_orders', toDept: 'd_maintenance', fromPerson: 'p_orders', toPerson: 'p_maint',
          delivered: 'عنوان العميل والموعد', next: 'التركيب والتوقيع على استلام الشغل' }] },
      { id: 't_ship', title: 'تغليف وشحن ٣ بوابات للمنصورة', project: 'pr_nour', deptId: 'd_shipping', ownerId: 'p_ship',
        due: d(1), status: 'review', output: 'بوليصة شحن + إثبات تسليم', waitingOwner: true, demo: true,
        history: [{ at: now - 3600e3, fromDept: 'd_orders', toDept: 'd_shipping', fromPerson: 'p_orders', toPerson: 'p_ship',
          delivered: 'فاتورة مؤكدة وبيانات العميل', next: 'الشحن وتحديث حالة التسليم' }] },
      { id: 't_content', title: 'تصوير البوابات للمحتوى', project: 'pr_ramadan', deptId: 'd_marketing', ownerId: 'p_marketing',
        due: d(0), status: 'new', output: '١٠ صور + فيديو قصير', waitingOwner: false, demo: true, history: [] },
      { id: 't_order12', title: 'تأكيد أوردر ١٢ بوابة من التاجر', project: 'pr_ramadan', deptId: 'd_orders', ownerId: 'p_orders',
        due: d(2), status: 'done', output: 'فاتورة مؤكدة', waitingOwner: false, demo: true,
        history: [{ at: now - 90000e3, fromDept: 'd_sales', toDept: 'd_orders', fromPerson: 'p_sales', toPerson: 'p_orders',
          delivered: 'اتفاق التاجر على السعر', next: 'إصدار الفاتورة وتأكيد الدفع' }] }
    ],
    leads: [
      { id: 'l1', name: 'محل النور — المنصورة', stage: 'عرض سعر', lastContact: d(-1), nextAction: 'متابعة العرض', nextAt: d(1), demo: true },
      { id: 'l2', name: 'تاجر ملابس — طنطا', stage: 'تم التواصل', lastContact: d(-3), nextAction: 'زيارة ومعاينة', nextAt: d(0), demo: true },
      { id: 'l3', name: 'سلسلة محلات — القاهرة', stage: 'تفاوض', lastContact: d(0), nextAction: 'قرار المالك على الخصم', nextAt: d(2), demo: true }
    ],
    meta: { createdAt: now, savedAt: now }
  };
}

/* ---------- state ---------- */
let state = null;

function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
  if (!raw) return demoState();
  try {
    const s = JSON.parse(raw);
    if (!s || !s.settings || !Array.isArray(s.departments) || !Array.isArray(s.people)) return demoState();
    s.tasks = Array.isArray(s.tasks) ? s.tasks : [];
    s.leads = Array.isArray(s.leads) ? s.leads : [];
    s.projects = Array.isArray(s.projects) ? s.projects : [];
    s.meta = s.meta || { createdAt: Date.now() };
    return s;
  } catch (e) { return demoState(); }
}

function storageOK() {
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; }
}

function save(silent) {
  state.meta.savedAt = Date.now();
  const el = $('#saveState');
  if (el) { el.textContent = 'جاري الحفظ…'; el.classList.add('saving'); }
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    if (el) { el.textContent = 'تعذّر الحفظ'; el.classList.remove('saving'); }
    toast('تعذّر الحفظ على الجهاز. نزّل نسخة احتياطية من الإعدادات.');
    return;
  }
  if (el) {
    setTimeout(() => { el.textContent = 'محفوظ ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); el.classList.remove('saving'); }, 180);
  }
  if (!silent) { /* quiet by default */ }
}

/* ---------- lookups ---------- */
const deptById = id => state.departments.find(d => d.id === id);
const personById = id => state.people.find(p => p.id === id);
const projectById = id => state.projects.find(p => p.id === id);
const tasksOfPerson = id => state.tasks.filter(t => t.ownerId === id && t.status !== 'done');
const tasksOfDept = id => state.tasks.filter(t => t.deptId === id && t.status !== 'done');
function initials(name) { return (name || '؟').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(''); }
function isLate(t) { const dd = dayDiff(t.due); return dd !== null && dd < 0 && t.status !== 'done'; }
function isToday(t) { return t.due === todayISO() && t.status !== 'done'; }

/* ---------- helpers ---------- */
function hexA(hex, a) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#4aa3ff');
  if (!m) return 'rgba(74,163,255,' + a + ')';
  return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')';
}
function setRect(el, s) {
  el.style.left = s.x + '%'; el.style.top = s.y + '%';
  el.style.width = s.w + '%'; el.style.height = s.h + '%';
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2400);
}

/* ---------- render: shell ---------- */
function renderShell() {
  $('#brandCompany').textContent = state.settings.company || 'شركتي';
  $('#brandTagline').textContent = state.settings.tagline || '';
  $('#roleSelect').value = state.settings.role || 'owner';
  $('#viewToggle').textContent = state.settings.view === '2d' ? '3D' : '2D';
  document.title = (state.settings.company || 'المقر') + ' — المكتب الافتراضي';
  applyRole();
}

function applyRole() {
  const role = state.settings.role || 'owner';
  const banner = $('#roleBanner');
  $$('[data-owner-only]').forEach(el => { el.hidden = role !== 'owner'; });
  const tabs = { owner: ['office', 'board', 'today', 'team', 'settings'], team: ['office', 'board', 'today', 'team'], client: ['board', 'today'] };
  const allowed = tabs[role] || tabs.owner;
  $$('.tab').forEach(b => { b.hidden = !allowed.includes(b.dataset.view); });
  const cur = $('.tab.is-active');
  if (!cur || cur.hidden) { const first = $$('.tab').find(b => !b.hidden); if (first) switchView(first.dataset.view); }
  if (role === 'team') { banner.hidden = false; banner.textContent = 'وضع الفريق: بتشوف شغل كل الأقسام، وتقدر تحدّث حالة المهام وتسلّمها — الإعدادات للمالك بس.'; }
  else if (role === 'client') { banner.hidden = false; banner.textContent = 'وضع العميل: بيشوف مشروعه ومخرجاته فقط، ومش بيقدر يعدّل حاجة.'; }
  else { banner.hidden = true; }
}

function switchView(v) {
  $$('.tab').forEach(b => b.classList.toggle('is-active', b.dataset.view === v));
  $$('.view').forEach(s => s.classList.toggle('is-active', s.id === 'view-' + v));
  renderCurrent();
}

function renderCurrent() {
  const active = $('.view.is-active');
  if (!active) return;
  const id = active.id.replace('view-', '');
  if (id === 'office') renderOffice();
  if (id === 'board') renderBoard();
  if (id === 'today') renderToday();
  if (id === 'team') renderTeam();
  if (id === 'settings') renderSettings();
}

function renderAll() { renderShell(); renderCurrent(); }

/* ---------- render: office ---------- */
let focusDeptId = null;

function renderOffice() {
  const floor = $('#officeFloor');
  floor.innerHTML = '';
  const twoD = state.settings.view === '2d' || window.innerWidth < 640;

  const meet = document.createElement('div');
  meet.className = 'meet'; setRect(meet, SLOTS.meet);
  meet.innerHTML = '<div class="meet-table" style="left:50%;top:50%;width:86px;height:86px;margin:-43px 0 0 -43px"></div>' +
    '<div class="meet-label">غرفة الاجتماعات</div>';
  floor.appendChild(meet);

  const hall = document.createElement('div');
  hall.className = 'meet'; setRect(hall, SLOTS.hall);
  hall.innerHTML = '<div class="meet-label">الاستقبال</div>';
  floor.appendChild(hall);

  state.departments.forEach(dep => {
    const s = SLOTS[dep.slot] || SLOTS.a;
    const room = document.createElement('div');
    room.className = 'room';
    if (focusDeptId && focusDeptId !== dep.id) room.classList.add('is-dim');
    if (focusDeptId === dep.id) room.classList.add('is-focus');
    setRect(room, s);
    room.style.borderColor = hexA(dep.color, .38);
    room.style.background = hexA(dep.color, .09);
    room.innerHTML = '<div class="room-label">' + esc(dep.name) + '</div>' +
      '<div class="room-tag">' + tasksOfDept(dep.id).length + ' مهمة</div>';
    room.addEventListener('click', e => { if (e.target.closest('.anchor')) return; focusDept(dep.id); });
    floor.appendChild(room);

    state.people.filter(p => p.deptId === dep.id).forEach((p, i) => {
      const off = [[0.30, 0.52], [0.72, 0.52], [0.30, 0.92], [0.72, 0.92]][i % 4];
      const px = s.x + s.w * off[0];
      const py = s.y + s.h * off[1];

      const desk = document.createElement('div');
      desk.className = 'desk';
      desk.style.left = (px - 5) + '%'; desk.style.top = (py - 9) + '%';
      desk.style.width = '10%'; desk.style.height = '5%';
      desk.style.zIndex = 2;
      floor.appendChild(desk);

      const a = document.createElement('div');
      a.className = 'anchor';
      if (focusDeptId && focusDeptId !== dep.id) a.classList.add('is-dim');
      a.style.left = px + '%'; a.style.top = py + '%';
      a.style.zIndex = 10 + Math.round(py);
      const av = p.avatar || AVATARS[0];
      const dotCls = p.availability === 'busy' ? 'busy' : p.availability === 'away' ? 'away' : '';
      a.innerHTML = '<button class="billboard" data-person="' + p.id + '" title="' + esc(p.name + ' — ' + p.role) + '">' +
        '<div class="figure" style="--skin:' + av.skin + ';--shirt:' + av.shirt + ';--hair:' + av.hair + '">' +
        '<div class="hair"></div><div class="head"></div><div class="body"></div>' +
        '<div class="dot ' + dotCls + '"></div></div>' +
        '<div class="p-name">' + esc(p.name) + '</div></button>';
      floor.appendChild(a);
    });
  });

  floor.style.transform = twoD ? 'rotateX(0deg) rotateZ(0deg)' : 'rotateX(56deg) rotateZ(-36deg)';
  floor.style.borderRadius = twoD ? '18px' : '26px';
  $$('.billboard', floor).forEach(b => {
    b.style.transform = twoD ? 'rotateZ(0deg) rotateX(0deg)' : 'rotateZ(36deg) rotateX(-56deg)';
    b.addEventListener('click', ev => { ev.stopPropagation(); openPerson(b.dataset.person); });
  });

  const chips = $('#deptChips');
  chips.innerHTML = '';
  state.departments.forEach(d => {
    const b = document.createElement('button');
    b.className = 'chip' + (focusDeptId === d.id ? ' is-active' : '');
    b.textContent = d.name;
    b.onclick = () => focusDept(d.id);
    chips.appendChild(b);
  });
  $$('[data-focus="all"]').forEach(b => b.classList.toggle('is-active', !focusDeptId));

  renderMinimap();
  renderOfficeStats();
  renderOfficeFeed();
}

function focusDept(id) {
  focusDeptId = focusDeptId === id ? null : id;
  renderOffice();
  if (focusDeptId) openDept(focusDeptId);
  else closeDrawer();
}

function renderMinimap() {
  const wrap = $('#minimap');
  wrap.innerHTML = '';
  state.departments.forEach(d => {
    const el = document.createElement('button');
    el.className = 'mini-room';
    el.innerHTML = '<span class="count">' + tasksOfDept(d.id).length + '</span>' +
      '<span class="swatch" style="background:' + d.color + '"></span>' + esc(d.name);
    el.onclick = () => focusDept(d.id);
    wrap.appendChild(el);
  });
  const ppl = state.people.length;
  $('#mapCount').textContent = ppl + ' شخص · ' + state.departments.length + ' قسم';
}

function renderOfficeStats() {
  const late = state.tasks.filter(isLate).length;
  const today = state.tasks.filter(isToday).length;
  const owner = state.tasks.filter(t => t.waitingOwner && t.status !== 'done').length;
  $('#officeStats').innerHTML =
    '<div class="stat"><b style="color:#ff9c8c">' + late + '</b><span>متأخر</span></div>' +
    '<div class="stat"><b style="color:#f7d9a0">' + today + '</b><span>اليوم</span></div>' +
    '<div class="stat"><b style="color:#8de0d5">' + owner + '</b><span>قرار المالك</span></div>';
}

function renderOfficeFeed() {
  const items = [];
  state.tasks.forEach(t => (t.history || []).forEach(h => items.push({ t, h })));
  items.sort((a, b) => b.h.at - a.h.at);
  const ul = $('#officeFeed');
  if (!items.length) { ul.innerHTML = '<li class="muted">مفيش تسليمات لسه. ابدأ من لوحة المهام.</li>'; return; }
  ul.innerHTML = items.slice(0, 6).map(it => {
    const to = deptById(it.h.toDept);
    return '<li><strong>' + esc(it.t.title) + '</strong><br>' +
      (to ? 'تسليم لـ ' + esc(to.name) : 'تحديث') + ' — ' + esc(it.h.next || '') +
      '<time>' + fmtStamp(it.h.at) + '</time></li>';
  }).join('');
}

/* ---------- render: board ---------- */
function visibleTasks() {
  const role = state.settings.role;
  if (role === 'client') {
    const proj = state.projects.find(p => p.clientName && p.clientName !== '—') || state.projects[0];
    return state.tasks.filter(t => proj && t.project === proj.id);
  }
  return state.tasks.slice();
}

function renderBoard() {
  const board = $('#board');
  const tasks = visibleTasks();
  board.innerHTML = '';
  STATUSES.forEach(st => {
    const col = document.createElement('div');
    col.className = 'column';
    col.dataset.status = st.id;
    const list = tasks.filter(t => t.status === st.id);
    col.innerHTML = '<div class="col-head"><h3><span class="col-dot" style="background:' + st.color + '"></span>' +
      st.label + '</h3><span class="badge">' + list.length + '</span></div><div class="cards"></div>';
    const cards = $('.cards', col);
    if (!list.length) cards.innerHTML = '<div class="empty">مفيش مهام هنا</div>';
    list.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).forEach(t => cards.appendChild(taskCard(t)));
    if (state.settings.role !== 'client') {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', () => col.classList.remove('drop'));
      col.addEventListener('drop', e => {
        e.preventDefault(); col.classList.remove('drop');
        const id = e.dataTransfer.getData('text/plain');
        if (id) setStatus(id, st.id);
      });
    }
    board.appendChild(col);
  });
}

function taskCard(t) {
  const dep = deptById(t.deptId);
  const p = personById(t.ownerId);
  const el = document.createElement('div');
  el.className = 'card' + (isLate(t) ? ' overdue' : '');
  el.dataset.id = t.id;
  el.draggable = state.settings.role !== 'client';
  el.innerHTML =
    '<div class="card-title">' + esc(t.title) + '</div>' +
    '<div class="card-meta">' +
      (dep ? '<span class="pill" style="border-color:' + hexA(dep.color, .4) + ';color:' + dep.color + '">' + esc(dep.name) + '</span>' : '') +
      (t.due ? '<span class="pill ' + (isLate(t) ? 'late' : isToday(t) ? 'today' : '') + '">' + fmtDate(t.due) + '</span>' : '') +
      (t.waitingOwner ? '<span class="pill today">قرار المالك</span>' : '') +
      (t.demo ? '<span class="pill demo">ديمو</span>' : '') +
    '</div>' +
    '<div class="card-meta"><span class="owner-chip">' +
      (p ? '<span class="avatar-xs" style="background:' + (p.avatar ? p.avatar.shirt : '#4aa3ff') + '">' + esc(initials(p.name)) + '</span>' + esc(p.name) : 'بدون مسؤول') +
    '</span></div>' +
    (state.settings.role === 'client' ? '' :
      '<div class="card-actions">' +
        '<button class="mini-btn" data-act="handoff">تسليم</button>' +
        '<button class="mini-btn" data-act="next">' + nextLabel(t.status) + '</button>' +
      '</div>');
  el.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act) {
      e.stopPropagation();
      if (act.dataset.act === 'handoff') openHandoff(t.id);
      else advance(t.id);
      return;
    }
    openTask(t.id);
  });
  el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', t.id); el.classList.add('dragging'); });
  el.addEventListener('dragend', () => el.classList.remove('dragging'));
  return el;
}

function nextLabel(status) {
  if (status === 'new') return 'ابدأ';
  if (status === 'doing') return 'للمراجعة';
  if (status === 'review') return 'اعتماد';
  return 'إرجاع';
}

function advance(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  const order = ['new', 'doing', 'review', 'done'];
  const i = order.indexOf(t.status);
  t.status = i >= order.length - 1 ? 'new' : order[i + 1];
  save();
  toast('الحالة: ' + statusOf(t.status).label);
  renderCurrent();
}

function setStatus(id, status) {
  const t = state.tasks.find(x => x.id === id);
  if (!t || t.status === status) return;
  t.status = status;
  save();
  toast('اتنقلت لـ ' + statusOf(status).label);
  renderCurrent();
}

/* ---------- render: today ---------- */
function renderToday() {
  $('#todayDate').textContent = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tasks = visibleTasks();
  const late = tasks.filter(isLate);
  const today = tasks.filter(isToday);
  const owner = tasks.filter(t => t.waitingOwner && t.status !== 'done');
  $('#cntLate').textContent = late.length;
  $('#cntToday').textContent = today.length;
  $('#cntOwner').textContent = owner.length;
  fillList('#listLate', late, 'مفيش حاجة متأخرة. تمام.');
  fillList('#listToday', today, 'مفيش مهام مستحقة النهاردة.');
  fillList('#listOwner', owner, 'مفيش حاجة مستنية قرار منك.');
  renderLeads();
}

function fillList(sel, tasks, emptyMsg) {
  const box = $(sel);
  if (!tasks.length) { box.innerHTML = '<div class="empty">' + emptyMsg + '</div>'; return; }
  box.innerHTML = '';
  tasks.forEach(t => {
    const dep = deptById(t.deptId);
    const row = document.createElement('div');
    row.className = 'list-row';
    row.innerHTML = '<div><div class="t">' + esc(t.title) + '</div><div class="s">' +
      (dep ? esc(dep.name) : '') + ' · ' + (t.due ? fmtDate(t.due) : 'بدون موعد') + '</div></div>' +
      '<span class="badge ' + (isLate(t) ? 'danger' : 'warn') + '">' + statusOf(t.status).label + '</span>';
    row.onclick = () => openTask(t.id);
    box.appendChild(row);
  });
}

function renderLeads() {
  const panel = $('#leadsPanel');
  if (!state.settings.enableLeads || state.settings.role === 'client') { panel.hidden = true; return; }
  panel.hidden = false;
  const tbl = $('#leadsTable');
  tbl.innerHTML = '<thead><tr><th>العميل المحتمل</th><th>المرحلة</th><th>آخر تواصل</th><th>الإجراء التالي</th><th>موعده</th><th></th></tr></thead><tbody></tbody>';
  const body = $('tbody', tbl);
  if (!state.leads.length) {
    body.innerHTML = '<tr><td colspan="6" class="muted">مفيش عملاء محتملين مسجّلين.</td></tr>';
  }
  state.leads.forEach(l => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td>' + esc(l.name) + '</td>' +
      '<td><span class="pill">' + esc(l.stage) + '</span></td>' +
      '<td>' + fmtDate(l.lastContact) + '</td>' +
      '<td>' + esc(l.nextAction || '—') + '</td>' +
      '<td>' + fmtDate(l.nextAt) + '</td>' +
      '<td><button class="mini-btn" data-edit="' + l.id + '">تعديل</button></td>';
    $('[data-edit]', tr).onclick = () => openLead(l.id);
    body.appendChild(tr);
  });
}

/* ---------- render: team ---------- */
function renderTeam() {
  const grid = $('#teamGrid');
  grid.innerHTML = '';
  state.people.forEach(p => {
    const dep = deptById(p.deptId);
    const av = p.avatar || AVATARS[0];
    const my = tasksOfPerson(p.id);
    const card = document.createElement('div');
    card.className = 'person-card';
    card.innerHTML =
      '<div class="person-top"><div class="avatar" style="background:' + av.shirt + '">' + esc(initials(p.name)) + '</div>' +
      '<div><h3>' + esc(p.name) + '</h3><p>' + esc(p.role) + (dep ? ' · ' + esc(dep.name) : '') + '</p></div></div>' +
      '<div class="tags">' +
        '<span class="pill" style="color:' + (p.kind === 'demo' ? '#9fb4c6' : '#8de0d5') + '">' + (KIND[p.kind] || 'ديمو') + '</span>' +
        '<span class="pill">' + (AVAIL[p.availability] || 'متاح') + '</span>' +
        '<span class="pill">' + my.length + ' مهمة مفتوحة</span>' +
      '</div>' +
      '<ul class="resp">' + (p.responsibilities || []).map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
      '<div class="person-tasks">' + (my.length ? my.slice(0, 3).map(t =>
        '<div class="pt" data-task="' + t.id + '"><span>' + esc(t.title) + '</span><span class="muted">' + statusOf(t.status).label + '</span></div>').join('')
        : '<div class="muted">مفيش مهام مفتوحة</div>') + '</div>' +
      '<div class="person-foot"><span>آخر تحديث: ' + fmtStamp(p.lastUpdate) + '</span>' +
      '<button class="mini-btn" data-open="' + p.id + '">البطاقة</button></div>';
    $$('[data-task]', card).forEach(el => el.onclick = () => openTask(el.dataset.task));
    $('[data-open]', card).onclick = () => openPerson(p.id);
    grid.appendChild(card);
  });
}

/* ---------- render: settings ---------- */
function renderSettings() {
  const s = state.settings;
  $('#setCompany').value = s.company || '';
  $('#setTagline').value = s.tagline || '';
  $('#setGoals').value = (s.goals || []).join('\n');
  $('#setLeads').checked = !!s.enableLeads;
  $('#setClient').checked = !!s.enableClient;

  const dl = $('#deptList');
  dl.innerHTML = '';
  state.departments.forEach(d => {
    const n = state.people.filter(p => p.deptId === d.id).length;
    const item = document.createElement('div');
    item.className = 'item';
    item.innerHTML = '<div><div class="name"><span class="swatch" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + d.color + ';margin-inline-end:6px"></span>' + esc(d.name) + '</div>' +
      '<div class="sub">' + esc(d.desc || '') + ' · ' + n + ' شخص · ' + ((SLOTS[d.slot] || {}).label || '') + '</div></div>' +
      '<div class="item-actions"><button class="mini-btn" data-edit="' + d.id + '">تعديل</button></div>';
    $('[data-edit]', item).onclick = () => openDeptEditor(d.id);
    dl.appendChild(item);
  });

  const pl = $('#peopleList');
  pl.innerHTML = '';
  state.people.forEach(p => {
    const dep = deptById(p.deptId);
    const item = document.createElement('div');
    item.className = 'item';
    item.innerHTML = '<div><div class="name">' + esc(p.name) + '</div><div class="sub">' + esc(p.role) +
      (dep ? ' · ' + esc(dep.name) : '') + ' · ' + (KIND[p.kind] || 'ديمو') + '</div></div>' +
      '<div class="item-actions"><button class="mini-btn" data-edit="' + p.id + '">تعديل</button></div>';
    $('[data-edit]', item).onclick = () => openPersonEditor(p.id);
    pl.appendChild(item);
  });

  const integrations = [
    { name: 'Google Calendar', desc: 'مواعيد المهام والاجتماعات' },
    { name: 'WhatsApp', desc: 'تنبيهات الفريق' },
    { name: 'Gmail', desc: 'رسائل العملاء' }
  ];
  $('#integrations').innerHTML = integrations.map(i =>
    '<div class="item"><div><div class="name">' + i.name + '</div><div class="sub">' + i.desc + '</div></div>' +
    '<button class="btn small ghost" disabled>غير متصل</button></div>').join('');

  const badge = $('#storageBadge');
  badge.textContent = storageOK() ? 'يعمل' : 'متعطّل';
  badge.className = 'badge ' + (storageOK() ? 'ok' : 'danger');
}

/* ---------- drawer ---------- */
function openDrawer(title, html) {
  $('#drawerTitle').textContent = title;
  $('#drawerBody').innerHTML = html;
  $('#drawer').hidden = false;
  $('#scrim').hidden = false;
}
function closeDrawer() {
  $('#drawer').hidden = true;
  $('#scrim').hidden = true;
}

function openPerson(id) {
  const p = personById(id);
  if (!p) return;
  const dep = deptById(p.deptId);
  const my = tasksOfPerson(id);
  const owner = state.settings.role === 'owner';
  openDrawer(p.name,
    '<div class="d-row"><span>المسمى</span><span>' + esc(p.role) + '</span></div>' +
    '<div class="d-row"><span>القسم</span><span>' + (dep ? esc(dep.name) : '—') + '</span></div>' +
    '<div class="d-row"><span>النوع</span><span>' + (KIND[p.kind] || 'ديمو') + '</span></div>' +
    '<div class="d-row"><span>آخر تحديث</span><span>' + fmtStamp(p.lastUpdate) + '</span></div>' +
    '<div class="section-title">حالة التوفر</div>' +
    '<div class="chips">' + Object.keys(AVAIL).map(k =>
      '<button class="chip ' + (p.availability === k ? 'is-active' : '') + '" data-avail="' + k + '">' + AVAIL[k] + '</button>').join('') + '</div>' +
    '<div class="section-title">المسؤوليات</div>' +
    '<ul class="resp">' + (p.responsibilities || []).map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
    '<div class="section-title">المهام الحالية (' + my.length + ')</div>' +
    '<div class="list">' + (my.length ? my.map(t =>
      '<div class="list-row" data-task="' + t.id + '"><div><div class="t">' + esc(t.title) + '</div>' +
      '<div class="s">' + statusOf(t.status).label + ' · ' + (t.due ? fmtDate(t.due) : 'بدون موعد') + '</div></div></div>').join('')
      : '<div class="empty">مفيش مهام مفتوحة</div>') + '</div>' +
    (owner ? '<div class="row-actions"><button class="btn small" id="dEditPerson">تعديل البيانات</button>' +
      '<button class="btn small primary" id="dAssignTask">إسناد مهمة</button></div>' : ''));

  $$('[data-avail]').forEach(b => b.onclick = () => {
    p.availability = b.dataset.avail; p.lastUpdate = Date.now(); save();
    renderCurrent(); openPerson(id);
  });
  $$('[data-task]').forEach(el => el.onclick = () => openTask(el.dataset.task));
  const ep = $('#dEditPerson'); if (ep) ep.onclick = () => openPersonEditor(id);
  const at = $('#dAssignTask'); if (at) at.onclick = () => openTaskEditor(null, { ownerId: id, deptId: p.deptId });
}

function openTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  const dep = deptById(t.deptId);
  const p = personById(t.ownerId);
  const proj = projectById(t.project);
  const owner = state.settings.role === 'owner';
  const role = state.settings.role;
  openDrawer(t.title,
    '<div class="d-row"><span>المشروع</span><span>' + (proj ? esc(proj.name) : '—') + '</span></div>' +
    '<div class="d-row"><span>القسم</span><span>' + (dep ? esc(dep.name) : '—') + '</span></div>' +
    '<div class="d-row"><span>المسؤول</span><span>' + (p ? esc(p.name) : 'بدون') + '</span></div>' +
    '<div class="d-row"><span>الموعد</span><span>' + (t.due ? fmtDate(t.due) : 'بدون') + (isLate(t) ? ' (متأخر)' : '') + '</span></div>' +
    '<div class="d-row"><span>الحالة</span><span>' + statusOf(t.status).label + '</span></div>' +
    '<div class="d-row"><span>المخرج المطلوب</span><span>' + esc(t.output || '—') + '</span></div>' +
    (t.waitingOwner ? '<div class="d-row"><span>قرار المالك</span><span>مستني قرار</span></div>' : '') +
    (role !== 'client' ? '<div class="row-actions"><button class="btn small primary" id="dHandoff">تسليم لقسم تاني</button>' +
      (owner ? '<button class="btn small" id="dEditTask">تعديل</button><button class="btn small danger" id="dDelTask">حذف</button>' : '') + '</div>' : '') +
    '<div class="section-title">سجل التسليمات</div>' +
    '<div class="timeline">' + ((t.history || []).length ? t.history.slice().reverse().map(h => {
      const f = deptById(h.fromDept), to = deptById(h.toDept);
      const fp = personById(h.fromPerson), tp = personById(h.toPerson);
      return '<div class="tl"><strong>' + (f ? esc(f.name) : '—') + ' ← ' + (to ? esc(to.name) : '—') + '</strong><br>' +
        'سلّم: ' + (fp ? esc(fp.name) : '—') + ' · استلم: ' + (tp ? esc(tp.name) : '—') + '<br>' +
        'اللي اتسلّم: ' + esc(h.delivered || '—') + '<br>الخطوة الجاية: ' + esc(h.next || '—') +
        '<time>' + fmtStamp(h.at) + '</time></div>';
    }).join('') : '<div class="empty">مفيش تسليمات مسجّلة</div>') + '</div>');

  const hb = $('#dHandoff'); if (hb) hb.onclick = () => openHandoff(id);
  const et = $('#dEditTask'); if (et) et.onclick = () => openTaskEditor(id);
  const dt = $('#dDelTask'); if (dt) dt.onclick = () => {
    if (!confirm('تحذف المهمة دي؟')) return;
    state.tasks = state.tasks.filter(x => x.id !== id); save(); closeDrawer(); renderAll(); toast('اتحذفت');
  };
}

function openDept(id) {
  const d = deptById(id);
  if (!d) return;
  const list = state.tasks.filter(t => t.deptId === id);
  const ppl = state.people.filter(p => p.deptId === id);
  openDrawer(d.name,
    '<div class="d-row"><span>الوصف</span><span>' + esc(d.desc || '—') + '</span></div>' +
    '<div class="d-row"><span>الأشخاص</span><span>' + ppl.map(p => esc(p.name)).join('، ') || '—' + '</span></div>' +
    '<div class="section-title">مهام القسم (' + list.length + ')</div>' +
    '<div class="list">' + (list.length ? list.map(t =>
      '<div class="list-row" data-task="' + t.id + '"><div><div class="t">' + esc(t.title) + '</div>' +
      '<div class="s">' + statusOf(t.status).label + ' · ' + (t.due ? fmtDate(t.due) : 'بدون موعد') + '</div></div></div>').join('')
      : '<div class="empty">مفيش مهام في القسم ده</div>') + '</div>');
  $$('[data-task]').forEach(el => el.onclick = () => openTask(el.dataset.task));
}

/* ---------- modals ---------- */
function openModal(title, bodyHtml, onSubmit) {
  const root = $('#modalRoot');
  root.hidden = false;
  root.innerHTML = '<div class="modal"><div class="modal-head"><h3>' + esc(title) + '</h3>' +
    '<button class="icon-btn" id="mClose">✕</button></div>' +
    '<form id="mForm"><div class="modal-body">' + bodyHtml + '</div>' +
    '<div class="modal-foot"><button class="btn primary" type="submit">حفظ</button>' +
    '<button class="btn ghost" type="button" id="mCancel">إلغاء</button></div></form></div>';
  const close = () => { root.hidden = true; root.innerHTML = ''; };
  $('#mClose', root).onclick = close;
  $('#mCancel', root).onclick = close;
  $('#mForm', root).onsubmit = e => { e.preventDefault(); const ok = onSubmit(new FormData(e.target)); if (ok !== false) close(); };
  return { close: close, root: root };
}
function closeModal() { const r = $('#modalRoot'); r.hidden = true; r.innerHTML = ''; }

function openTaskEditor(id, preset) {
  const t = id ? state.tasks.find(x => x.id === id) : { title: '', project: state.projects[0] ? state.projects[0].id : '', deptId: (preset && preset.deptId) || state.departments[0].id, ownerId: (preset && preset.ownerId) || '', due: todayISO(), status: 'new', output: '', waitingOwner: false, history: [] };
  const opts = (arr, sel) => arr.map(o => '<option value="' + o.id + '"' + (o.id === sel ? ' selected' : '') + '>' + esc(o.name) + '</option>').join('');
  const body =
    '<div class="form-row single"><label>عنوان المهمة<input name="title" required value="' + esc(t.title) + '"></label></div>' +
    '<div class="form-row"><label>المشروع<select name="project">' + opts(state.projects, t.project) + '</select></label>' +
    '<label>القسم<select name="deptId" id="mDept">' + opts(state.departments, t.deptId) + '</select></label></div>' +
    '<div class="form-row"><label>المسؤول<select name="ownerId" id="mOwner"></select></label>' +
    '<label>الموعد<input type="date" name="due" value="' + (t.due || '') + '"></label></div>' +
    '<div class="form-row"><label>الحالة<select name="status">' + STATUSES.map(s => '<option value="' + s.id + '"' + (s.id === t.status ? ' selected' : '') + '>' + s.label + '</option>').join('') + '</select></label>' +
    '<label>المخرج المطلوب<input name="output" value="' + esc(t.output || '') + '" placeholder="مثال: عرض سعر PDF"></label></div>' +
    '<label class="switch"><input type="checkbox" name="waitingOwner"' + (t.waitingOwner ? ' checked' : '') + '><span>ينتظر قرار المالك</span></label>';
  openModal(id ? 'تعديل مهمة' : 'مهمة جديدة', body, fd => {
    const deptId = fd.get('deptId');
    const ownerId = fd.get('ownerId');
    const data = {
      title: (fd.get('title') || '').trim(), project: fd.get('project'), deptId: deptId, ownerId: ownerId,
      due: fd.get('due'), status: fd.get('status'), output: (fd.get('output') || '').trim(),
      waitingOwner: fd.get('waitingOwner') === 'on'
    };
    if (!data.title) { toast('اكتب عنوان للمهمة'); return false; }
    if (id) {
      const cur = state.tasks.find(x => x.id === id);
      if (cur.deptId !== data.deptId || cur.ownerId !== data.ownerId) {
        cur.history = cur.history || [];
        cur.history.push({ at: Date.now(), fromDept: cur.deptId, toDept: data.deptId, fromPerson: cur.ownerId, toPerson: data.ownerId,
          delivered: 'تعديل المسؤول من الإعدادات', next: 'استكمال الشغل على المهمة' });
      }
      Object.assign(cur, data);
    } else {
      state.tasks.push(Object.assign({ id: uid('t'), history: [], demo: false, createdAt: Date.now() }, data));
    }
    save(); renderAll(); toast(id ? 'اتعدّلت' : 'اتضافت مهمة');
  });

  const fillOwners = () => {
    const d = $('#mDept').value;
    const list = state.people.filter(p => p.deptId === d);
    const sel = $('#mOwner');
    sel.innerHTML = '<option value="">بدون مسؤول</option>' + list.map(p =>
      '<option value="' + p.id + '"' + (p.id === (t.ownerId || (preset && preset.ownerId)) ? ' selected' : '') + '>' + esc(p.name) + ' — ' + esc(p.role) + '</option>').join('');
  };
  $('#mDept').onchange = fillOwners;
  fillOwners();
}

function openHandoff(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  const from = deptById(t.deptId);
  const body =
    '<p class="muted">بتسلّم «' + esc(t.title) + '» من قسم ' + (from ? esc(from.name) : '—') + ' لقسم تاني. التسليم بيتسجّل في سجل المهمة.</p>' +
    '<div class="form-row"><label>لقسم<select name="toDept" id="hDept">' +
      state.departments.filter(d => d.id !== t.deptId).map(d => '<option value="' + d.id + '">' + esc(d.name) + '</option>').join('') +
    '</select></label><label>لمين<select name="toPerson" id="hPerson"></select></label></div>' +
    '<label>اللي اتسلّم<textarea name="delivered" rows="2" placeholder="مثال: عرض السعر النهائي + بيانات العميل"></textarea></label>' +
    '<label>الخطوة الجاية<input name="next" placeholder="مثال: مراجعة السعر وإرساله للعميل"></label>' +
    '<label>الحالة بعد التسليم<select name="status">' +
      STATUSES.filter(s => s.id !== 'done').map(s => '<option value="' + s.id + '"' + (s.id === 'doing' ? ' selected' : '') + '>' + s.label + '</option>').join('') +
    '</select></label>';
  openModal('تسليم مهمة', body, fd => {
    const toDept = fd.get('toDept');
    const toPerson = fd.get('toPerson');
    if (!toDept) { toast('اختار قسم'); return false; }
    t.history = t.history || [];
    t.history.push({ at: Date.now(), fromDept: t.deptId, toDept: toDept, fromPerson: t.ownerId, toPerson: toPerson,
      delivered: (fd.get('delivered') || '').trim(), next: (fd.get('next') || '').trim() });
    t.deptId = toDept;
    t.ownerId = toPerson;
    t.status = fd.get('status') || 'doing';
    save(); closeDrawer(); renderAll(); toast('اتسجّل التسليم');
  });
  const fill = () => {
    const d = $('#hDept').value;
    const list = state.people.filter(p => p.deptId === d);
    $('#hPerson').innerHTML = '<option value="">بدون مسؤول</option>' + list.map(p =>
      '<option value="' + p.id + '">' + esc(p.name) + ' — ' + esc(p.role) + '</option>').join('');
  };
  $('#hDept').onchange = fill; fill();
}

function openPersonEditor(id) {
  const p = id ? personById(id) : { name: '', role: '', deptId: state.departments[0].id, kind: 'demo', availability: 'available', responsibilities: [], avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)] };
  const body =
    '<div class="form-row"><label>الاسم<input name="name" required value="' + esc(p.name) + '"></label>' +
    '<label>المسمى<input name="role" value="' + esc(p.role) + '"></label></div>' +
    '<div class="form-row"><label>القسم<select name="deptId">' +
      state.departments.map(d => '<option value="' + d.id + '"' + (d.id === p.deptId ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') +
    '</select></label><label>النوع<select name="kind">' +
      '<option value="demo"' + (p.kind === 'demo' ? ' selected' : '') + '>شخصية ديمو (للعرض)</option>' +
      '<option value="member"' + (p.kind === 'member' ? ' selected' : '') + '>موظف حقيقي له حساب</option>' +
      '<option value="owner"' + (p.kind === 'owner' ? ' selected' : '') + '>المالك</option>' +
      '<option value="ai"' + (p.kind === 'ai' ? ' selected' : '') + '>مساعد AI (بعد الربط فقط)</option>' +
    '</select></label></div>' +
    '<label>المسؤوليات (سطر لكل واحدة)<textarea name="resp" rows="3">' + esc((p.responsibilities || []).join('\n')) + '</textarea></label>' +
    '<label>الشكل<select name="avatarIdx">' + AVATARS.map((a, i) => '<option value="' + i + '"' + (p.avatar && a.shirt === p.avatar.shirt ? ' selected' : '') + '>شخصية ' + (i + 1) + '</option>').join('') + '</select></label>' +
    '<p class="hint">«مساعد AI» بيتفعّل بس لو فيه مساعد مربوط فعليًا. التطبيق مش بيدّعي إن حد نفّذ حاجة ما حصلتش.</p>';
  openModal(id ? 'تعديل عضو' : 'عضو فريق جديد', body, fd => {
    const name = (fd.get('name') || '').trim();
    if (!name) { toast('اكتب الاسم'); return false; }
    const data = {
      name: name, role: (fd.get('role') || '').trim(), deptId: fd.get('deptId'), kind: fd.get('kind'),
      responsibilities: (fd.get('resp') || '').split('\n').map(s => s.trim()).filter(Boolean),
      avatar: AVATARS[Number(fd.get('avatarIdx')) || 0], lastUpdate: Date.now()
    };
    if (id) Object.assign(personById(id), data);
    else state.people.push(Object.assign({ id: uid('p'), availability: 'available', demo: data.kind === 'demo' }, data));
    save(); renderAll(); toast('اتحفظ');
  });
}

function openDeptEditor(id) {
  const d = id ? deptById(id) : { name: '', desc: '', color: '#4aa3ff', slot: 'a' };
  const body =
    '<div class="form-row"><label>اسم القسم<input name="name" required value="' + esc(d.name) + '"></label>' +
    '<label>اللون<input type="color" name="color" value="' + (d.color || '#4aa3ff') + '"></label></div>' +
    '<label>وصف قصير<input name="desc" value="' + esc(d.desc || '') + '"></label>' +
    '<label>الموقع في المقر<select name="slot">' +
      Object.keys(SLOTS).map(k => '<option value="' + k + '"' + (k === d.slot ? ' selected' : '') + '>' + SLOTS[k].label + '</option>').join('') +
    '</select></label>';
  openModal(id ? 'تعديل قسم' : 'قسم جديد', body, fd => {
    const name = (fd.get('name') || '').trim();
    if (!name) { toast('اكتب اسم القسم'); return false; }
    const data = { name: name, desc: (fd.get('desc') || '').trim(), color: fd.get('color') || '#4aa3ff', slot: fd.get('slot') };
    if (id) Object.assign(deptById(id), data);
    else state.departments.push(Object.assign({ id: uid('d'), demo: false }, data));
    save(); renderAll(); toast('اتحفظ');
  });
}

function openLead(id) {
  const l = id ? state.leads.find(x => x.id === id) : { name: '', stage: STAGES[0], lastContact: todayISO(), nextAction: '', nextAt: todayISO() };
  const body =
    '<label>اسم العميل المحتمل<input name="name" required value="' + esc(l.name) + '"></label>' +
    '<div class="form-row"><label>المرحلة<select name="stage">' +
      STAGES.map(s => '<option' + (s === l.stage ? ' selected' : '') + '>' + s + '</option>').join('') +
    '</select></label><label>آخر تواصل<input type="date" name="lastContact" value="' + (l.lastContact || '') + '"></label></div>' +
    '<div class="form-row"><label>الإجراء التالي<input name="nextAction" value="' + esc(l.nextAction || '') + '"></label>' +
    '<label>موعده<input type="date" name="nextAt" value="' + (l.nextAt || '') + '"></label></div>';
  openModal(id ? 'تعديل عميل محتمل' : 'عميل محتمل جديد', body, fd => {
    const data = { name: (fd.get('name') || '').trim(), stage: fd.get('stage'), lastContact: fd.get('lastContact'), nextAction: (fd.get('nextAction') || '').trim(), nextAt: fd.get('nextAt') };
    if (!data.name) { toast('اكتب الاسم'); return false; }
    if (id) Object.assign(state.leads.find(x => x.id === id), data);
    else state.leads.push(Object.assign({ id: uid('l'), demo: false }, data));
    save(); renderAll(); toast('اتحفظ');
  });
}

/* ---------- events ---------- */
function bindEvents() {
  $$('.tab').forEach(b => b.onclick = () => switchView(b.dataset.view));

  $('#roleSelect').onchange = e => {
    state.settings.role = e.target.value; save(); closeDrawer(); renderAll();
    toast('الدور: ' + e.target.selectedOptions[0].textContent);
  };

  $('#viewToggle').onclick = () => {
    state.settings.view = state.settings.view === '2d' ? '3d' : '2d';
    save(); renderShell();
    if ($('#view-office').classList.contains('is-active')) renderOffice();
    toast(state.settings.view === '2d' ? 'عرض 2D' : 'عرض 3D');
  };

  $$('[data-focus="all"]').forEach(b => b.onclick = () => { focusDeptId = null; renderOffice(); closeDrawer(); });

  $('#newTaskBtn').onclick = () => openTaskEditor(null);
  $('#newPersonBtn').onclick = () => openPersonEditor(null);
  $('#newPersonBtn2').onclick = () => openPersonEditor(null);
  $('#newDeptBtn').onclick = () => openDeptEditor(null);
  $('#newLeadBtn').onclick = () => openLead(null);

  $('#saveCompanyBtn').onclick = () => {
    state.settings.company = $('#setCompany').value.trim() || 'شركتي';
    state.settings.tagline = $('#setTagline').value.trim();
    state.settings.goals = $('#setGoals').value.split('\n').map(s => s.trim()).filter(Boolean);
    state.settings.enableLeads = $('#setLeads').checked;
    state.settings.enableClient = $('#setClient').checked;
    save(); renderShell(); toast('اتحفظت بيانات الشركة');
  };
  $('#setLeads').onchange = () => { state.settings.enableLeads = $('#setLeads').checked; save(); renderCurrent(); };
  $('#setClient').onchange = () => { state.settings.enableClient = $('#setClient').checked; save(); };

  $('#exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'safetyline-office-' + todayISO() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast('اتنزّلت نسخة');
  };
  $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const s = JSON.parse(fr.result);
        if (!s.settings || !Array.isArray(s.people)) throw new Error('bad');
        state = s; save(); renderAll(); toast('اتسترجعت النسخة');
      } catch (err) { toast('الملف مش صالح'); }
    };
    fr.readAsText(f);
    e.target.value = '';
  };

  $('#clearDemoBtn').onclick = () => {
    if (!confirm('تحذف كل العناصر المعلّمة «ديمو»؟')) return;
    state.tasks = state.tasks.filter(t => !t.demo);
    state.people = state.people.filter(p => !p.demo);
    state.leads = state.leads.filter(l => !l.demo);
    state.departments.forEach(d => { d.demo = false; });
    save(); renderAll(); toast('اتشال الديمو');
  };

  $('#resetBtn').onclick = () => {
    if (!confirm('ترجّع كل حاجة للبيانات التجريبية الأولى؟')) return;
    state = demoState(); save(); renderAll(); toast('اتعملت إعادة ضبط');
  };

  $('#drawerClose').onclick = closeDrawer;
  $('#scrim').onclick = () => { closeDrawer(); };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#modalRoot').hidden) closeModal(); else closeDrawer(); }
  });

  window.addEventListener('storage', e => {
    if (e.key === KEY && e.newValue) { state = loadState(); renderAll(); toast('اتحدّث من تاب تاني'); }
  });

  window.addEventListener('resize', () => {
    if ($('#view-office').classList.contains('is-active')) renderOffice();
  });
}

/* ---------- boot ---------- */
function boot() {
  state = loadState();
  bindEvents();
  renderAll();
  save(true);
  if (!storageOK()) {
    setTimeout(() => toast('المتصفح مانع الحفظ — استخدم نسخة احتياطية من الإعدادات'), 800);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
