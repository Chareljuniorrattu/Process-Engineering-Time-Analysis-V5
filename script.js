// ============================================================
// STATE GLOBAL
// ============================================================
let dataList = JSON.parse(localStorage.getItem('peData')) || [];
let currentType = localStorage.getItem('peType') || "";
let layoutItems = JSON.parse(localStorage.getItem('peLayoutItems')) || [];
let selectedObjId = null;
let selectedObjIds = [];
let editModeObjId = null;
let groupCounter = parseInt(localStorage.getItem('peGroupCounter')) || 1;

const AUTO_START_X = 15;
const AUTO_START_Y = 15;
const AUTO_SIZE = 60;
const AUTO_GAP_Y = 70;
const AUTO_MAX_ROWS_PER_COL = 8;
const AUTO_GAP_X = 75;

let historyStack = [];
let historyIndex = -1;
const HISTORY_LIMIT = 30;
let isRestoringHistory = false;

// FITUR BARU: SNAP, COPY/PASTE
let snapEnabled = localStorage.getItem('peSnapEnabled') !== 'false';
const SNAP_GRID = 20;
const SNAP_TOLERANCE = 5;
let clipboard = [];

function saveToStorage() {
  localStorage.setItem('peData', JSON.stringify(dataList));
  localStorage.setItem('peType', currentType);
  localStorage.setItem('peLayoutItems', JSON.stringify(layoutItems));
  localStorage.setItem('peGroupCounter', groupCounter);
}

function toggleSnap() {
  snapEnabled = !snapEnabled;
  localStorage.setItem('peSnapEnabled', snapEnabled);
  const btn = document.getElementById('btnSnapToggle');
  const lbl = document.getElementById('snapLabel');
  if (btn) btn.classList.toggle('snap-active', snapEnabled);
  if (lbl) lbl.textContent = 'Snap: ' + (snapEnabled ? 'ON' : 'OFF');
}

function snapValue(v) {
  if (!snapEnabled) return v;
  const nearest = Math.round(v / SNAP_GRID) * SNAP_GRID;
  if (Math.abs(v - nearest) <= SNAP_TOLERANCE) return nearest;
  return v;
}

// ============================================================
// HISTORY (UNDO / REDO)
// ============================================================
function snapshotLayout() {
  return JSON.stringify({ layoutItems: layoutItems, groupCounter: groupCounter });
}

function pushHistory() {
  if (isRestoringHistory) return;
  const snap = snapshotLayout();
  if (historyIndex >= 0 && historyStack[historyIndex] === snap) return;
  historyStack = historyStack.slice(0, historyIndex + 1);
  historyStack.push(snap);
  if (historyStack.length > HISTORY_LIMIT) historyStack.shift();
  historyIndex = historyStack.length - 1;
  updateUndoRedoButtons();
}

function restoreFromSnapshot(snap) {
  isRestoringHistory = true;
  const obj = JSON.parse(snap);
  layoutItems = obj.layoutItems;
  groupCounter = obj.groupCounter || 1;
  saveToStorage();
  renderLayout();
  selectedObjIds = selectedObjIds.filter(id => layoutItems.some(i => String(i.id) === String(id)));
  updateSelectionVisuals();
  updateUndoRedoButtons();
  setTimeout(() => { isRestoringHistory = false; }, 50);
}

function undoAction() {
  if (historyIndex <= 0) return;
  historyIndex--;
  restoreFromSnapshot(historyStack[historyIndex]);
}

function redoAction() {
  if (historyIndex >= historyStack.length - 1) return;
  historyIndex++;
  restoreFromSnapshot(historyStack[historyIndex]);
}

function updateUndoRedoButtons() {
  const bU = document.getElementById('btnUndo');
  const bR = document.getElementById('btnRedo');
  if (bU) bU.disabled = historyIndex <= 0;
  if (bR) bR.disabled = historyIndex >= historyStack.length - 1;
}

// ============================================================
// IKON SVG
// ============================================================
const ITEM_ICONS = {
  meja: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="8" width="20" height="3" rx="1" fill="currentColor"/><line x1="5" y1="11" x2="5" y2="20"/><line x1="19" y1="11" x2="19" y2="20"/></svg>`,
  op: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4" fill="currentColor" stroke="none"/><path d="M4 21v-2a8 8 0 0 1 16 0v2" fill="currentColor" stroke="none"/></svg>`,
  qc: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="8 12 11 15 16 9" stroke-width="2.5"/></svg>`,
  chute: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6 L18 6 L14 14 L8 14 Z" fill="currentColor" opacity="0.7"/><line x1="9" y1="14" x2="9" y2="20"/><line x1="13" y1="14" x2="13" y2="20"/></svg>`,
  palet: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="1" fill="currentColor" opacity="0.6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="9" y1="8" x2="9" y2="20"/><line x1="15" y1="8" x2="15" y2="20"/></svg>`,
  panah: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>`,
  strapping: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="10" width="18" height="10" rx="1" fill="currentColor" opacity="0.5"/><path d="M7 10 V5 Q12 2 17 5 V10" stroke-width="2.2"/><line x1="10" y1="10" x2="10" y2="20"/><line x1="14" y1="10" x2="14" y2="20"/></svg>`,
  laser: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="6" rx="1" fill="currentColor" opacity="0.5"/><line x1="12" y1="9" x2="12" y2="16" stroke="#dc2626" stroke-width="2.5"/><line x1="8" y1="16" x2="16" y2="16" stroke="#dc2626" stroke-width="2"/><circle cx="12" cy="19" r="1.5" fill="#dc2626" stroke="none"/></svg>`,
  txt: `<svg class="obj-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="17" y2="13"/><line x1="7" y1="17" x2="13" y2="17"/></svg>`
};

