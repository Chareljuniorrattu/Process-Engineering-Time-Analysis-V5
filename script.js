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

  if (tapTargetId !== id) {
    tapCount = 0;
    tapTargetId = id;
    if (tapTimer) clearTimeout(tapTimer);
  }
  tapCount++;

  el.classList.remove('tap-flash-1', 'tap-flash-2');
  void el.offsetWidth;
  if (tapCount === 1) el.classList.add('tap-flash-1');
  else if (tapCount === 2) { el.classList.remove('tap-flash-1'); el.classList.add('tap-flash-2'); }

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

  if (tapCount >= 3) {
    tapCount = 0;
    tapTargetId = null;
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    lastTapTime = 0;
    openSettingPopup(id);
    return;
  }

  lastTapTime = now;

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

  const snappedX = snapValue(newX);
  const snappedY = snapValue(newY);
  dragActive.style.left = snappedX + 'px';
  dragActive.style.top = snappedY + 'px';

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
    if (!e.target.closest('#floatToolbar') && !e.target.closest('#settingPopup') && !e.target.closest('#floatingWidget') && !e.target.closest('.layout-editor-area')) {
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
  if (!confirm('Hapus object ini?')) return;
  layoutItems = layoutItems.filter(i => String(i.id) !== String(popupOpenForId));
  saveToStorage(); closeSettingPopup(); renderLayout(); pushHistory();
}

function popUnlock() {
  if (!popupOpenForId) return;
  const item = layoutItems.find(i => String(i.id) === String(popupOpenForId));
  if (item) { item.locked = false; item.groupLocked = false; saveToStorage(); renderLayout(); pushHistory(); openSettingPopup(item.id); }
}

(function initPopupDrag() {
  let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
  function start(cx, cy) { dragging = true; sx = cx; sy = cy; ox = parseInt(settingPopup.style.left)||0; oy = parseInt(settingPopup.style.top)||0; }
  function move(cx, cy) { if (!dragging) return; settingPopup.style.left = (ox + cx - sx) + 'px'; settingPopup.style.top = (oy + cy - sy) + 'px'; }
  popHeader.addEventListener('mousedown', (e) => { if (e.target.closest('.pop-close')) return; start(e.clientX, e.clientY); document.addEventListener('mousemove', onM); document.addEventListener('mouseup', onU); e.preventDefault(); });
  popHeader.addEventListener('touchstart', (e) => { if (e.target.closest('.pop-close')) return; const t = e.touches[0]; start(t.clientX, t.clientY); document.addEventListener('touchmove', onMT, {passive:false}); document.addEventListener('touchend', onUT); document.addEventListener('touchcancel', onUT); }, {passive:true});
  function onM(e) { move(e.clientX, e.clientY); }
  function onMT(e) { const t = e.touches[0]; move(t.clientX, t.clientY); e.preventDefault(); }
  function onU() { dragging = false; document.removeEventListener('mousemove', onM); document.removeEventListener('mouseup', onU); }
  function onUT() { dragging = false; document.removeEventListener('touchmove', onMT); document.removeEventListener('touchend', onUT); document.removeEventListener('touchcancel', onUT); }
})();

document.addEventListener('pointerdown', (e) => {
  if (!settingPopup.classList.contains('show')) return;
  if (!(e.target instanceof Element)) return;
  if (settingPopup.contains(e.target)) return;
  if (e.target.closest('.layout-object')) return;
  if (e.target.closest('.resize-handle')) return;
  closeSettingPopup();
}, true);

document.addEventListener('pointerdown', (e) => {
  if (!editModeObjId) return;
  if (!(e.target instanceof Element)) return;
  const isHandle = e.target.classList.contains('resize-handle');
  if (!isHandle) exitEditMode();
}, true);

// ============================================================
// DRAG AREA SELECTION (multi-select)
// ============================================================
(function initAreaSelection() {
  const canvas = document.getElementById('layoutCanvas');
  const wrapper = document.getElementById('layoutContentWrapper');
  const box = document.getElementById('selectionBox');
  let isSelecting = false, startX = 0, startY = 0;

  canvas.addEventListener('mousedown', (e) => {
    if (e.target !== canvas && e.target !== wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    startX = e.clientX - rect.left + canvas.scrollLeft;
    startY = e.clientY - rect.top + canvas.scrollTop;
    isSelecting = true;
    box.style.display = 'block';
    box.style.left = startX + 'px';
    box.style.top = startY + 'px';
    box.style.width = '0px';
    box.style.height = '0px';
  });
  canvas.addEventListener('mousemove', (e) => {
    if (!isSelecting) return;
    const rect = wrapper.getBoundingClientRect();
    const cx = e.clientX - rect.left + canvas.scrollLeft;
    const cy = e.clientY - rect.top + canvas.scrollTop;
    const x = Math.min(startX, cx), y = Math.min(startY, cy);
    const w = Math.abs(cx - startX), h = Math.abs(cy - startY);
    box.style.left = x + 'px'; box.style.top = y + 'px';
    box.style.width = w + 'px'; box.style.height = h + 'px';
  });
  canvas.addEventListener('mouseup', () => {
    if (!isSelecting) return;
    isSelecting = false;
    box.style.display = 'none';
    const bx = parseInt(box.style.left)||0, by = parseInt(box.style.top)||0;
    const bw = parseInt(box.style.width)||0, bh = parseInt(box.style.height)||0;
    if (bw < 5 && bh < 5) {
      if (selectedObjIds.length > 0) clearSelection();
      return;
    }
    const newSel = [];
    layoutItems.forEach(it => {
      const ix = it.x || 0, iy = it.y || 0;
      const iw = it.width || 60, ih = it.height || 60;
      if (ix < bx + bw && ix + iw > bx && iy < by + bh && iy + ih > by) {
        newSel.push(it.id);
      }
    });
    if (newSel.length > 0) {
      selectedObjIds = newSel;
      updateSelectionVisuals();
    } else {
      if (selectedObjIds.length > 0) clearSelection();
    }
  });
})();

// ============================================================
// NUDGE (ARROW KEYS) + SHORTCUT
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.key === 'Escape') { if (isLayoutFullscreen) exitLayoutFullscreen(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoAction(); return; }
  if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redoAction(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAllObjects(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedObjIds.length > 0) { e.preventDefault(); copySelected(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard.length > 0) { e.preventDefault(); pasteObjects(); return; }
  if (e.key === 'Delete' && selectedObjIds.length > 0) { e.preventDefault(); deleteSelected(); return; }

  const arrows = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  if (arrows.includes(e.key) && selectedObjIds.length > 0) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    let dx = 0, dy = 0;
    if (e.key === 'ArrowUp') dy = -step;
    if (e.key === 'ArrowDown') dy = step;
    if (e.key === 'ArrowLeft') dx = -step;
    if (e.key === 'ArrowRight') dx = step;
    selectedObjIds.forEach(id => {
      const it = layoutItems.find(i => String(i.id) === String(id));
      if (!it || it.locked || it.groupLocked) return;
      if (String(id).startsWith('auto-')) {
        it.customX = Math.max(0, (it.customX !== undefined ? it.customX : it.x) + dx);
        it.customY = Math.max(0, (it.customY !== undefined ? it.customY : it.y) + dy);
      } else {
        it.x = Math.max(0, (it.x||0) + dx);
        it.y = Math.max(0, (it.y||0) + dy);
      }
    });
    saveToStorage(); renderLayout(); pushHistory();
  }
});