// ============================================================
// FLOATING TOOLBAR
// ============================================================
const floatToolbar = document.getElementById('floatToolbar');
const ftToggleBtn = document.getElementById('ftToggleBtn');
const ftHeader = document.getElementById('ftHeader');

function ftMinimize() {
  floatToolbar.classList.toggle('minimized');
  const lbl = document.getElementById('ftMinLabel');
  if (lbl) lbl.textContent = floatToolbar.classList.contains('minimized') ? '(minimized)' : '';
}
function ftClose() {
  floatToolbar.classList.add('hidden');
  ftToggleBtn.classList.add('show');
}
function ftShow() {
  floatToolbar.classList.remove('hidden');
  ftToggleBtn.classList.remove('show');
}

(function initFtDrag() {
  let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
  function start(cx, cy) {
    dragging = true; sx = cx; sy = cy;
    const r = floatToolbar.getBoundingClientRect();
    ox = r.left; oy = r.top;
    floatToolbar.style.left = ox + 'px';
    floatToolbar.style.top = oy + 'px';
    floatToolbar.style.transform = 'none';
  }
  function move(cx, cy) {
    if (!dragging) return;
    const nx = Math.max(5, Math.min(window.innerWidth - floatToolbar.offsetWidth - 5, ox + cx - sx));
    const ny = Math.max(5, Math.min(window.innerHeight - floatToolbar.offsetHeight - 5, oy + cy - sy));
    floatToolbar.style.left = nx + 'px';
    floatToolbar.style.top = ny + 'px';
  }
  ftHeader.addEventListener('mousedown', (e) => {
    if (e.target.closest('.ft-controls')) return;
    start(e.clientX, e.clientY);
    document.addEventListener('mousemove', onM);
    document.addEventListener('mouseup', onU);
    e.preventDefault();
  });
  ftHeader.addEventListener('touchstart', (e) => {
    if (e.target.closest('.ft-controls')) return;
    const t = e.touches[0];
    start(t.clientX, t.clientY);
    document.addEventListener('touchmove', onMT, { passive: false });
    document.addEventListener('touchend', onUT);
    document.addEventListener('touchcancel', onUT);
  }, { passive: true });
  function onM(e) { move(e.clientX, e.clientY); }
  function onMT(e) { const t = e.touches[0]; move(t.clientX, t.clientY); e.preventDefault(); }
  function onU() { dragging = false; document.removeEventListener('mousemove', onM); document.removeEventListener('mouseup', onU); }
  function onUT() { dragging = false; document.removeEventListener('touchmove', onMT); document.removeEventListener('touchend', onUT); document.removeEventListener('touchcancel', onUT); }
})();

// ============================================================
// SPAWN OBJECT
// ============================================================
let spawnOffsetCounter = 0;

function spawnObject(type) {
  const id = type + '-' + Date.now() + '-' + Math.floor(Math.random()*1000);
  const baseX = 150 + (spawnOffsetCounter * 25) % 400;
  const baseY = 100 + (spawnOffsetCounter * 25) % 250;
  spawnOffsetCounter++;

  const defaults = {
    meja: { w: 80, h: 50 },
    chute: { w: 60, h: 80 },
    palet: { w: 70, h: 60 },
    conveyor: { w: 400, h: 45 },
    panah: { w: 80, h: 40 },
    strapping: { w: 100, h: 80 },
    laser: { w: 100, h: 80 },
    txt: { w: 150, h: 60 }
  };

  const def = defaults[type] || { w: 60, h: 60 };
  const item = {
    id: id, type: type,
    x: snapValue(baseX), y: snapValue(baseY),
    width: def.w, height: def.h, rotation: 0
  };
  if (type === 'conveyor') { item.speed = 0.5; item.animating = true; }
  if (type === 'txt') {
    item.text = 'Catatan baru...';
    item.fontSize = 14;
    item.fontColor = '#78350f';
    item.bgColor = '#fef3c7';
    item.fontFamily = 'Arial';
  }
  layoutItems.push(item);
  saveToStorage();
  renderLayout();
  pushHistory();
}

// ============================================================
// APPLY STATE CONVEYOR
// ============================================================
function applyConveyorState(item) {
  const el = document.querySelector(`.layout-object[data-id="${item.id}"]`);
  if (!el) return;
  if (item.animating !== false) {
    el.classList.add('animating');
    const speed = parseFloat(item.speed) || 0.5;
    const duration = Math.max(0.3, 1 / speed);
    el.style.animationDuration = duration + 's';
  } else {
    el.classList.remove('animating');
    el.style.animationDuration = '';
    el.style.backgroundPosition = '0 0';
  }
}

// ============================================================
// RENDER LAYOUT
// ============================================================
function renderLayout() {
  const wrapper = document.getElementById('layoutContentWrapper');
  if (!wrapper) return;
  wrapper.querySelectorAll('.layout-object').forEach(el => el.remove());

  layoutItems = layoutItems.filter(item => {
    if (!String(item.id).startsWith('auto-')) return true;
    const idx = parseInt(String(item.id).replace('auto-', ''));
    return !isNaN(idx) && idx < dataList.length;
  });

  const autoObjects = [];
  dataList.forEach((dataItem, index) => {
    const autoId = 'auto-' + index;
    let saved = layoutItems.find(i => String(i.id) === autoId);
    if (!saved) {
      saved = {
        id: autoId, type: dataItem.stationType === 'QC' ? 'qc' : 'op',
        x: AUTO_START_X, y: AUTO_START_Y + (index % AUTO_MAX_ROWS_PER_COL) * AUTO_GAP_Y,
        width: AUTO_SIZE, height: AUTO_SIZE, rotation: 0
      };
      layoutItems.push(saved);
    }
    const col = Math.floor(index / AUTO_MAX_ROWS_PER_COL);
    const row = index % AUTO_MAX_ROWS_PER_COL;
    if (saved.customX === undefined || saved.customY === undefined) {
      saved.x = AUTO_START_X + col * AUTO_GAP_X;
      saved.y = AUTO_START_Y + row * AUTO_GAP_Y;
    } else {
      saved.x = saved.customX;
      saved.y = saved.customY;
    }
    saved.station = dataItem.station;
    saved.maxTime = dataItem.biggest;
    saved.type = dataItem.stationType === 'QC' ? 'qc' : 'op';
    autoObjects.push(saved);
  });

  layoutItems.forEach(item => {
    if (String(item.id).startsWith('auto-')) return;
    createObjectElement(wrapper, item);
  });
  autoObjects.forEach(item => createObjectElement(wrapper, item));

  const hint = document.getElementById('emptyHint');
  if (hint) {
    const hasItems = layoutItems.length > 0 || dataList.length > 0;
    hint.style.display = hasItems ? 'none' : 'block';
  }
  saveToStorage();
  updateSelectionVisuals();
}

function createObjectElement(parent, item) {
  const el = document.createElement('div');
  el.className = 'layout-object obj-' + item.type;
  el.id = 'obj-' + item.id;
  el.dataset.id = item.id;
  el.dataset.type = item.type;

  const x = item.x || 0, y = item.y || 0;
  const w = item.width || 60, h = item.height || 60;
  const rot = item.rotation || 0;

  el.style.left = x + 'px';
  el.style.top = y + 'px';
  el.style.width = w + 'px';
  el.style.height = h + 'px';
  el.style.transform = `rotate(${rot}deg)`;
  el.style.transformOrigin = 'center center';

  if (item.locked) el.classList.add('locked');
  if (item.groupId) {
    el.classList.add('grouped');
    el.dataset.groupLabel = item.groupId;
    if (item.groupLocked) el.classList.add('group-locked');
  }

  let innerHTML = '<div class="obj-inner">';
  if (item.type === 'conveyor') {
    if (item.animating !== false) {
      el.classList.add('animating');
      const speed = parseFloat(item.speed) || 0.5;
      el.style.animationDuration = Math.max(0.3, 1 / speed) + 's';
    }
    innerHTML += `<div class="conveyor-belt-label">CONVEYOR</div>`;
  } else if (item.type === 'txt') {
    const fs = item.fontSize || 14;
    const fc = item.fontColor || '#78350f';
    const bg = item.bgColor || '#fef3c7';
    const ff = item.fontFamily || 'Arial';
    el.style.background = bg;
    el.style.borderColor = fc;
    const innerStyle = `font-size:${fs}px;color:${fc};font-family:'${ff}',Arial,sans-serif;`;
    innerHTML += `<div style="${innerStyle}">${escapeHtml(item.text || '')}</div>`;
  } else {
    const labelMap = { meja: 'MEJA', chute: 'CHUTE', palet: 'PALET', op: 'OP', qc: 'QC', panah: 'ARAH', strapping: 'STRAPPING', laser: 'LASER' };
    let label = labelMap[item.type] || item.type.toUpperCase();
    let sub = '';
    if (item.type === 'op' || item.type === 'qc') {
      label = (item.type === 'qc' ? 'QC ' : 'OP ') + (item.station || '');
      if (item.maxTime !== undefined) sub = parseFloat(item.maxTime).toFixed(2) + 's';
    }
    innerHTML += ITEM_ICONS[item.type] || '';
    innerHTML += `<div class="obj-label">${label}</div>`;
    if (sub) innerHTML += `<div class="obj-sub">${sub}</div>`;
  }
  innerHTML += '</div>';
  el.innerHTML = innerHTML;
  parent.appendChild(el);

  if (item.type !== 'op' && item.type !== 'qc') {
    const handle = document.createElement('div');
    handle.className = 'resize-handle';
    handle.dataset.id = item.id;
    handle.addEventListener('mousedown', startResizeMouse);
    handle.addEventListener('touchstart', startResizeTouch, { passive: false });
    el.appendChild(handle);
  }

  el.addEventListener('mousedown', startDragMouse);
  el.addEventListener('touchstart', startDragTouch, { passive: false });

  if (selectedObjId === item.id) el.classList.add('selected');
  if (editModeObjId === item.id) el.classList.add('edit-mode');
  if (selectedObjIds.includes(item.id)) el.classList.add('multi-selected');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ============================================================
// SELECTION (single & multi)
// ============================================================
function updateSelectionVisuals() {
  document.querySelectorAll('.layout-object').forEach(el => {
    el.classList.toggle('multi-selected', selectedObjIds.includes(el.dataset.id));
  });
  const bLock = document.getElementById('btnLock');
  const bUnlock = document.getElementById('btnUnlock');
  const bGroup = document.getElementById('btnGroup');
  const bUngroup = document.getElementById('btnUngroup');
  const bDel = document.getElementById('btnDeleteSel');
  const bCopy = document.getElementById('btnCopy');
  const bPaste = document.getElementById('btnPaste');
  const hasSel = selectedObjIds.length > 0;
  if (bLock) bLock.disabled = !hasSel;
  if (bUnlock) bUnlock.disabled = !hasSel;
  if (bGroup) bGroup.disabled = selectedObjIds.length < 2;
  if (bUngroup) bUngroup.disabled = !hasSel;
  if (bDel) bDel.disabled = !hasSel;
  if (bCopy) bCopy.disabled = !hasSel;
  if (bPaste) bPaste.disabled = clipboard.length === 0;
}

function clearSelection() {
  selectedObjIds = [];
  selectedObjId = null;
  updateSelectionVisuals();
}

function selectAllObjects() {
  selectedObjIds = layoutItems.map(i => i.id);
  selectedObjId = null;
  updateSelectionVisuals();
}

function addToSelection(id) {
  if (!selectedObjIds.includes(id)) selectedObjIds.push(id);
  updateSelectionVisuals();
}

function removeFromSelection(id) {
  selectedObjIds = selectedObjIds.filter(x => x !== id);
  updateSelectionVisuals();
}

// ============================================================
// COPY / PASTE
// ============================================================
function copySelected() {
  if (selectedObjIds.length === 0) return;
  clipboard = [];
  selectedObjIds.forEach(id => {
    const it = layoutItems.find(i => String(i.id) === String(id));
    if (!it) return;
    if (it.locked || it.groupLocked) return;
    clipboard.push(JSON.parse(JSON.stringify(it)));
  });
  if (clipboard.length === 0) { aiBicara('Object terkunci tidak bisa di-copy'); return; }
  updateSelectionVisuals();
  aiBicara(clipboard.length + ' object di-copy');
}

function pasteObjects() {
  if (clipboard.length === 0) { aiBicara('Clipboard kosong'); return; }
  const canvas = document.getElementById('layoutCanvas');
  let pasteX, pasteY;
  if (window._lastCursorCanvas) {
    pasteX = window._lastCursorCanvas.x;
    pasteY = window._lastCursorCanvas.y;
  } else {
    pasteX = canvas.scrollLeft + canvas.clientWidth / 2 - 100;
    pasteY = canvas.scrollTop + canvas.clientHeight / 2 - 100;
  }

  const newIds = [];
  clipboard.forEach((orig, idx) => {
    const copy = JSON.parse(JSON.stringify(orig));
    copy.id = copy.type + '-' + Date.now() + '-' + Math.floor(Math.random()*1000) + '-' + idx;
    copy.locked = false;
    copy.groupLocked = false;
    delete copy.groupId;
    copy.x = snapValue(Math.max(0, pasteX + idx * 10));
    copy.y = snapValue(Math.max(0, pasteY + idx * 10));
    layoutItems.push(copy);
    newIds.push(copy.id);
  });
  saveToStorage();
  renderLayout();
  selectedObjIds = newIds;
  selectedObjId = null;
  updateSelectionVisuals();
  pushHistory();
  aiBicara(clipboard.length + ' object di-paste');
}

// Simpan posisi cursor terakhir di canvas
document.addEventListener('mousemove', (e) => {
  const canvas = document.getElementById('layoutCanvas');
  if (!canvas) return;
  const r = canvas.getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
    window._lastCursorCanvas = {
      x: e.clientX - r.left + canvas.scrollLeft,
      y: e.clientY - r.top + canvas.scrollTop
    };
  }
});