// ============================================================
// RESET & DOWNLOAD
// ============================================================
function resetLayoutPositions() {
  if (!confirm('Hapus semua object layout manual? Objek OP/QC dari data tabel tetap ada.')) return;
  layoutItems = layoutItems.filter(i => String(i.id).startsWith('auto-'));
  layoutItems.forEach(i => { delete i.customX; delete i.customY; delete i.locked; delete i.groupId; delete i.groupLocked; });
  spawnOffsetCounter = 0;
  clearSelection();
  saveToStorage(); renderLayout(); pushHistory();
}

function getRotatedBBox(item) {
  const x = item.x || 0, y = item.y || 0;
  const w = item.width || 60, h = item.height || 60;
  const r = ((item.rotation || 0) % 360 + 360) % 360;
  const rad = r * Math.PI / 180;
  const cos = Math.abs(Math.cos(rad)), sin = Math.abs(Math.sin(rad));
  const bw = w*cos + h*sin, bh = w*sin + h*cos;
  const cx = x + w/2, cy = y + h/2;
  return { left: cx - bw/2, top: cy - bh/2, right: cx + bw/2, bottom: cy + bh/2 };
}

function downloadLayoutImage() {
  const wrapper = document.getElementById('layoutContentWrapper');
  if (!wrapper) { alert('Layout belum siap'); return; }
  let minX = 0, minY = 0, maxX = 600, maxY = 400;
  layoutItems.forEach(item => {
    const bb = getRotatedBBox(item);
    maxX = Math.max(maxX, bb.right + 100);
    maxY = Math.max(maxY, bb.bottom + 100);
    minX = Math.min(minX, bb.left);
    minY = Math.min(minY, bb.top);
  });
  const offsetX = minX < 0 ? -minX + 20 : 0;
  const offsetY = minY < 0 ? -minY + 20 : 0;
  maxX += offsetX; maxY += offsetY;
  const clone = document.createElement('div');
  clone.style.position = 'fixed'; clone.style.left = '-99999px'; clone.style.top = '0';
  clone.style.width = maxX + 'px'; clone.style.height = maxY + 'px';
  clone.style.background = '#f1f5f9';
  clone.style.backgroundImage = 'linear-gradient(#e2e8f0 1px, transparent 1px),linear-gradient(90deg, #e2e8f0 1px, transparent 1px)';
  clone.style.backgroundSize = '20px 20px';
  clone.style.border = '3px solid #94a3b8'; clone.style.borderRadius = '12px'; clone.style.overflow = 'hidden';
  const inner = wrapper.cloneNode(true);
  inner.style.position = 'relative'; inner.style.width = maxX + 'px'; inner.style.height = maxY + 'px';
  inner.style.transform = 'none';
  if (offsetX || offsetY) {
    inner.style.paddingLeft = offsetX + 'px'; inner.style.paddingTop = offsetY + 'px'; inner.style.boxSizing = 'border-box';
  }
  inner.querySelectorAll('.obj-conveyor').forEach(el => {
    el.style.animation = 'none';
    el.style.backgroundPosition = '0 0';
  });
  inner.querySelectorAll('.obj-conveyor:not(.animating)').forEach(el => {
    el.style.opacity = '0.8';
    el.style.filter = 'grayscale(0.35)';
  });
  inner.querySelectorAll('.resize-handle').forEach(el => el.remove());
  inner.querySelectorAll('.edit-mode, .selected, .multi-selected').forEach(el => {
    el.classList.remove('edit-mode'); el.classList.remove('selected'); el.classList.remove('multi-selected');
  });
  const emptyHint = inner.querySelector('#emptyHint'); if (emptyHint) emptyHint.remove();
  const selBox = inner.querySelector('#selectionBox'); if (selBox) selBox.remove();
  clone.appendChild(inner);
  const title = document.createElement('div');
  title.textContent = (currentType || 'LAYOUT PRODUKSI') + ' — ' + new Date().toLocaleString('id-ID');
  title.style.cssText = 'position:absolute;top:8px;left:12px;right:12px;font-size:14px;font-weight:900;color:#1e3a8a;text-align:center;background:rgba(255,255,255,0.9);padding:6px;border-radius:6px;border:1px solid #cbd5e1;z-index:100;';
  clone.appendChild(title);
  document.body.appendChild(clone);
  html2canvas(clone, { backgroundColor:'#f1f5f9', scale:2, useCORS:true, logging:false, width:maxX, height:maxY }).then(canvas => {
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 20px Arial'; ctx.fillStyle = 'rgba(30,58,138,0.55)'; ctx.textAlign = 'right';
    ctx.fillText('PE Time Analysis System', canvas.width - 20, canvas.height - 20);
    const link = document.createElement('a');
    const safeType = (currentType||'Layout').replace(/[^a-zA-Z0-9]/g,'_');
    const ts = new Date().toISOString().slice(0,19).replace(/[:T]/g,'-');
    link.download = `Layout_${safeType}_${ts}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.click();
    document.body.removeChild(clone);
  }).catch(err => { console.error(err); document.body.removeChild(clone); alert('Gagal download. Coba lagi.'); });
}

// ============================================================
// FULLSCREEN
// ============================================================
let isLayoutFullscreen = false;
function toggleLayoutFullscreen() { if (!isLayoutFullscreen) enterLayoutFullscreen(); else exitLayoutFullscreen(); }
function enterLayoutFullscreen() {
  isLayoutFullscreen = true;
  document.body.classList.add('layout-fullscreen-active');
  const btn = document.getElementById('btnFullscreen');
  if (btn) btn.classList.add('active');
  setTimeout(() => renderLayout(), 100);
}
function exitLayoutFullscreen() {
  isLayoutFullscreen = false;
  document.body.classList.remove('layout-fullscreen-active');
  const btn = document.getElementById('btnFullscreen');
  if (btn) btn.classList.remove('active');
  setTimeout(() => renderLayout(), 100);
}

// ============================================================
// DATA PE
// ============================================================
function addData() {
  const type = document.getElementById('typeName').value;
  const task = document.getElementById('task').value;
  const stationType = document.getElementById('stationType').value;
  const s1 = Number(document.getElementById('s1').value)||0;
  const s2 = Number(document.getElementById('s2').value)||0;
  const s3 = Number(document.getElementById('s3').value)||0;
  const s4 = Number(document.getElementById('s4').value)||0;
  const s5 = Number(document.getElementById('s5').value)||0;
  const workHour = parseFloat(document.getElementById('workHour').value)||7;
  const operator = parseFloat(document.getElementById('operator').value)||1;
  const editIndex = parseInt(document.getElementById('editIndex').value);
  if (!type && dataList.length === 0) { aiBicara("Isi Name Type dulu."); document.getElementById('typeName').focus(); return; }
  if (!task || task.trim()==='') { aiBicara("Isi Job Title dulu."); document.getElementById('task').focus(); return; }
  if (s1===0 && s2===0 && s3===0 && s4===0 && s5===0) { aiBicara("Isi minimal satu time step."); document.getElementById('s1').focus(); return; }
  if (type) { currentType = type; document.getElementById('chartTitle').innerText = currentType.toUpperCase(); }
  const avg = ((s1+s2+s3+s4+s5)/5).toFixed(2);
  const biggest = Math.max(s1,s2,s3,s4,s5);
  const cycleTime = biggest / operator;
  const smallest = Math.min(s1,s2,s3,s4,s5);
  const outputHour = cycleTime>0 ? Math.floor(3600/cycleTime) : 0;
  const outputDay = outputHour * workHour;
  const data = { type:currentType, station: editIndex !== -1 ? dataList[editIndex].station : (dataList.length+1), task, stationType, operator, s1,s2,s3,s4,s5, avg, biggest, cycleTime, smallest, outputHour, outputDay, workHour };
  if (editIndex !== -1) { dataList[editIndex] = data; document.getElementById('editIndex').value='-1'; document.getElementById('btnSubmit').innerText='+ Tambah Data'; }
  else { dataList.push(data); }
  renderTable(); renderNativeChart(); renderLayout(); saveToStorage();
  document.getElementById('task').value = '';
  ['s1','s2','s3','s4','s5'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('task').focus();
}

function renderTable() {
  const tbody = document.querySelector('#dataTable tbody');
  tbody.innerHTML = '';
  let maxCycleTime = 0, bottleneckItem = null;
  if (dataList.length > 0) maxCycleTime = Math.max(...dataList.map(d => Number(d.cycleTime)||0));
  dataList.forEach((item, index) => {
    const row = document.createElement('tr');
    const cct = Number(item.cycleTime)||0;
    if (cct === maxCycleTime && maxCycleTime > 0) { row.classList.add('bottleneck'); bottleneckItem = item; }
    const roleBadge = item.stationType==='QC' ? '<span class="badge-qc">QC</span>' : '<span class="badge-op">OP</span>';
    row.innerHTML = `<td>${item.station}</td><td>${item.type}</td><td>${item.task}</td><td>${roleBadge}</td><td>${item.operator}</td><td>${item.s1}</td><td>${item.s2}</td><td>${item.s3}</td><td>${item.s4}</td><td>${item.s5}</td><td>${item.avg}</td><td>${item.biggest}</td><td>${item.smallest}</td><td>${item.outputHour}</td><td>${item.outputDay}</td><td>${(cct===maxCycleTime && maxCycleTime>0)?'BOTTLENECK':'NORMAL'}</td><td><button class="btn-edit" onclick="confirmEdit(${index})">Edit</button></td>`;
    tbody.appendChild(row);
  });
  const totalPos = dataList.length;
  const totalManPower = dataList.reduce((s,d)=>s+parseFloat(d.operator),0);
  const totalCT = dataList.reduce((s,d)=>s+parseFloat(d.cycleTime),0);
  const lbr = totalPos>0 && maxCycleTime>0 ? ((totalCT/(maxCycleTime*totalPos))*100).toFixed(2) : 0;
  const finalHour = maxCycleTime>0 ? Math.floor(3600/maxCycleTime) : 0;
  const currentWorkHour = dataList.length>0 ? (dataList[dataList.length-1].workHour||7) : 7;
  document.getElementById('totalOutput').innerText = finalHour * currentWorkHour;
  document.getElementById('totalPerJam').innerText = finalHour;
  document.getElementById('bottleneckPos').innerText = lbr + '%';
  document.getElementById('totalManPower').innerText = totalManPower;
  calculatePEDashboard(lbr, bottleneckItem);
}

function calculatePEDashboard(lbr, bnItem) {
  const vEff = document.getElementById('peEffValue'), sEff = document.getElementById('peEffStatus'), cEff = document.getElementById('peEffCard');
  const vBn = document.getElementById('peBnValue'), dBn = document.getElementById('peBnDesc'), vLoss = document.getElementById('peLossValue');
  const boxAdv = document.getElementById('peAdviceBox'), textAdv = document.getElementById('peAdviceText');
  if (dataList.length === 0) {
    vEff.innerText='0.00%'; sEff.innerText='Belum ada data masuk'; cEff.className='pe-metric-card'; vBn.innerText='-'; dBn.innerText='Hambatan belum terdeteksi'; vLoss.innerText='0.00%'; boxAdv.style.display='none'; return;
  }
  vEff.innerText = lbr + '%'; cEff.className = 'pe-metric-card';
  let effLabel = 'POOR EFFICIENCY';
  if (lbr >= 85) { effLabel='EXCELLENT LBR'; cEff.className='pe-metric-card card-success'; }
  else if (lbr >= 75) effLabel='GOOD LBR';
  else if (lbr >= 55) effLabel='FAIR LBR';
  sEff.innerText = 'Kategori: ' + effLabel;
  if (bnItem) { vBn.innerText='Pos ' + bnItem.station; dBn.innerText='Tugas: ' + bnItem.task + ' (' + parseFloat(bnItem.cycleTime).toFixed(2) + 's)'; }
  else { vBn.innerText='-'; dBn.innerText='Belum terdeteksi'; }
  vLoss.innerText = (100-lbr).toFixed(2) + '%'; boxAdv.style.display='block';
  if (lbr >= 85) { boxAdv.style.borderLeftColor='#10b981'; boxAdv.style.background='#f0fdf4'; textAdv.innerHTML='Lintasan perakitan sangat seimbang (LBR > 85%). Pertahankan metode kerja saat ini.'; }
  else { boxAdv.style.borderLeftColor='#d97706'; boxAdv.style.background='#fffbec'; textAdv.innerHTML='Ketidakseimbangan lintasan <b>'+(100-lbr).toFixed(2)+'%</b>. Bottleneck di <b>Pos '+(bnItem?bnItem.station:'-')+'</b>.<br><b>Rekomendasi:</b> Bedah gerakan dengan prinsip ECRS, pindahkan sebagian tugas ke stasiun sekitar.'; }
}

function renderNativeChart() {
  const wrapper = document.getElementById('chartWrapper');
  wrapper.innerHTML = '';
  if (dataList.length === 0) return;
  const maxCT = Math.max(...dataList.map(d => parseFloat(d.cycleTime)));
  dataList.forEach(item => {
    const cct = parseFloat(item.cycleTime);
    const h = maxCT > 0 ? (cct/maxCT)*210 : 0;
    const g = document.createElement('div');
    g.className = 'bar-group';
    g.innerHTML = `<div class="bar-text-value">${cct.toFixed(2)}</div><div class="bar-rect ${cct===maxCT?'highlight-red':''}" style="height:${h}px;"></div><div class="bar-label-node">${item.station}</div>`;
    wrapper.appendChild(g);
  });
}

function confirmEdit(index) {
  if (!confirm('Yakin mau edit data ini?')) return;
  const item = dataList[index];
  document.getElementById('typeName').value = item.type;
  document.getElementById('task').value = item.task;
  document.getElementById('stationType').value = item.stationType || 'OP';
  ['s1','s2','s3','s4','s5'].forEach((id,i) => document.getElementById(id).value = item['s'+(i+1)]);
  document.getElementById('operator').value = item.operator;
  document.getElementById('workHour').value = item.workHour;
  document.getElementById('editIndex').value = index;
  document.getElementById('btnSubmit').innerText = 'Simpan Perubahan';
}

function exportExcel() {
  if (dataList.length === 0) { alert('Tidak ada data untuk di-export!'); return; }
  let xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="TitleStyle"><Font ss:FontName="Calibri" ss:Size="18" ss:Bold="1"/><Alignment ss:Horizontal="Center"/></Style><Style ss:ID="HeaderStyle"><Interior ss:Color="#C0C0C0" ss:Pattern="Solid"/><Font ss:Bold="1"/><Alignment ss:Horizontal="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous"/><Border ss:Position="Left" ss:LineStyle="Continuous"/><Border ss:Position="Right" ss:LineStyle="Continuous"/><Border ss:Position="Top" ss:LineStyle="Continuous"/></Borders></Style><Style ss:ID="DataStyle"><Alignment ss:Horizontal="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous"/><Border ss:Position="Left" ss:LineStyle="Continuous"/><Border ss:Position="Right" ss:LineStyle="Continuous"/><Border ss:Position="Top" ss:LineStyle="Continuous"/></Borders></Style></Styles><Worksheet ss:Name="Time Analysis"><Table>`;
  xml += `<Row><Cell ss:MergeAcross="14" ss:StyleID="TitleStyle"><Data ss:Type="String">${currentType.toUpperCase()}</Data></Cell></Row><Row></Row>`;
  xml += `<Row ss:StyleID="HeaderStyle"><Cell><Data ss:Type="String">Station</Data></Cell><Cell><Data ss:Type="String">Type</Data></Cell><Cell><Data ss:Type="String">Job</Data></Cell><Cell><Data ss:Type="String">Role</Data></Cell><Cell><Data ss:Type="String">MP</Data></Cell><Cell><Data ss:Type="String">X1</Data></Cell><Cell><Data ss:Type="String">X2</Data></Cell><Cell><Data ss:Type="String">X3</Data></Cell><Cell><Data ss:Type="String">X4</Data></Cell><Cell><Data ss:Type="String">X5</Data></Cell><Cell><Data ss:Type="String">Avg</Data></Cell><Cell><Data ss:Type="String">Max</Data></Cell><Cell><Data ss:Type="String">Min</Data></Cell><Cell><Data ss:Type="String">Out/Hour</Data></Cell><Cell><Data ss:Type="String">Out/Day</Data></Cell></Row>`;
  dataList.forEach(item => {
    const role = item.stationType==='QC'?'QC Inspector':'Operator';
    xml += `<Row ss:StyleID="DataStyle"><Cell><Data ss:Type="Number">${item.station}</Data></Cell><Cell><Data ss:Type="String">${item.type}</Data></Cell><Cell><Data ss:Type="String">${item.task}</Data></Cell><Cell><Data ss:Type="String">${role}</Data></Cell><Cell><Data ss:Type="Number">${item.operator}</Data></Cell><Cell><Data ss:Type="Number">${item.s1}</Data></Cell><Cell><Data ss:Type="Number">${item.s2}</Data></Cell><Cell><Data ss:Type="Number">${item.s3}</Data></Cell><Cell><Data ss:Type="Number">${item.s4}</Data></Cell><Cell><Data ss:Type="Number">${item.s5}</Data></Cell><Cell><Data ss:Type="Number">${item.avg}</Data></Cell><Cell><Data ss:Type="Number">${item.biggest}</Data></Cell><Cell><Data ss:Type="Number">${item.smallest}</Data></Cell><Cell><Data ss:Type="Number">${item.outputHour}</Data></Cell><Cell><Data ss:Type="Number">${item.outputDay}</Data></Cell></Row>`;
  });
  xml += `</Table></Worksheet></Workbook>`;
  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${(currentType||'Time_Analysis').replace(/[^a-zA-Z0-9]/g,'_')}_${new Date().toISOString().slice(0,10)}.xls`;
  link.click();
  aiBicara('Excel berhasil diunduh.');
}

function clearAllData() {
  if (!confirm('Hapus SEMUA data (tabel PE + layout)?')) return;
  dataList = []; currentType = ''; layoutItems = []; spawnOffsetCounter = 0; groupCounter = 1;
  historyStack = []; historyIndex = -1;
  localStorage.removeItem('peData'); localStorage.removeItem('peType'); localStorage.removeItem('peLayoutItems'); localStorage.removeItem('peGroupCounter');
  document.getElementById('typeName').value = '';
  document.getElementById('task').value = '';
  ['s1','s2','s3','s4','s5'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('editIndex').value = '-1';
  document.getElementById('btnSubmit').innerText = '+ Tambah Data';
  document.getElementById('chartTitle').innerText = 'LINE TIME ANALYSIS';
  closeSettingPopup(); exitEditMode(); clearSelection();
  renderTable(); renderNativeChart(); renderLayout();
  pushHistory();
  aiBicara('Semua data dan layout telah dibersihkan.');
}

function aiBicara(teks) {
  const bubble = document.getElementById('aiSpeechBubble');
  if (bubble) bubble.innerText = teks;
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(teks);
    u.lang = 'id-ID';
    window.speechSynthesis.speak(u);
  }
}

// ============================================================
// FLOATING WIDGET
// ============================================================
let fwClockInterval = null;
let fwSwElapsed = 0, fwSwStart = 0, fwSwIsRunning = false, fwSwInterval = null, fwSwLapCount = 0, fwSwLastLap = 0;
let fwCalcValue = '';
let _fwCameraStream = null, _fwMediaRecorder = null, _fwRecordChunks = [], _fwFacingMode = 'environment', _fwRecordInterval = null, _fwRecordDuration = 0;
let fwYoutubeVideoId = 'dQw4w9WgXcQ';
let fwVisible = true, fwIsDragging = false, fwIsResizing = false;
let fwDragStartX, fwDragStartY, fwStartLeft, fwStartTop;
let fwResizeStartX, fwResizeStartY, fwStartWidth, fwStartHeight;

const fw = document.getElementById('floatingWidget');
const fwHandle = document.getElementById('fwDragHandle');
const fwResizeEl = document.getElementById('fwResizeHandle');
const fwMenuView = document.getElementById('fwMenuView');
const fwWidgetView = document.getElementById('fwWidgetView');
const fwWidgetContent = document.getElementById('fwWidgetContent');
const fwWidgetTitle = document.getElementById('fwWidgetTitle');
const fwTitle = document.getElementById('fwTitle');

function fwOpenWidget(type) {
  fwMenuView.style.display = 'none';
  fwWidgetView.classList.add('active');
  const names = { clock:'🕒 Jam', stopwatch:'⏱ Stopwatch', calculator:'🧮 Kalkulator', camera:'📷 Kamera', youtube:'▶️ YouTube' };
  fwWidgetTitle.textContent = names[type] || 'Widget';
  fwTitle.innerHTML = `⚡ ${names[type] || 'Widget'}`;
  fwRenderWidget(type);
}
function fwBackToMenu() {
  fwMenuView.style.display = 'grid';
  fwWidgetView.classList.remove('active');
  fwTitle.innerHTML = '⚡ Tools <span class="fw-badge">menu</span>';
  if (_fwCameraStream) { _fwCameraStream.getTracks().forEach(t => t.stop()); _fwCameraStream = null; }
  if (_fwRecordInterval) { clearInterval(_fwRecordInterval); _fwRecordInterval = null; }
}

function fwRenderWidget(type) {
  fwWidgetContent.innerHTML = '';
  let html = '';
  switch(type) {
    case 'clock':
      html = `<div class="fw-clock"><div class="fw-clock-circle"><div id="fwDigitalClock">00:00:00</div></div></div>`;
      if (!fwClockInterval) fwClockInterval = setInterval(() => {
        const el = document.getElementById('fwDigitalClock');
        if (el) { const n = new Date(); el.innerText = `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}:${String(n.getSeconds()).padStart(2,'0')}`; }
      }, 1000);
      break;
    case 'stopwatch':
      html = `<div class="fw-sw-display"><span id="fwStopwatchMain">00:00:00</span><span id="fwStopwatchMs">.000</span></div>
        <div class="fw-sw-buttons"><button class="fw-sw-start" onclick="fwStartSw()">START</button><button class="fw-sw-stop" onclick="fwStopSw()">STOP</button><button class="fw-sw-reset" onclick="fwResetSw()">RESET</button><button class="fw-sw-lap" onclick="fwLapSw()">LAP</button></div>
        <div class="fw-lap-container" id="fwLapList"></div>`;
      break;
    case 'calculator':
      html = `<div class="fw-calc-display"><input type="text" id="fwCalcInput" readonly value="${fwCalcValue}"></div>
        <div class="fw-calc-buttons">
          <button onclick="fwAddCalc('C')">C</button><button onclick="fwAddCalc('%')">%</button><button onclick="fwAddCalc('÷')">÷</button><button onclick="fwAddCalc('×')">×</button>
          <button onclick="fwAddCalc('7')">7</button><button onclick="fwAddCalc('8')">8</button><button onclick="fwAddCalc('9')">9</button><button onclick="fwAddCalc('-')">−</button>
          <button onclick="fwAddCalc('4')">4</button><button onclick="fwAddCalc('5')">5</button><button onclick="fwAddCalc('6')">6</button><button onclick="fwAddCalc('+')">+</button>
          <button onclick="fwAddCalc('1')">1</button><button onclick="fwAddCalc('2')">2</button><button onclick="fwAddCalc('3')">3</button><button class="fw-calc-equal" onclick="fwCalcResult()">=</button>
          <button onclick="fwAddCalc('0')">0</button><button onclick="fwAddCalc('.')">.</button>
        </div>`;
      break;
    case 'camera':
      html = `<div class="fw-camera"><video id="fwCameraPreview" autoplay playsinline muted></video>
        <div id="fwRecordTimer" class="fw-blink">● REC 00:00</div>
        <canvas id="fwPhotoCanvas" style="display:none;"></canvas>
        <div class="fw-cam-buttons"><button class="fw-cam-btn fw-cam-open" onclick="fwOpenCam()">OPEN</button><button class="fw-cam-btn fw-cam-switch" onclick="fwSwitchCam()">SWITCH</button><button class="fw-cam-btn fw-cam-photo" onclick="fwTakePhoto()">PHOTO</button><button class="fw-cam-btn fw-cam-record" onclick="fwStartRec()">REC</button><button class="fw-cam-btn fw-cam-stop" onclick="fwStopRec()">STOP</button></div></div>`;
      break;
    case 'youtube':
      html = `<div class="fw-youtube-container"><iframe id="fwYoutubeIframe" src="https://www.youtube.com/embed/${fwYoutubeVideoId}?autoplay=1&rel=0&modestbranding=1" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>
        <div class="fw-youtube-input"><input type="text" id="fwYoutubeInput" placeholder="URL atau ID video..."><button onclick="fwLoadYt()">▶ Putar</button></div>`;
      break;
  }
  fwWidgetContent.innerHTML = html;
  if (type === 'stopwatch') {
    const main = document.getElementById('fwStopwatchMain');
    if (main) { const h = Math.floor(fwSwElapsed/3600000), m = Math.floor((fwSwElapsed%3600000)/60000), s = Math.floor((fwSwElapsed%60000)/1000); main.innerText = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }
  }
}

function fwLoadYt() {
  const v = document.getElementById('fwYoutubeInput').value.trim();
  let id = '';
  const m1 = v.match(/[?&]v=([^&]+)/); if (m1) id = m1[1];
  const m2 = v.match(/youtu\.be\/([^?&]+)/); if (m2) id = m2[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(v)) id = v;
  if (id) { fwYoutubeVideoId = id; const ifr = document.getElementById('fwYoutubeIframe'); if (ifr) ifr.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`; }
}
function fwUpdateSw() {
  if (!fwSwIsRunning) return;
  fwSwElapsed = Date.now() - fwSwStart;
  const main = document.getElementById('fwStopwatchMain'), msEl = document.getElementById('fwStopwatchMs');
  if (main) { const h = Math.floor(fwSwElapsed/3600000), m = Math.floor((fwSwElapsed%3600000)/60000), s = Math.floor((fwSwElapsed%60000)/1000); main.innerText = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }
  if (msEl) msEl.innerText = '.' + String(fwSwElapsed%1000).padStart(3,'0');
}
function fwStartSw() { if (fwSwIsRunning) return; fwSwStart = Date.now() - fwSwElapsed; fwSwIsRunning = true; fwSwLastLap = fwSwElapsed; if (!fwSwInterval) fwSwInterval = setInterval(fwUpdateSw, 10); }
function fwStopSw() { fwSwIsRunning = false; if (fwSwInterval) { clearInterval(fwSwInterval); fwSwInterval = null; } }
function fwResetSw() { fwStopSw(); fwSwElapsed=0; fwSwStart=0; fwSwLapCount=0; fwSwLastLap=0; const m=document.getElementById('fwStopwatchMain'), ms=document.getElementById('fwStopwatchMs'), l=document.getElementById('fwLapList'); if (m) m.innerText='00:00:00'; if (ms) ms.innerText='.000'; if (l) l.innerHTML=''; }
function fwLapSw() {
  if (fwSwElapsed <= 0) return;
  fwSwLapCount++;
  const lap = fwSwElapsed - fwSwLastLap; fwSwLastLap = fwSwElapsed;
  const str = `${String(Math.floor(lap/3600000)).padStart(2,'0')}:${String(Math.floor((lap%3600000)/60000)).padStart(2,'0')}:${String(Math.floor((lap%60000)/1000)).padStart(2,'0')}.${String(lap%1000).padStart(3,'0')}`;
  const div = document.createElement('div'); div.className = 'fw-lap-item'; div.innerHTML = `<span>LAP ${fwSwLapCount}</span><span>${str}</span>`;
  const l = document.getElementById('fwLapList'); if (l) l.prepend(div);
}
function fwAddCalc(v) {
  const inp = document.getElementById('fwCalcInput'); if (!inp) return;
  if (v === 'C') { fwCalcValue = ''; inp.value = ''; return; }
  fwCalcValue += v; inp.value = fwCalcValue;
}
function fwCalcResult() {
  const inp = document.getElementById('fwCalcInput'); if (!inp) return;
  try {
    let e = fwCalcValue.replace(/÷/g,'/').replace(/×/g,'*').replace(/([0-9.]+)\%/g, '($1/100)');
    if (!/^[0-9+\-*/.()]*$/.test(e)) { inp.value='ERROR'; fwCalcValue=''; return; }
    const r = new Function(`return ${e}`)();
    inp.value = isFinite(r) ? r : 'ERROR'; fwCalcValue = isFinite(r) ? String(r) : '';
  } catch { inp.value='ERROR'; fwCalcValue=''; }
}
async function fwOpenCam() {
  try {
    if (_fwCameraStream) { _fwCameraStream.getTracks().forEach(t => t.stop()); _fwCameraStream = null; }
    try { _fwCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: _fwFacingMode }, audio: true }); }
    catch { _fwCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: _fwFacingMode }, audio: false }); }
    const v = document.getElementById('fwCameraPreview'); if (v) v.srcObject = _fwCameraStream;
  } catch (err) { alert('Camera tidak bisa dibuka: ' + (err.message || 'Izin ditolak')); }
}
async function fwSwitchCam() { _fwFacingMode = _fwFacingMode === 'environment' ? 'user' : 'environment'; await fwOpenCam(); }
function fwTakePhoto() {
  const v = document.getElementById('fwCameraPreview'), c = document.getElementById('fwPhotoCanvas');
  if (!v || !c) return;
  c.width = v.videoWidth || 640; c.height = v.videoHeight || 480;
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Photo_' + Date.now() + '.png'; a.click(); }, 'image/png');
}
function fwStartRec() {
  if (!_fwCameraStream) { alert('Buka camera dulu'); return; }
  _fwRecordChunks = []; _fwMediaRecorder = new MediaRecorder(_fwCameraStream);
  _fwMediaRecorder.ondataavailable = e => { if (e.data.size > 0) _fwRecordChunks.push(e.data); };
  _fwMediaRecorder.onstop = () => { const b = new Blob(_fwRecordChunks, { type: 'video/webm' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Record_' + Date.now() + '.webm'; a.click(); };
  _fwMediaRecorder.start();
  const t = document.getElementById('fwRecordTimer'); if (t) { t.style.display = 'block'; _fwRecordDuration = 0; }
  if (_fwRecordInterval) clearInterval(_fwRecordInterval);
  _fwRecordInterval = setInterval(() => { _fwRecordDuration++; const tt = document.getElementById('fwRecordTimer'); if (tt) tt.innerText = `● REC ${String(Math.floor(_fwRecordDuration/60)).padStart(2,'0')}:${String(_fwRecordDuration%60).padStart(2,'0')}`; }, 1000);
}
function fwStopRec() { if (_fwMediaRecorder && _fwMediaRecorder.state !== 'inactive') _fwMediaRecorder.stop(); if (_fwRecordInterval) { clearInterval(_fwRecordInterval); _fwRecordInterval = null; } const t = document.getElementById('fwRecordTimer'); if (t) t.style.display = 'none'; }

fwHandle.addEventListener('mousedown', e => {
  if (e.target.closest('.fw-controls')) return;
  fwIsDragging = true; const r = fw.getBoundingClientRect();
  fwStartLeft = r.left; fwStartTop = r.top; fwDragStartX = e.clientX; fwDragStartY = e.clientY;
  fw.classList.add('dragging');
  document.addEventListener('mousemove', fwDragMove); document.addEventListener('mouseup', fwDragEnd);
  e.preventDefault();
});
fwHandle.addEventListener('touchstart', e => {
  if (e.target.closest('.fw-controls')) return;
  const t = e.touches[0];
  fwIsDragging = true; const r = fw.getBoundingClientRect();
  fwStartLeft = r.left; fwStartTop = r.top; fwDragStartX = t.clientX; fwDragStartY = t.clientY;
  fw.classList.add('dragging');
  document.addEventListener('touchmove', fwDragMoveT, { passive: false });
  document.addEventListener('touchend', fwDragEndT);
  document.addEventListener('touchcancel', fwDragEndT);
}, { passive: true });
function fwDragMove(e) { if (!fwIsDragging) return; fw.style.left = Math.max(10, Math.min(window.innerWidth - fw.offsetWidth - 10, fwStartLeft + e.clientX - fwDragStartX)) + 'px'; fw.style.top = Math.max(10, Math.min(window.innerHeight - fw.offsetHeight - 10, fwStartTop + e.clientY - fwDragStartY)) + 'px'; fw.style.transform = 'none'; }
function fwDragMoveT(e) { if (!fwIsDragging) return; const t = e.touches[0]; fw.style.left = Math.max(10, Math.min(window.innerWidth - fw.offsetWidth - 10, fwStartLeft + t.clientX - fwDragStartX)) + 'px'; fw.style.top = Math.max(10, Math.min(window.innerHeight - fw.offsetHeight - 10, fwStartTop + t.clientY - fwDragStartY)) + 'px'; fw.style.transform = 'none'; e.preventDefault(); }
function fwDragEnd() { fwIsDragging=false; fw.classList.remove('dragging'); document.removeEventListener('mousemove', fwDragMove); document.removeEventListener('mouseup', fwDragEnd); }
function fwDragEndT() { fwIsDragging=false; fw.classList.remove('dragging'); document.removeEventListener('touchmove', fwDragMoveT); document.removeEventListener('touchend', fwDragEndT); document.removeEventListener('touchcancel', fwDragEndT); }

fwResizeEl.addEventListener('mousedown', e => {
  fwIsResizing = true; const r = fw.getBoundingClientRect();
  fwStartWidth = r.width; fwStartHeight = r.height; fwResizeStartX = e.clientX; fwResizeStartY = e.clientY;
  fw.classList.add('dragging');
  document.addEventListener('mousemove', fwResizeMove); document.addEventListener('mouseup', fwResizeEnd);
  e.preventDefault(); e.stopPropagation();
});
fwResizeEl.addEventListener('touchstart', e => {
  const t = e.touches[0];
  fwIsResizing = true; const r = fw.getBoundingClientRect();
  fwStartWidth = r.width; fwStartHeight = r.height; fwResizeStartX = t.clientX; fwResizeStartY = t.clientY;
  fw.classList.add('dragging');
  document.addEventListener('touchmove', fwResizeMoveT, { passive: false });
  document.addEventListener('touchend', fwResizeEndT);
  document.addEventListener('touchcancel', fwResizeEndT);
  e.stopPropagation();
}, { passive: true });
function fwResizeMove(e) { if (!fwIsResizing) return; fw.style.width = Math.max(300, Math.min(window.innerWidth*0.94, fwStartWidth + e.clientX - fwResizeStartX)) + 'px'; fw.style.height = Math.max(200, Math.min(window.innerHeight*0.85, fwStartHeight + e.clientY - fwResizeStartY)) + 'px'; }
function fwResizeMoveT(e) { if (!fwIsResizing) return; const t = e.touches[0]; fw.style.width = Math.max(300, Math.min(window.innerWidth*0.94, fwStartWidth + t.clientX - fwResizeStartX)) + 'px'; fw.style.height = Math.max(200, Math.min(window.innerHeight*0.85, fwStartHeight + t.clientY - fwResizeStartY)) + 'px'; e.preventDefault(); }
function fwResizeEnd() { fwIsResizing=false; fw.classList.remove('dragging'); document.removeEventListener('mousemove', fwResizeMove); document.removeEventListener('mouseup', fwResizeEnd); }
function fwResizeEndT() { fwIsResizing=false; fw.classList.remove('dragging'); document.removeEventListener('touchmove', fwResizeMoveT); document.removeEventListener('touchend', fwResizeEndT); document.removeEventListener('touchcancel', fwResizeEndT); }

function toggleFloatingWidget() {
  const wasHidden = fw.style.display === 'none';
  if (wasHidden) { fw.style.display = 'flex'; fwVisible = true; document.getElementById('fwToggleBtn').classList.remove('active'); }
  else { fw.style.display = 'none'; fwVisible = false; document.getElementById('fwToggleBtn').classList.add('active'); }
}
function closeFloatingWidget() { fw.style.display = 'none'; fwVisible = false; document.getElementById('fwToggleBtn').classList.add('active'); }

// ============================================================
// INITIALIZATION
// ============================================================
(function init() {
  if (currentType) {
    document.getElementById('typeName').value = currentType;
    document.getElementById('chartTitle').innerText = currentType.toUpperCase();
  }
  renderTable();
  renderNativeChart();
  renderLayout();
  historyStack = [snapshotLayout()];
  historyIndex = 0;
  updateUndoRedoButtons();
  updateSelectionVisuals();

  const snapBtn = document.getElementById('btnSnapToggle');
  const snapLbl = document.getElementById('snapLabel');
  if (snapBtn) snapBtn.classList.toggle('snap-active', snapEnabled);
  if (snapLbl) snapLbl.textContent = 'Snap: ' + (snapEnabled ? 'ON' : 'OFF');
})();