// ============================================================
// 2x TAP = RESIZE, 3x TAP = POPUP (1200ms window)
// ============================================================
let tapCount = 0;
let tapTimer = null;
let tapTargetId = null;
let _pointerMoved = false;
let lastTapTime = 0;

function handleTap(el) {
  const id = el.dataset.id;
  if (!id) return;
  const item = layoutItems.find(i => String(i.id) === String(id));
  if (!item) return;
  if (item.locked || item.groupLocked) return;

  const now = Date.now();

  // Reset kalau target berubah
  if (tapTargetId !== id) {
    tapCount = 0;
    tapTargetId = id;
    if (tapTimer) clearTimeout(tapTimer);
  }
  tapCount++;

  // Visual feedback
  el.classList.remove('tap-flash-1', 'tap-flash-2');
  void el.offsetWidth;
  if (tapCount === 1) el.classList.add('tap-flash-1');
  else if (tapCount === 2) { el.classList.remove('tap-flash-1'); el.classList.add('tap-flash-2'); }

  // === 2x TAP = RESIZE (langsung) ===
  if (tapCount === 2) {
    const dt = now - lastTapTime;
    if (dt < 600) {
      enterEditMode(id);
      tapCount = 0;
      tapTargetId = null;
      if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
      lastTapTime = 0;
      return;
    }
  }

  // === 3x TAP = POPUP (langsung tanpa delay) ===
  if (tapCount >= 3) {
    tapCount = 0;
    tapTargetId = null;
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    lastTapTime = 0;
    openSettingPopup(id);
    return;
  }

  lastTapTime = now;

  // Reset timer 1200ms
  if (tapTimer) clearTimeout(tapTimer);
  tapTimer = setTimeout(() => {
    tapCount = 0;
    tapTargetId = null;
    tapTimer = null;
    lastTapTime = 0;
  }, 1200);
}

// ============================================================
// DRAG OBJECT
// ============================================================
let dragActive = null;
let dragOffsetX = 0, dragOffsetY = 0;
let dragStartX0 = 0, dragStartY0 = 0;
let isDragJustHappened = false;
let _dragJustResetTimer = null;
let multiDragGroup = [];

let _lastMouseDownId = null;
let _lastMouseDownTime = 0;

function markDragJustHappened() {
  isDragJustHappened = true;
  if (_dragJustResetTimer) clearTimeout(_dragJustResetTimer);
  _dragJustResetTimer = setTimeout(() => { isDragJustHappened = false; _dragJustResetTimer = null; }, 400);
}

function startDragMouse(e) {
  if (e.target.classList.contains('resize-handle')) return;
  const el = e.currentTarget;
  const id = el.dataset.id;
  const item = layoutItems.find(i => String(i.id) === String(id));
  if (!item) return;

  if (item.locked || item.groupLocked) { markDragJustHappened(); return; }

  const now = Date.now();
  const isDouble = (_lastMouseDownId === id) && (now - _lastMouseDownTime < 350);
  _lastMouseDownId = id;
  _lastMouseDownTime = now;

  if (isDouble) {
    _lastMouseDownId = null;
    _lastMouseDownTime = 0;
    enterEditMode(id);
    markDragJustHappened();
    return;
  }

  if (e.ctrlKey || e.metaKey) {
    if (selectedObjIds.includes(id)) removeFromSelection(id);
    else addToSelection(id);
    markDragJustHappened();
    return;
  }

  if (selectedObjIds.length > 1 && selectedObjIds.includes(id)) {
    // multi drag
  } else if (!selectedObjIds.includes(id)) {
    selectedObjIds = [id];
    updateSelectionVisuals();
  }
  selectedObjId = id;

  dragActive = el;
  isDragJustHappened = false;
  const rect = el.getBoundingClientRect();
  dragOffsetX = e.clientX - rect.left;
  dragOffsetY = e.clientY - rect.top;
  dragStartX0 = e.clientX;
  dragStartY0 = e.clientY;

  multiDragGroup = [];
  const idsToDrag = selectedObjIds.includes(id) ? selectedObjIds : [id];
  idsToDrag.forEach(oid => {
    const it = layoutItems.find(i => String(i.id) === String(oid));
    if (it && !it.locked && !it.groupLocked && String(oid) !== String(id)) {
      multiDragGroup.push({ id: oid, startX: it.x || 0, startY: it.y || 0 });
    }
  });

  document.addEventListener('mousemove', onDragMouse);
  document.addEventListener('mouseup', endDragMouse);
}

function startDragTouch(e) {
  if (e.target.classList.contains('resize-handle')) return;
  const el = e.currentTarget;
  const id = el.dataset.id;
  const item = layoutItems.find(i => String(i.id) === String(id));
  if (!item) return;
  if (item.locked || item.groupLocked) { markDragJustHappened(); return; }

  const touch = e.touches[0];
  dragActive = el;
  isDragJustHappened = false;
  const rect = el.getBoundingClientRect();
  dragOffsetX = touch.clientX - rect.left;
  dragOffsetY = touch.clientY - rect.top;
  dragStartX0 = touch.clientX;
  dragStartY0 = touch.clientY;

  if (selectedObjIds.length > 1 && selectedObjIds.includes(id)) {
    // multi drag
  } else if (!selectedObjIds.includes(id)) {
    selectedObjIds = [id];
    updateSelectionVisuals();
  }
  selectedObjId = id;

  multiDragGroup = [];
  const idsToDrag = selectedObjIds.includes(id) ? selectedObjIds : [id];
  idsToDrag.forEach(oid => {
    const it = layoutItems.find(i => String(i.id) === String(oid));
    if (it && !it.locked && !it.groupLocked && String(oid) !== String(id)) {
      multiDragGroup.push({ id: oid, startX: it.x || 0, startY: it.y || 0 });
    }
  });

  document.addEventListener('touchmove', onDragTouch, { passive: false });
  document.addEventListener('touchend', endDragTouch);
  document.addEventListener('touchcancel', endDragTouch);
}

function onDragMouse(e) {
  if (!dragActive) return;
  const dx = Math.abs(e.clientX - dragStartX0);
  const dy = Math.abs(e.clientY - dragStartY0);
  if (dx > 4 || dy > 4) { markDragJustHappened(); _pointerMoved = true; e.preventDefault(); }
  moveDraggedObject(e.clientX, e.clientY);
}

function onDragTouch(e) {
  if (!dragActive) return;
  const t = e.touches[0];
  const dx = Math.abs(t.clientX - dragStartX0);
  const dy = Math.abs(t.clientY - dragStartY0);
  if (dx > 6 || dy > 6) { markDragJustHappened(); _pointerMoved = true; moveDraggedObject(t.clientX, t.clientY); e.preventDefault(); }
}

function moveDraggedObject(clientX, clientY) {
  if (!dragActive) return;
  const wrapper = document.getElementById('layoutContentWrapper');
  if (!wrapper) return;
  const wrapperRect = wrapper.getBoundingClientRect();
  let newX = clientX - wrapperRect.left - dragOffsetX;
  let newY = clientY - wrapperRect.top - dragOffsetY;
  newX = Math.max(0, newX);
  newY = Math.max(0, newY);

  // SNAP ke grid
  const snappedX = snapValue(newX);
  const snappedY = snapValue(newY);
  dragActive.style.left = snappedX + 'px';
  dragActive.style.top = snappedY + 'px';

  // Multi-drag pakai delta dari snapped
  const mainItem = layoutItems.find(i => String(i.id) === String(dragActive.dataset.id));
  if (mainItem) {
    const delta = { x: snappedX - (mainItem.x || 0), y: snappedY - (mainItem.y || 0) };
    multiDragGroup.forEach(g => {
      const it = layoutItems.find(i => String(i.id) === String(g.id));
      const el = document.querySelector(`.layout-object[data-id="${g.id}"]`);
      if (it && el) {
        const gx = snapEnabled ? snapValue(g.startX + delta.x) : g.startX + delta.x;
        const gy = snapEnabled ? snapValue(g.startY + delta.y) : g.startY + delta.y;
        el.style.left = Math.max(0, gx) + 'px';
        el.style.top = Math.max(0, gy) + 'px';
      }
    });
  }
}

function endDragMouse() {
  if (dragActive) {
    const id = dragActive.dataset.id;
    const item = layoutItems.find(i => String(i.id) === String(id));
    if (item) {
      const px = parseInt(dragActive.style.left) || 0;
      const py = parseInt(dragActive.style.top) || 0;
      if (String(id).startsWith('auto-')) { item.customX = px; item.customY = py; }
      else { item.x = px; item.y = py; }
      multiDragGroup.forEach(g => {
        const it = layoutItems.find(i => String(i.id) === String(g.id));
        const el = document.querySelector(`.layout-object[data-id="${g.id}"]`);
        if (it && el) {
          const nx = parseInt(el.style.left) || 0;
          const ny = parseInt(el.style.top) || 0;
          if (String(g.id).startsWith('auto-')) { it.customX = nx; it.customY = ny; }
          else { it.x = nx; it.y = ny; }
        }
      });
      if (item.type === 'conveyor') applyConveyorState(item);
      saveToStorage();
      pushHistory();
    }
  }
  dragActive = null;
  multiDragGroup = [];
  document.removeEventListener('mousemove', onDragMouse);
  document.removeEventListener('mouseup', endDragMouse);
}

function endDragTouch() {
  if (dragActive) {
    const id = dragActive.dataset.id;
    const item = layoutItems.find(i => String(i.id) === String(id));
    if (item) {
      const px = parseInt(dragActive.style.left) || 0;
      const py = parseInt(dragActive.style.top) || 0;
      if (String(id).startsWith('auto-')) { item.customX = px; item.customY = py; }
      else { item.x = px; item.y = py; }
      multiDragGroup.forEach(g => {
        const it = layoutItems.find(i => String(i.id) === String(g.id));
        const el = document.querySelector(`.layout-object[data-id="${g.id}"]`);
        if (it && el) {
          const nx = parseInt(el.style.left) || 0;
          const ny = parseInt(el.style.top) || 0;
          if (String(g.id).startsWith('auto-')) { it.customX = nx; it.customY = ny; }
          else { it.x = nx; it.y = ny; }
        }
      });
      if (item.type === 'conveyor') applyConveyorState(item);
      saveToStorage();
      pushHistory();
    }
  }
  dragActive = null;
  multiDragGroup = [];
  document.removeEventListener('touchmove', onDragTouch);
  document.removeEventListener('touchend', endDragTouch);
  document.removeEventListener('touchcancel', endDragTouch);
}

// ============================================================
// CLICK HANDLER — AUTO-CLEAR SELECTION
// ============================================================
document.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return;
  const obj = e.target.closest('.layout-object');
  if (!obj) {
    // Klik area kosong → clear selection
    if (!e.target.closest('#floatToolbar') && !e.target.closest('#settingPopup') && !e.target.closest('#floatingWidget') && !e.target.closest('.layout-editor-area')) {
      // klik di luar canvas = clear
      if (selectedObjIds.length > 0) clearSelection();
    }
    return;
  }
  if (e.target.classList.contains('resize-handle')) return;
  if (isDragJustHappened) { isDragJustHappened = false; return; }
  if (editModeObjId && String(editModeObjId) === String(obj.dataset.id)) return;

  const id = obj.dataset.id;
  if (e.ctrlKey || e.metaKey) {
    if (selectedObjIds.includes(id)) removeFromSelection(id);
    else addToSelection(id);
    return;
  }

  // Klik object lain = reset selection ke object ini saja
  const wasOtherSelected = selectedObjIds.length > 0 && !selectedObjIds.includes(id);
  selectedObjIds = [id];
  selectedObjId = id;
  updateSelectionVisuals();
  handleTap(obj);
});

document.addEventListener('dblclick', (e) => {
  if (!(e.target instanceof Element)) return;
  const obj = e.target.closest('.layout-object');
  if (!obj) return;
  if (e.target.classList.contains('resize-handle')) return;
  if (isDragJustHappened) return;
  const item = layoutItems.find(i => String(i.id) === String(obj.dataset.id));
  if (item && (item.locked || item.groupLocked)) return;
  enterEditMode(obj.dataset.id);
});

// ============================================================
// RESIZE OBJECT
// ============================================================
let resizeActive = null;
let resizeStartX = 0, resizeStartY = 0;
let resizeStartW = 0, resizeStartH = 0;

function startResizeMouse(e) {
  e.stopPropagation();
  const el = e.currentTarget.parentElement;
  const item = layoutItems.find(i => String(i.id) === String(el.dataset.id));
  if (item && (item.locked || item.groupLocked)) return;
  resizeActive = el;
  resizeStartX = e.clientX;
  resizeStartY = e.clientY;
  resizeStartW = parseInt(el.style.width) || 60;
  resizeStartH = parseInt(el.style.height) || 60;
  document.addEventListener('mousemove', onResizeMouse);
  document.addEventListener('mouseup', endResizeMouse);
  e.preventDefault();
}

function startResizeTouch(e) {
  e.stopPropagation();
  const el = e.currentTarget.parentElement;
  const item = layoutItems.find(i => String(i.id) === String(el.dataset.id));
  if (item && (item.locked || item.groupLocked)) return;
  const touch = e.touches[0];
  resizeActive = el;
  resizeStartX = touch.clientX;
  resizeStartY = touch.clientY;
  resizeStartW = parseInt(el.style.width) || 60;
  resizeStartH = parseInt(el.style.height) || 60;
  document.addEventListener('touchmove', onResizeTouch, { passive: false });
  document.addEventListener('touchend', endResizeTouch);
  document.addEventListener('touchcancel', endResizeTouch);
  e.preventDefault();
}

function onResizeMouse(e) { if (!resizeActive) return; applyResize(e.clientX, e.clientY); }
function onResizeTouch(e) { if (!resizeActive) return; applyResize(e.touches[0].clientX, e.touches[0].clientY); e.preventDefault(); }

function applyResize(cx, cy) {
  const dx = cx - resizeStartX, dy = cy - resizeStartY;
  const newW = Math.max(30, resizeStartW + dx);
  const newH = Math.max(30, resizeStartH + dy);
  resizeActive.style.width = newW + 'px';
  resizeActive.style.height = newH + 'px';
}

function endResizeMouse() {
  if (resizeActive) {
    const id = resizeActive.dataset.id;
    const item = layoutItems.find(i => String(i.id) === String(id));
    if (item) {
      item.width = parseInt(resizeActive.style.width) || 60;
      item.height = parseInt(resizeActive.style.height) || 60;
      saveToStorage();
      pushHistory();
    }
  }
  resizeActive = null;
  document.removeEventListener('mousemove', onResizeMouse);
  document.removeEventListener('mouseup', endResizeMouse);
}

function endResizeTouch() {
  if (resizeActive) {
    const id = resizeActive.dataset.id;
    const item = layoutItems.find(i => String(i.id) === String(id));
    if (item) {
      item.width = parseInt(resizeActive.style.width) || 60;
      item.height = parseInt(resizeActive.style.height) || 60;
      saveToStorage();
      pushHistory();
    }
  }
  resizeActive = null;
  document.removeEventListener('touchmove', onResizeTouch);
  document.removeEventListener('touchend', endResizeTouch);
  document.removeEventListener('touchcancel', endResizeTouch);
}

// ============================================================
// EDIT MODE
// ============================================================
function enterEditMode(id) {
  const item = layoutItems.find(i => String(i.id) === String(id));
  if (!item) return;
  if (item.type === 'op' || item.type === 'qc') return;
  if (item.locked || item.groupLocked) return;
  editModeObjId = id;
  document.querySelectorAll('.layout-object').forEach(el => {
    el.classList.toggle('edit-mode', String(el.dataset.id) === String(id));
  });
}
function exitEditMode() {
  editModeObjId = null;
  document.querySelectorAll('.layout-object').forEach(el => el.classList.remove('edit-mode'));
}

// ============================================================
// LOCK & GROUP
// ============================================================
function lockSelected() {
  if (selectedObjIds.length === 0) return;
  selectedObjIds.forEach(id => {
    const it = layoutItems.find(i => String(i.id) === String(id));
    if (it) it.locked = true;
  });
  saveToStorage(); renderLayout(); pushHistory();
}
function unlockSelected() {
  if (selectedObjIds.length === 0) return;
  selectedObjIds.forEach(id => {
    const it = layoutItems.find(i => String(i.id) === String(id));
    if (it) { it.locked = false; it.groupLocked = false; }
  });
  saveToStorage(); renderLayout(); pushHistory();
}
function groupSelected() {
  if (selectedObjIds.length < 2) return;
  const groupId = 'G' + groupCounter++;
  selectedObjIds.forEach(id => {
    const it = layoutItems.find(i => String(i.id) === String(id));
    if (it) it.groupId = groupId;
  });
  saveToStorage(); renderLayout(); pushHistory();
}
function ungroupSelected() {
  if (selectedObjIds.length === 0) return;
  selectedObjIds.forEach(id => {
    const it = layoutItems.find(i => String(i.id) === String(id));
    if (it) { delete it.groupId; delete it.groupLocked; }
  });
  saveToStorage(); renderLayout(); pushHistory();
}
function deleteSelected() {
  if (selectedObjIds.length === 0) return;
  if (!confirm('Hapus ' + selectedObjIds.length + ' object terpilih?')) return;
  layoutItems = layoutItems.filter(i => !selectedObjIds.includes(String(i.id)) || i.locked);
  clearSelection();
  saveToStorage(); renderLayout(); pushHistory();
}

// ============================================================
// SETTING POPUP
// ============================================================
const settingPopup = document.getElementById('settingPopup');
const popHeader = document.getElementById('popHeader');
const popTitle = document.getElementById('popTitle');
const popBody = document.getElementById('popBody');
const popActions = document.getElementById('popActions');
let popupOpenForId = null;

function openSettingPopup(id) {
  const item = layoutItems.find(i => String(i.id) === String(id));
  if (!item) return;
  popupOpenForId = id;

  const typeNames = { meja:'Meja', chute:'Chute', palet:'Palet', conveyor:'Conveyor', op:'Operator', qc:'Quality Control', panah:'Panah', strapping:'Mesin Strapping', laser:'Mesin Laser Marking', txt:'TXT Note' };
  popTitle.textContent = '⚙ ' + (typeNames[item.type] || item.type);

  let bodyHTML = '';
  let actionsHTML = '';

  if (item.locked || item.groupLocked) {
    bodyHTML = `<div class="pop-status-indicator pop-status-locked">🔒 OBJECT TERKUNCI</div>
      <div class="pop-info">Buka kunci untuk mengedit</div>`;
    actionsHTML = `<button class="pop-btn-unlock" onclick="popUnlock()">🔓 Buka Kunci</button>
      <button class="pop-btn-close" onclick="closeSettingPopup()">Tutup</button>`;
    popBody.innerHTML = bodyHTML;
    popActions.innerHTML = actionsHTML;
    settingPopup.classList.add('show');
    positionPopup();
    return;
  }

  if (item.type === 'conveyor') {
    const isOn = item.animating !== false;
    bodyHTML = `
      <div class="pop-status-indicator ${isOn ? 'pop-status-on' : 'pop-status-off'}" id="popStatusBadge">${isOn ? '● CONVEYOR AKTIF' : '■ CONVEYOR MATI'}</div>
      <div class="pop-row"><label>Conveyor Aktif</label><input type="checkbox" id="popAnim" ${isOn ? 'checked' : ''}></div>
      <div class="pop-row"><label>Kecepatan (m/s)</label><input type="number" id="popSpeed" step="0.1" min="0.1" max="5" value="${item.speed || 0.5}"></div>
      <div class="pop-info">Panjang: ${item.width}px · Lebar: ${item.height}px</div>`;
    actionsHTML = `<button class="pop-btn-rotate" onclick="popRotate()">↻ Putar</button>
      <button class="pop-btn-delete" onclick="popDelete()">🗑 Hapus</button>`;
  } else if (item.type === 'op' || item.type === 'qc') {
    bodyHTML = `<div class="pop-info">Station: ${item.station || '-'}</div>
      <div class="pop-info">Max Time: ${item.maxTime ? parseFloat(item.maxTime).toFixed(2) : '-'}s</div>
      <div class="pop-info">Drag untuk pindah posisi</div>`;
    actionsHTML = `<button class="pop-btn-rotate" onclick="popRotate()">↻ Putar</button>`;
  } else if (item.type === 'txt') {
    bodyHTML = `
      <div class="pop-row" style="flex-direction:column;align-items:stretch;"><label>Teks Catatan</label>
      <textarea class="pop-textarea" id="popTxtText">${escapeHtml(item.text || '')}</textarea></div>
      <div class="pop-row"><label>Ukuran Font</label><input type="number" id="popTxtFontSize" min="8" max="48" value="${item.fontSize || 14}"></div>
      <div class="pop-row"><label>Warna Font</label><input type="color" id="popTxtFontColor" value="${item.fontColor || '#78350f'}"></div>
      <div class="pop-row"><label>Warna Background</label><input type="color" id="popTxtBgColor" value="${item.bgColor || '#fef3c7'}"></div>
      <div class="pop-row"><label>Font Family</label>
        <select id="popTxtFontFamily">
          <option value="Arial" ${(item.fontFamily||'Arial')==='Arial'?'selected':''}>Arial</option>
          <option value="Times New Roman" ${item.fontFamily==='Times New Roman'?'selected':''}>Times New Roman</option>
          <option value="Courier New" ${item.fontFamily==='Courier New'?'selected':''}>Courier New</option>
        </select></div>`;
    actionsHTML = `<button class="pop-btn-rotate" onclick="popRotate()">↻ Putar</button>
      <button class="pop-btn-delete" onclick="popDelete()">🗑 Hapus</button>`;
  } else {
    bodyHTML = `<div class="pop-info">Lebar: ${item.width}px · Tinggi: ${item.height}px</div>
      <div class="pop-info">Rotasi: ${item.rotation || 0}°</div>`;
    actionsHTML = `<button class="pop-btn-rotate" onclick="popRotate()">↻ Putar</button>
      <button class="pop-btn-delete" onclick="popDelete()">🗑 Hapus</button>`;
  }

  popBody.innerHTML = bodyHTML;
  popActions.innerHTML = actionsHTML;

  const speedInput = document.getElementById('popSpeed');
  if (speedInput) speedInput.addEventListener('input', () => {
    const it = layoutItems.find(i => String(i.id) === String(popupOpenForId));
    if (it) { it.speed = Math.max(0.1, Math.min(5, parseFloat(speedInput.value) || 0.5)); saveToStorage(); applyConveyorState(it); }
  });
  const animInput = document.getElementById('popAnim');
  if (animInput) animInput.addEventListener('change', () => {
    const it = layoutItems.find(i => String(i.id) === String(popupOpenForId));
    if (it) {
      it.animating = animInput.checked; saveToStorage(); applyConveyorState(it);
      const badge = document.getElementById('popStatusBadge');
      if (badge) {
        if (animInput.checked) { badge.className='pop-status-indicator pop-status-on'; badge.textContent='● CONVEYOR AKTIF'; }
        else { badge.className='pop-status-indicator pop-status-off'; badge.textContent='■ CONVEYOR MATI'; }
      }
    }
  });
  const txtText = document.getElementById('popTxtText');
  if (txtText) txtText.addEventListener('input', () => {
    const it = layoutItems.find(i => String(i.id) === String(popupOpenForId));
    if (it) { it.text = txtText.value; saveToStorage(); renderLayout(); }
  });
  ['popTxtFontSize','popTxtFontColor','popTxtBgColor','popTxtFontFamily'].forEach(eid => {
    const el = document.getElementById(eid);
    if (el) el.addEventListener('input', () => {
      const it = layoutItems.find(i => String(i.id) === String(popupOpenForId));
      if (!it) return;
      if (eid==='popTxtFontSize') it.fontSize = Math.max(8, Math.min(48, parseInt(el.value)||14));
      if (eid==='popTxtFontColor') it.fontColor = el.value;
      if (eid==='popTxtBgColor') it.bgColor = el.value;
      if (eid==='popTxtFontFamily') it.fontFamily = el.value;
      saveToStorage(); renderLayout();
    });
  });

  settingPopup.classList.add('show');
  positionPopup();
  document.querySelectorAll('.layout-object').forEach(el => {
    el.classList.toggle('selected', String(el.dataset.id) === String(id));
  });
  selectedObjId = id;
}

function positionPopup() {
  if (!settingPopup.style.left || settingPopup.style.left === '0px') {
    settingPopup.style.left = Math.max(10, (window.innerWidth - 300) / 2) + 'px';
    settingPopup.style.top = Math.max(10, (window.innerHeight - 400) / 2) + 'px';
  }
}

function closeSettingPopup() {
  settingPopup.classList.remove('show');
  popupOpenForId = null;
  selectedObjId = null;
  document.querySelectorAll('.layout-object').forEach(el => el.classList.remove('selected'));
}

function popRotate() {
  if (!popupOpenForId) return;
  const item = layoutItems.find(i => String(i.id) === String(popupOpenForId));
  if (!item) return;
  item.rotation = ((item.rotation || 0) + 90) % 360;
  if (item.rotation === 90 || item.rotation === 270) {
    const tmp = item.width; item.width = item.height; item.height = tmp;
  }
  saveToStorage(); renderLayout(); openSettingPopup(item.id); pushHistory();
}

function popDelete() {
  if (!popupOpenForId) return;
  const item = layoutItems.find(i => String(i.id) === String(popupOpenForId));
  if (!item) return;
  // ... (sisa kode popDelete dan fungsi lainnya)
}s
