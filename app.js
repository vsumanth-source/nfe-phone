/* NFE Billing (phone) - screens, storage on the phone, sharing, import and backup. */
(function () {
  'use strict';
  var N = window.NFE;
  var GST = N.GST_PERCENT, MAXI = N.MAX_ITEMS;
  // The password is created on the phone the first time the app opens. It is stored only on this phone.
  function randHex(n) {
    var a = new Uint8Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (x) { return N.pad(x.toString(16), 2); }).join('');
  }
  function derive(pw, salt) { var h = N.sha256(salt + ':' + pw); for (var i = 0; i < 5000; i++) h = N.sha256(h + salt); return h; }

  // ---------------- tiny helpers ----------------
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ICONS = {
    'file-plus': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9 14h6"/>',
    'file-text': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    'file-check': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 15 2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>'
  };
  var icon = function (n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; };
  var inr = function (x) { return N.inr(x, Number.isInteger(x) ? 0 : 2); };

  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function openSheet(html) {
    $('#sheet-root').innerHTML = '<div class="overlay" data-act="overlay"><div class="sheet" role="dialog">' + html + '</div></div>';
    var f = $('#sheet-root input:not([type=hidden])'); if (f) setTimeout(function () { f.focus(); if (f.select) f.select(); }, 60);
  }
  function closeSheet() { $('#sheet-root').innerHTML = ''; }
  function confirmSheet(title, text, ok, danger) {
    return new Promise(function (resolve) {
      openSheet('<h3>' + esc(title) + '</h3><p class="note">' + text + '</p><div class="btns"><button class="btn" data-act="no">Cancel</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" data-act="yes">' + esc(ok) + '</button></div>');
      var root = $('#sheet-root');
      function done(v) { root.removeEventListener('click', h, true); closeSheet(); resolve(v); }
      function h(e) {
        var b = e.target.closest('[data-act]'); if (!b) return;
        var a = b.dataset.act;
        if (a === 'yes') { e.stopPropagation(); done(true); } else if (a === 'no' || a === 'overlay' && e.target === b) { e.stopPropagation(); done(false); }
      }
      root.addEventListener('click', h, true);
    });
  }

  // ---------------- storage on the phone (IndexedDB, with a memory fallback) ----------------
  var db = null, mem = { kv: {}, bills: {} };
  function openDB() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no indexedDB'));
      var r = indexedDB.open('nfe-phone', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); r.result.createObjectStore('bills', { keyPath: 'name' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function req(store, mode, fn) {
    return new Promise(function (res, rej) {
      var t = db.transaction(store, mode), r = fn(t.objectStore(store));
      t.oncomplete = function () { res(r && r.result); }; t.onerror = function () { rej(t.error); }; t.onabort = function () { rej(t.error); };
    });
  }
  var kvGet = function (k) { return db ? req('kv', 'readonly', function (s) { return s.get(k); }) : Promise.resolve(mem.kv[k]); };
  var kvSet = function (k, v) { return db ? req('kv', 'readwrite', function (s) { return s.put(v, k); }) : Promise.resolve(void (mem.kv[k] = v)); };
  var billsAll = function () { return db ? req('bills', 'readonly', function (s) { return s.getAll(); }) : Promise.resolve(Object.keys(mem.bills).map(function (k) { return mem.bills[k]; })); };
  var billPut = function (b) { return db ? req('bills', 'readwrite', function (s) { return s.put(b); }) : Promise.resolve(void (mem.bills[b.name] = b)); };
  var billDel = function (n) { return db ? req('bills', 'readwrite', function (s) { return s.delete(n); }) : Promise.resolve(void delete mem.bills[n]); };

  // ---------------- state ----------------
  var S = {
    user: '', tab: 'new', sub: null, bills: [], customers: {}, defaultCustomer: '', items: [], importedAt: '',
    settings: { prefix: 'NFE-', theme: 'auto', stay: false, auth: null, lastBackup: '' },
    D: null, H: null, T: null, persisted: null, memoryMode: false, installEvt: null
  };
  function newDraft() { return { mode: 'b', customerId: '', dateISO: N.toISO(new Date()), dc: '', lines: [], editing: null }; }
  function monthRange() { var n = new Date(); return [N.toISO(new Date(n.getFullYear(), n.getMonth(), 1)), N.toISO(new Date(n.getFullYear(), n.getMonth() + 1, 0))]; }
  function freshH() { var m = monthRange(); return { q: '', cust: '', from: m[0], to: m[1] }; }
  function freshT() { return { cust: '', from: N.toISO(N.fyRange(N.financialYear(new Date()))[0]), to: N.toISO(new Date()) }; }

  var draftTimer;
  function saveDraft() { clearTimeout(draftTimer); draftTimer = setTimeout(function () { kvSet('draft', S.D).catch(function () {}); }, 250); }
  function saveSettings() { return kvSet('settings', S.settings); }
  function applyTheme() {
    var t = S.settings.theme, dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#262624' : '#FAF9F5';
  }

  // ---------------- data helpers ----------------
  var custList = function (all) {
    return Object.keys(S.customers).filter(function (id) { return all || !S.customers[id].HIDDEN; })
      .sort(function (a, b) { return S.customers[a].NAME.toLowerCase() < S.customers[b].NAME.toLowerCase() ? -1 : 1; });
  };
  var custName = function (id) { return S.customers[id] ? S.customers[id].NAME : id; };
  function billCustName(b) { return (b.cust && b.cust.NAME) || custName(b.customer); }
  function currentCustomerId() { return S.D.mode === 'b' ? S.defaultCustomer : S.D.customerId; }
  function currentBase() {
    var D = S.D;
    if (D.editing) return { name: D.editing.name, invoice: D.editing.invoice };
    var d = N.fromISO(D.dateISO) || new Date(), fy = N.financialYear(d), n = N.nextBillNumber(S.bills, fy);
    return { name: N.billName(n, fy), invoice: N.invoiceNo(S.settings.prefix, n, fy) };
  }
  var bFY = function (b) { return String(b.name).split('--')[1]; };
  function billDate(b) { return N.parseDMY(b.date) || new Date(0); }
  function sortedBills() { return S.bills.slice().sort(function (a, b) { return (billDate(b) - billDate(a)) || (parseInt(b.name, 10) - parseInt(a.name, 10)); }); }

  // ---------------- PDF: share / open ----------------
  function billToInv(b) { return { invoice: b.invoice, date: b.date, dc: b.dc, customer: b.cust || S.customers[b.customer] || {}, items: b.items }; }
  function pdfBlob(b) { return N.buildInvoicePdf(window.jspdf.jsPDF, billToInv(b)).output('blob'); }
  var pdfName = function (b) { return b.invoice.replace(/[\\\/:*?"<>|]/g, '-') + '.pdf'; };
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
  }
  function shareBlob(blob, name, type, title) {
    var file = new File([blob], name, { type: type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: title }).catch(function (e) { if (e && e.name !== 'AbortError') download(blob, name); });
    }
    download(blob, name); return Promise.resolve();
  }
  var sharePdf = function (b) { return shareBlob(pdfBlob(b), pdfName(b), 'application/pdf', b.invoice); };
  function openPdf(b) { var url = URL.createObjectURL(pdfBlob(b)); if (!window.open(url, '_blank')) location.href = url; }

  // ---------------- screens ----------------
  function topbar(title, sub, opts) {
    opts = opts || {};
    return '<div class="topbar">' + (opts.back ? '<button class="back" data-act="back" aria-label="Back">' + icon('left') + '</button>' : '') +
      '<div style="flex:1;min-width:0"><h1>' + esc(title) + '</h1>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>' + (opts.right || '') + '</div>';
  }
  function navHTML() {
    var tabs = [['new', 'file-plus', 'New'], ['hist', 'clock', 'History'], ['stmt', 'file-text', 'Statements'], ['more', 'more', 'More']];
    return '<nav class="nav">' + tabs.map(function (t) {
      return '<button data-act="tab" data-v="' + t[0] + '" class="' + (S.tab === t[0] && !S.sub ? 'on' : '') + '">' + icon(t[1]) + t[2] + '</button>';
    }).join('') + '</nav>';
  }

  function loginHTML() {
    var a = S.settings.auth, head = '<div class="login"><img src="icon-192.png" alt=""><h1>NFE Billing</h1>';
    if (!a) {
      return head + '<p class="note">Create a password for this phone. It is saved only on this phone.</p>' +
        '<div class="field" style="text-align:left"><label>Your name</label><input id="lu" type="text" autocomplete="username"></div>' +
        '<div class="field" style="text-align:left"><label>Password (4 or more characters)</label><input id="lp" type="password" autocomplete="new-password"></div>' +
        '<div class="field" style="text-align:left"><label>Repeat password</label><input id="lp2" type="password" autocomplete="new-password"></div>' +
        '<div class="check"><input id="ls" type="checkbox"><label for="ls">Stay signed in on this phone</label></div><div class="error" id="lerr"></div>' +
        '<button class="btn primary block" data-act="login">Create password</button></div>';
    }
    return head + '<p class="note">Welcome back, <b>' + esc(a.user) + '</b></p>' +
      '<div class="field" style="text-align:left"><label>Password</label><input id="lp" type="password" autocomplete="current-password"></div>' +
      '<div class="check"><input id="ls" type="checkbox"' + (S.settings.stay ? ' checked' : '') + '><label for="ls">Stay signed in on this phone</label></div><div class="error" id="lerr"></div>' +
      '<button class="btn primary block" data-act="login">Sign in</button><button class="btn ghost block" style="margin-top:6px" data-act="forgot">Forgot password?</button></div>';
  }

  function resultsHTML(q) {
    q = (q || '').trim().toLowerCase();
    if (!S.items.length) return '<div class="empty">No items yet. Import your items in More.</div>';
    if (!q) return '<div class="empty">Type to search your ' + S.items.length + ' items.</div>';
    var hits = S.items.filter(function (it) { return it.name.toLowerCase().indexOf(q) >= 0 || String(it.ID) === q; }).slice(0, 40);
    if (!hits.length) return '<div class="empty">No matches found.</div>';
    return hits.map(function (it) {
      return '<button class="list-row" data-act="pick" data-id="' + it.ID + '"><div class="grow"><div class="t">' + esc(it.name) + '</div><div class="s">#' + it.ID +
        (it.PO ? ' \u00B7 PO ' + esc(it.PO) : '') + '</div></div><div class="r">' + inr(it.cost) + '</div></button>';
    }).join('');
  }
  function custOptions(selected, includeHidden) {
    var ids = custList(includeHidden);
    if (selected && ids.indexOf(selected) < 0 && S.customers[selected]) ids.push(selected);
    return '<option value="">Select customer</option>' + ids.map(function (id) {
      return '<option value="' + esc(id) + '"' + (id === selected ? ' selected' : '') + '>' + esc(custName(id)) + (S.customers[id].HIDDEN ? ' (hidden)' : '') + '</option>';
    }).join('');
  }

  function newHTML() {
    var D = S.D, t = N.calcTotals(D.lines, GST), base = currentBase(), def = S.customers[S.defaultCustomer];
    if (!Object.keys(S.customers).length) {
      return topbar('New invoice') + '<div class="content"><div class="card"><h2>Set up first</h2><p class="note">Bring your customers and items from the PC app. It takes a minute.</p>' +
        '<button class="btn primary block" data-act="goimport">' + icon('upload') + 'Import customers &amp; items</button></div></div>' + navHTML();
    }
    var range = D.editing ? N.fyRange(bFY(D.editing)) : null;
    var defLabel = def ? (def.NAME.length > 18 ? def.NAME.slice(0, 17) + '\u2026' : def.NAME) : 'Default';
    var cid = currentCustomerId();
    var detail = '<div class="card"><div class="field"><label>Customer type</label><div class="seg"><button data-act="mode" data-v="b" class="' + (D.mode === 'b' ? 'on' : '') + '">' + esc(defLabel) +
      '</button><button data-act="mode" data-v="o" class="' + (D.mode === 'o' ? 'on' : '') + '">Others</button></div></div>' +
      '<div class="field"><label>Customer</label><select data-ch="cust" ' + (D.mode === 'b' ? 'disabled' : '') + '>' + custOptions(cid, !!D.editing) + '</select></div>' +
      '<div class="row"><div class="field"><label>Invoice date</label><input type="date" data-ch="date" value="' + esc(D.dateISO) + '"' +
      (range ? ' min="' + N.toISO(range[0]) + '" max="' + N.toISO(range[1]) + '"' : '') + '></div>' +
      '<div class="field"><label>DC reference</label><input type="text" data-in="dc" value="' + esc(D.dc) + '" placeholder="Optional"></div></div></div>';

    var add = '<div class="card"><h2>Add items <span class="chip muted">' + D.lines.length + ' / ' + MAXI + '</span></h2>';
    if (D.mode === 'b') {
      add += '<input type="search" id="q" data-in="q" placeholder="Search items by name\u2026" value="' + esc(D.q || '') + '"><div id="results" class="results">' + resultsHTML(D.q) + '</div>' +
        '<button class="btn block sm" style="margin-top:10px" data-act="custom">' + icon('plus', 'sm') + 'Add a one-off item</button>';
    } else {
      add += '<button class="btn primary block" data-act="custom">' + icon('plus', 'sm') + 'Add item</button>';
    }
    add += '</div>';

    var lines = '<div class="card"><h2>Items</h2>' + (D.lines.length ? D.lines.map(function (l, i) {
      return '<div class="line"><div class="no">' + (i + 1) + '</div><div class="main"><div class="name">' + esc(l.name) + '</div><div class="sub2"><span class="meta">' + l.qty + ' \u00D7 ' + inr(l.cost) +
        (l.po ? ' \u00B7 PO ' + esc(l.po) : '') + '</span><span class="amt">' + inr(l.qty * l.cost) + '</span>' +
        '<button class="icon-btn" data-act="editline" data-i="' + i + '" aria-label="Edit">' + icon('edit') + '</button>' +
        '<button class="icon-btn" data-act="rmline" data-i="' + i + '" aria-label="Remove">' + icon('trash') + '</button></div></div></div>';
    }).join('') : '<div class="empty">No items yet.</div>') +
      (D.lines.length ? '<div class="totals"><div class="tr"><span>Sub-total</span><span>' + inr(t.subtotal) + '</span></div><div class="tr"><span>CGST @ ' + GST + '%</span><span>' + inr(t.gst) +
        '</span></div><div class="tr"><span>SGST @ ' + GST + '%</span><span>' + inr(t.gst) + '</span></div><div class="grand"><span>Grand total</span><span>' + inr(t.grand) + '</span></div></div>' +
        '<button class="btn ghost sm" data-act="clearlines" style="margin-top:6px">Clear all</button>' : '') + '</div>';

    var banner = D.editing ? '<div class="banner">' + icon('edit') + '<span>Editing ' + esc(D.editing.invoice) + ' \u2013 saving replaces it</span><button class="btn sm" data-act="canceledit">Cancel</button></div>' : '';
    var bar = '<div class="actionbar"><div class="tot"><div class="k">Grand total</div><div class="v">' + inr(t.grand) + '</div></div>' +
      '<button class="btn" data-act="preview" ' + (D.lines.length ? '' : 'disabled') + '>' + icon('eye', 'sm') + 'Preview</button>' +
      '<button class="btn primary" data-act="generate" ' + (D.lines.length ? '' : 'disabled') + '>' + icon('file-check', 'sm') + (D.editing ? 'Save' : 'Generate PDF') + '</button></div>';
    return topbar(D.editing ? 'Edit invoice' : 'New invoice', null, { right: '<span class="chip">' + esc(base.invoice) + '</span>' }) +
      '<div class="content">' + banner + detail + add + lines + '</div>' + bar + navHTML();
  }

  function filteredBills() {
    var H = S.H, q = H.q.trim().toLowerCase(), from = N.fromISO(H.from), to = N.fromISO(H.to);
    return sortedBills().filter(function (b) {
      var d = billDate(b);
      if (from && d < from) return false; if (to && d > to) return false;
      if (H.cust && b.customer !== H.cust) return false;
      if (q && (b.invoice + ' ' + b.customer + ' ' + billCustName(b) + ' ' + b.date).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function billRows(list) {
    if (!list.length) return '<div class="empty">No bills found.</div>';
    return list.map(function (b) {
      return '<button class="list-row" data-act="bill" data-n="' + esc(b.name) + '"><div class="grow"><div class="t">' + esc(b.invoice) + '</div><div class="s">' + esc(billCustName(b)) + ' \u00B7 ' + esc(b.date) +
        '</div></div><div class="r">' + inr(b.amount) + '</div></button>';
    }).join('');
  }
  function histHTML() {
    var H = S.H, list = filteredBills(), total = list.reduce(function (s, b) { return s + b.amount; }, 0), now = new Date(), month = 0;
    S.bills.forEach(function (b) { var d = billDate(b); if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) month += b.amount; });
    var last = S.settings.lastBackup ? new Date(S.settings.lastBackup) : null, stale = S.bills.length && (!last || (Date.now() - last) > 7 * 864e5);
    return topbar('History', 'Bills made on this phone') + '<div class="content">' +
      (stale ? '<div class="banner">' + icon('db') + '<span>Back up your bills. They only exist on this phone.</span><button class="btn sm" data-act="goBackup">Back up</button></div>' : '') +
      '<div class="stats"><div class="stat"><div class="k">Bills shown</div><div class="v" id="h-count">' + list.length + '</div></div><div class="stat"><div class="k">Total shown</div><div class="v" id="h-total">' + inr(total) +
      '</div></div><div class="stat"><div class="k">This month</div><div class="v">' + inr(month) + '</div></div></div>' +
      '<div class="card"><input type="search" data-in="hq" placeholder="Search bills\u2026" value="' + esc(H.q) + '"><details class="filters"' + (H.open ? ' open' : '') + '><summary>' + icon('search', 'sm') + ' Customer and dates</summary><div class="field"><label>Customer</label><select data-ch="hcust"><option value="">All customers</option>' +
      custList(true).map(function (id) { return '<option value="' + esc(id) + '"' + (H.cust === id ? ' selected' : '') + '>' + esc(custName(id)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><div class="field"><label>From</label><input type="date" data-ch="hfrom" value="' + esc(H.from) + '"></div><div class="field"><label>To</label><input type="date" data-ch="hto" value="' + esc(H.to) + '"></div></div>' +
      '<button class="btn ghost sm" data-act="hreset">Reset to this month</button></details></div><div class="card" id="h-list" style="padding:4px 12px">' + billRows(list) + '</div></div>' + navHTML();
  }

  function stmtRows() {
    var T = S.T, from = N.fromISO(T.from), to = N.fromISO(T.to), total = 0, rows = [];
    if (!T.cust) return { html: '<div class="empty">Select a customer.</div>', total: 0, count: 0 };
    sortedBills().reverse().forEach(function (b) {
      var d = billDate(b); if (b.customer !== T.cust || (from && d < from) || (to && d > to)) return;
      total += b.amount; rows.push(b);
    });
    return { html: rows.length ? rows.map(function (b) { return '<div class="line"><div class="main"><div class="name">' + esc(b.invoice) + '</div><div class="meta">' + esc(b.date) + '</div></div><div class="amt">' + inr(b.amount) + '</div></div>'; }).join('') : '<div class="empty">No invoices in this range.</div>', total: total, count: rows.length };
  }
  function stmtHTML() {
    var T = S.T, r = stmtRows();
    return topbar('Statements', 'All bills for one customer') + '<div class="content"><div class="card"><div class="field"><label>Customer</label><select data-ch="scust"><option value="">Select customer</option>' +
      custList(true).map(function (id) { return '<option value="' + esc(id) + '"' + (T.cust === id ? ' selected' : '') + '>' + esc(custName(id)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><div class="field"><label>From</label><input type="date" data-ch="sfrom" value="' + esc(T.from) + '"></div><div class="field"><label>To</label><input type="date" data-ch="sto" value="' + esc(T.to) + '"></div></div></div>' +
      '<div class="card"><h2>Invoices <span class="chip muted">' + r.count + '</span></h2>' + r.html + (T.cust ? '<div class="totals"><div class="grand"><span>Total</span><span>' + inr(r.total) + '</span></div></div>' : '') + '</div></div>' + navHTML();
  }

  function moreRow(act, ic, title, sub) { return '<button class="list-row" data-act="' + act + '">' + icon(ic) + '<div class="grow"><div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>' + icon('right', 'sm') + '</button>'; }
  function moreHTML() {
    return topbar('More', 'Signed in as ' + S.user) + '<div class="content"><div class="card" style="padding:4px 12px">' +
      moreRow('sub:customers', 'users', 'Customers', Object.keys(S.customers).length + ' customers') + moreRow('sub:items', 'package', 'Items', S.items.length + ' items') +
      moreRow('sub:import', 'upload', 'Import customers &amp; items', S.importedAt ? 'Last imported ' + esc(S.importedAt) : 'From the PC app') +
      moreRow('sub:backup', 'db', 'Backup &amp; restore', S.bills.length + ' bills on this phone') + moreRow('sub:settings', 'settings', 'Settings') + moreRow('sub:help', 'help', 'Help') + '</div>' +
      (S.installEvt ? '<button class="btn block" data-act="install">' + icon('phone') + 'Install on home screen</button>' : '') +
      '<button class="btn block" style="margin-top:10px" data-act="signout">' + icon('logout') + 'Sign out</button></div>' + navHTML();
  }
  function listHTML(kind) {
    var q = (S.q || '').toLowerCase(), rows;
    if (kind === 'customers') {
      rows = custList(true).filter(function (id) { var c = S.customers[id]; return !q || (id + ' ' + c.NAME + ' ' + c.ADD1 + ' ' + c.ADD2 + ' ' + c.ADD3 + ' ' + c.GSTIN).toLowerCase().indexOf(q) >= 0; }).map(function (id) {
        var c = S.customers[id]; return '<div class="list-row" style="cursor:default"><div class="grow"><div class="t">' + esc(c.NAME) + (id === S.defaultCustomer ? ' <span class="tag ok">Default</span>' : '') + (c.HIDDEN ? ' <span class="tag">Hidden</span>' : '') +
          '</div><div class="s">' + esc([c.ADD1, c.ADD2, c.ADD3].filter(Boolean).join(', ')) + (c.GSTIN ? '<br>GSTIN ' + esc(c.GSTIN) : '') + '</div></div></div>'; });
    } else {
      rows = S.items.filter(function (it) { return !q || (it.ID + ' ' + it.name + ' ' + it.PO).toLowerCase().indexOf(q) >= 0; }).slice(0, 200).map(function (it) {
        return '<div class="list-row" style="cursor:default"><div class="grow"><div class="t">' + esc(it.name) + '</div><div class="s">#' + it.ID + (it.PO ? ' \u00B7 PO ' + esc(it.PO) : '') + '</div></div><div class="r">' + inr(it.cost) + '</div></div>'; });
    }
    return rows.length ? rows.join('') : '<div class="empty">Nothing found.</div>';
  }
  function subHTML() {
    var s = S.sub, back = { back: true };
    if (s === 'customers' || s === 'items') {
      return topbar(s === 'customers' ? 'Customers' : 'Items', 'Copied from the PC. Change them there, then import again.', back) + '<div class="content"><input type="search" data-in="lq" placeholder="Search\u2026" value="' + esc(S.q || '') +
        '"><div class="card" id="l-list" style="padding:4px 12px">' + listHTML(s) + '</div></div>' + navHTML();
    }
    if (s === 'import') {
      return topbar('Import', 'Customers and items from the PC', back) + '<div class="content"><div class="card"><h2>Pick the files</h2><p class="note">On the PC, copy <b>customers.json</b> and <b>items.json</b> to this phone ' +
        '(WhatsApp, email, USB, anything). They are in <b>Documents\\NFE Billing\\Invoice History\\System Files</b> (a hidden folder). The old <b>Customers.csv</b> and <b>items.csv</b> work too. You can pick both files at once.</p>' +
        '<input id="f-import" type="file" multiple accept=".json,.csv,application/json,text/csv" data-ch="importfiles" hidden><button class="btn primary block" data-act="pickimport">' + icon('upload') + 'Choose files</button></div>' +
        '<div class="card"><h2>On this phone now</h2><p class="note"><b>' + Object.keys(S.customers).length + '</b> customers, <b>' + S.items.length + '</b> items' + (S.importedAt ? '<br>Last imported ' + esc(S.importedAt) : '') +
        '</p><p class="note">Importing replaces these two lists. Your bills are never touched.</p></div></div>' + navHTML();
    }
    if (s === 'backup') {
      var last = S.settings.lastBackup ? new Date(S.settings.lastBackup).toLocaleString('en-IN') : 'never';
      return topbar('Backup &amp; restore'.replace('&amp;', '&'), 'Your bills only live on this phone', back) + '<div class="content"><div class="card"><h2>Bills on this phone <span class="chip">' + S.bills.length + '</span></h2><p class="note">Last backup: <b>' + esc(last) + '</b><br>' +
        'Protected from automatic clean-up: <b>' + (S.persisted === true ? 'yes' : S.persisted === false ? 'not guaranteed' : 'unknown') + '</b>' + (S.memoryMode ? '<br><b style="color:var(--danger)">Storage is unavailable here. Bills will be lost when you close the app.</b>' : '') + '</p>' +
        '<button class="btn primary block" data-act="backup">' + icon('share') + 'Back up now</button><p class="note">Saves one file. Send it to WhatsApp, email or Drive so you have a copy.</p>' +
        '<button class="btn block" data-act="exportcsv">' + icon('download') + 'Export bills as CSV</button></div><div class="card"><h2>Restore</h2><p class="note">Adds the bills from a backup file. Bills already on this phone are kept.</p>' +
        '<input id="f-restore" type="file" accept=".json,application/json" data-ch="restore" hidden><button class="btn block" data-act="pickrestore">' + icon('upload') + 'Choose a backup file</button></div></div>' + navHTML();
    }
    if (s === 'settings') {
      var th = S.settings.theme;
      return topbar('Settings', null, back) + '<div class="content"><div class="card"><div class="field"><label>Invoice number prefix</label><input type="text" data-in="prefix" value="' + esc(S.settings.prefix) + '" autocapitalize="characters">' +
        '<div class="note" id="prefix-eg">Next number looks like <b>' + esc(N.invoiceNo(S.settings.prefix, 1, N.financialYear(new Date()))) + '</b></div></div>' +
        '<p class="note">Keep this different from the PC app\'s <b>NFE-</b> so two bills never share a number. It only affects new bills.</p></div>' +
        '<div class="card"><div class="field"><label>Theme</label><div class="seg">' + ['auto', 'light', 'dark'].map(function (x) { return '<button data-act="theme" data-v="' + x + '" class="' + (th === x ? 'on' : '') + '">' + x[0].toUpperCase() + x.slice(1) + '</button>'; }).join('') + '</div></div></div>' +
        '<div class="card"><div class="check" style="margin:0 0 10px"><input id="stay" type="checkbox" data-ch="stay" ' + (S.settings.stay ? 'checked' : '') + '><label for="stay">Stay signed in on this phone</label></div><button class="btn block" data-act="changepw">Change password</button></div></div>' + navHTML();
    }
    return topbar('Help', null, back) + '<div class="content"><div class="card"><h2>How it works</h2><p class="note"><b>Customers and items</b> come from the PC app (More \u203A Import). <b>Bills</b> are made and kept on this phone only.</p>' +
      '<p class="note"><b>Share</b> sends the invoice PDF to WhatsApp, email, Drive or a printer. <b>Back up</b> from time to time: if the phone is lost or its browser data is cleared, the bills go with it.</p>' +
      '<p class="note"><b>Invoice numbers</b> on the phone use their own prefix (Settings), so they never clash with the PC app\'s numbers.</p></div></div>' + navHTML();
  }

  function render(reset) {
    var root = $('#app'), sc = $('.content'), top = sc ? sc.scrollTop : 0, html;
    if (!S.user) html = loginHTML();
    else if (S.sub) html = subHTML();
    else html = { new: newHTML, hist: histHTML, stmt: stmtHTML, more: moreHTML }[S.tab]();
    root.innerHTML = html;
    var c = $('.content'); if (c) c.scrollTop = reset ? 0 : top;
  }

  // ---------------- actions ----------------
  function line(name, po, qty, cost) { return { name: name, po: po || '', qty: qty, cost: cost }; }
  function roomLeft() { if (S.D.lines.length >= MAXI) { toast('One invoice fits ' + MAXI + ' items.'); return false; } return true; }
  function addLine(l) { S.D.lines.push(l); saveDraft(); closeSheet(); render(); }

  async function generate() {
    var D = S.D, cid = currentCustomerId();
    if (!D.lines.length) return toast('Add at least one item first.');
    if (!S.customers[cid]) return toast('Please select a customer.');
    var d = N.fromISO(D.dateISO); if (!d) return toast('Pick a valid invoice date.');
    if (D.editing) { var r = N.fyRange(bFY(D.editing)); if (d < r[0] || d > r[1]) return toast('Date must be in the same financial year as ' + D.editing.invoice + '.'); }
    var editing = D.editing, base = currentBase(), c = S.customers[cid], t = N.calcTotals(D.lines, GST);
    if (editing && !(await confirmSheet('Save changes', 'Save changes to <b>' + esc(editing.invoice) + '</b>? The existing invoice will be replaced.', 'Save'))) return;
    var old = editing ? S.bills.filter(function (b) { return b.name === editing.name; })[0] : null;
    var bill = { name: base.name, invoice: base.invoice, customer: cid, cust: { NAME: c.NAME, ADD1: c.ADD1, ADD2: c.ADD2, ADD3: c.ADD3, GSTIN: c.GSTIN }, date: N.fmtDMY(d), dc: D.dc.trim(),
      items: D.lines.map(function (l) { return line(l.name, l.po, l.qty, l.cost); }), subtotal: t.subtotal, gst: t.gst, amount: t.grand, created: (old && old.created) || new Date().toISOString(), modified: new Date().toISOString() };
    try { await billPut(bill); } catch (e) { return toast('Could not save the bill: ' + (e && e.message || e)); }
    S.bills = S.bills.filter(function (b) { return b.name !== bill.name; }); S.bills.push(bill);
    if (editing) { S.D = Object.assign(newDraft(), { mode: 'b' }); } else { S.D.lines = []; S.D.q = ''; }
    saveDraft(); render();
    openSheet('<h3>' + icon('file-check') + ' ' + (editing ? 'Updated' : 'Saved') + '</h3><p class="note"><b>' + esc(bill.invoice) + '</b><br>' + esc(billCustName(bill)) + ' \u00B7 ' + inr(bill.amount) + '</p>' +
      '<div class="stack"><button class="btn primary block" data-act="sharebill" data-n="' + esc(bill.name) + '">' + icon('share') + 'Share PDF</button><button class="btn block" data-act="openbill" data-n="' + esc(bill.name) + '">' + icon('external') + 'Open PDF</button>' +
      '<button class="btn ghost block" data-act="close">Done</button></div>');
  }
  function previewNow() {
    var D = S.D, cid = currentCustomerId(); if (!D.lines.length) return toast('Add at least one item first.'); if (!S.customers[cid]) return toast('Please select a customer.');
    var d = N.fromISO(D.dateISO) || new Date(), b = currentBase(), c = S.customers[cid];
    openPdf({ invoice: b.invoice, date: N.fmtDMY(d), dc: D.dc, cust: c, items: D.lines });
  }
  function startEdit(b) {
    S.D = { mode: b.customer === S.defaultCustomer ? 'b' : 'o', customerId: b.customer, dateISO: N.toISO(billDate(b)), dc: b.dc || '', q: '', editing: { name: b.name, invoice: b.invoice },
      lines: b.items.map(function (l) { return line(l.name, l.po, l.qty, l.cost); }) };
    saveDraft(); S.tab = 'new'; S.sub = null; closeSheet(); render();
  }
  function billByName(n) { return S.bills.filter(function (b) { return b.name === n; })[0]; }

  async function importTexts(files) {   // files: [{name, text}]
    var cust = null, items = null;
    files.forEach(function (f) { var r = N.detectImport(f.name, f.text); if (!r) return; if (r.kind === 'customers') cust = r.value; else items = r.value; });
    if (!cust && !items) { toast("Couldn't read those files. Use customers.json / items.json or the CSVs."); return false; }
    var msg = [cust ? '<b>' + Object.keys(cust.map).length + '</b> customers' : '', items ? '<b>' + items.length + '</b> items' : ''].filter(Boolean).join(' and ');
    if (!(await confirmSheet('Import', 'Found ' + msg + '. Replace the ' + (cust && items ? 'lists' : cust ? 'customer list' : 'item list') + ' on this phone? Your bills are not touched.', 'Import'))) return false;
    if (cust) { S.customers = cust.map; S.defaultCustomer = (cust.def && cust.map[cust.def] && !cust.map[cust.def].HIDDEN) ? cust.def : (custList(false)[0] || ''); await kvSet('customers', { map: S.customers, def: S.defaultCustomer }); }
    if (items) { S.items = items; await kvSet('items', S.items); }
    S.importedAt = new Date().toLocaleString('en-IN'); await kvSet('importedAt', S.importedAt);
    if (S.D && S.D.mode === 'o' && !S.customers[S.D.customerId]) S.D.customerId = '';
    toast('Imported ' + msg.replace(/<\/?b>/g, '')); render(); return true;
  }
  function readFiles(list) { return Promise.all(Array.prototype.map.call(list, function (f) { return f.text().then(function (t) { return { name: f.name, text: t }; }); })); }

  async function backupNow() {
    var data = { app: 'nfe-phone', version: 1, exported: new Date().toISOString(), settings: { prefix: S.settings.prefix }, bills: S.bills };
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    await shareBlob(blob, 'NFE-phone-backup-' + N.toISO(new Date()) + '.json', 'application/json', 'NFE Billing backup');
    S.settings.lastBackup = new Date().toISOString(); await saveSettings(); render();
  }
  async function restoreText(text) {
    var data; try { data = JSON.parse(text); } catch (e) { data = null; }
    if (!data || data.app !== 'nfe-phone' || !Array.isArray(data.bills)) return toast("That isn't an NFE Billing backup file.");
    var have = {}; S.bills.forEach(function (b) { have[b.name] = 1; });
    var add = data.bills.filter(function (b) { return b && b.name && !have[b.name] && Array.isArray(b.items); });
    if (!add.length) return toast('Nothing new to add. All those bills are already here.');
    if (!(await confirmSheet('Restore', 'Add <b>' + add.length + '</b> bills from this backup?', 'Restore'))) return;
    for (var i = 0; i < add.length; i++) { await billPut(add[i]); S.bills.push(add[i]); }
    toast('Restored ' + add.length + ' bills'); render();
  }
  function exportCSV() {
    var rows = [['Bill No', 'Invoice', 'Customer', 'Customer name', 'Amount', 'Date', 'Subtotal']];
    sortedBills().reverse().forEach(function (b) { rows.push([b.name, b.invoice, b.customer, billCustName(b), b.amount.toFixed(2), b.date, Number(b.subtotal).toFixed(2)]); });
    shareBlob(new Blob(['\uFEFF' + N.toCSV(rows)], { type: 'text/csv' }), 'NFE-phone-bills-' + N.toISO(new Date()) + '.csv', 'text/csv', 'NFE Billing bills');
  }

  var ACT = {
    tab: function (el) { S.tab = el.dataset.v; S.sub = null; S.q = ''; if (S.tab === 'hist') S.H = S.H || freshH(); render(true); },
    back: function () { S.sub = null; S.q = ''; render(true); },
    overlay: function (el, e) { if (e.target === el) closeSheet(); }, close: function () { closeSheet(); },
    login: async function () {
      var a = S.settings.auth, pw = $('#lp').value || '', err = $('#lerr');
      if (!a) {
        var name = ($('#lu').value || '').trim();
        if (!name) { err.textContent = 'Enter your name.'; return; }
        if (pw.length < 4) { err.textContent = 'Use at least 4 characters.'; return; }
        if (pw !== $('#lp2').value) { err.textContent = "The two passwords don't match."; return; }
        var salt = randHex(16); S.settings.auth = { user: name, salt: salt, hash: derive(pw, salt) };
        S.user = name;
      } else {
        if (derive(pw, a.salt) !== a.hash) { err.textContent = 'Wrong password'; $('#lp').value = ''; return; }
        S.user = a.user;
      }
      S.settings.stay = $('#ls').checked; await saveSettings(); render(true);
    },
    forgot: async function () {
      if (!(await confirmSheet('Forgot password?', 'This removes the password so you can create a new one. <b>Your bills are kept.</b> Anyone holding your unlocked phone can do this, so keep the phone itself locked.', 'Remove password', true))) return;
      S.settings.auth = null; S.settings.stay = false; await saveSettings(); render();
    },
    changepw: function () {
      openSheet('<h3>Change password</h3><div class="field"><label>Current password</label><input id="pw0" type="password"></div><div class="field"><label>New password (4 or more characters)</label><input id="pw1" type="password"></div>' +
        '<div class="field"><label>Repeat new password</label><input id="pw2" type="password"></div><div class="btns"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="savepw">Save</button></div>');
    },
    savepw: async function () {
      var a = S.settings.auth, p0 = $('#pw0').value, p1 = $('#pw1').value;
      if (derive(p0, a.salt) !== a.hash) return toast('Current password is wrong.');
      if (p1.length < 4) return toast('Use at least 4 characters.'); if (p1 !== $('#pw2').value) return toast("The new passwords don't match.");
      var salt = randHex(16); S.settings.auth = { user: a.user, salt: salt, hash: derive(p1, salt) }; await saveSettings(); closeSheet(); toast('Password changed');
    },
    signout: async function () { S.user = ''; S.settings.stay = false; await saveSettings(); render(); },
    mode: function (el) { S.D.mode = el.dataset.v; saveDraft(); render(); },
    custom: function () {
      if (!roomLeft()) return;
      openSheet('<h3>Add item</h3><p class="note">' + (S.D.mode === 'b' ? 'Only added to this invoice. Your item list is not changed.' : 'Type the item details.') + '</p><div class="field"><label>Item name</label><input id="cn" type="text"></div>' +
        '<div class="row"><div class="field"><label>Quantity</label><input id="cq" type="number" inputmode="numeric" min="1" value="1"></div><div class="field"><label>Unit price</label><input id="cp" type="number" inputmode="decimal" min="0" step="any"></div></div>' +
        '<div class="field"><label>PO number (optional)</label><input id="cpo" type="text"></div><div class="btns"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="addcustom">Add</button></div>');
    },
    addcustom: function () {
      var name = ($('#cn').value || '').trim(), q = parseInt($('#cq').value, 10), p = parseFloat($('#cp').value);
      if (!name || !(q > 0) || isNaN(p) || p < 0) return toast('Enter a name, a quantity above 0 and a price.');
      if (!roomLeft()) return; addLine(line(name, ($('#cpo').value || '').trim(), q, p));
    },
    pick: function (el) {
      var it = S.items.filter(function (x) { return String(x.ID) === el.dataset.id; })[0]; if (!it || !roomLeft()) return;
      openSheet('<h3>' + esc(it.name) + '</h3><p class="note">' + inr(it.cost) + (it.PO ? ' \u00B7 PO ' + esc(it.PO) : '') + '</p><div class="field"><label>Quantity</label><input id="pq" type="number" inputmode="numeric" min="1" value="1"></div>' +
        '<div class="btns"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="addpick" data-id="' + it.ID + '">Add</button></div>');
    },
    addpick: function (el) {
      var it = S.items.filter(function (x) { return String(x.ID) === el.dataset.id; })[0], q = parseInt($('#pq').value, 10);
      if (!it || !(q > 0)) return toast('Quantity must be a whole number above 0.'); if (!roomLeft()) return; S.D.q = ''; addLine(line(it.name, it.PO, q, it.cost));
    },
    editline: function (el) {
      var i = +el.dataset.i, l = S.D.lines[i];
      openSheet('<h3>Edit item</h3><div class="field"><label>Item name</label><input id="en" type="text" value="' + esc(l.name) + '"></div><div class="field"><label>Quantity</label><input id="eq" type="number" inputmode="numeric" min="1" value="' + l.qty + '"></div>' +
        '<div class="btns"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="saveline" data-i="' + i + '">Save</button></div>');
    },
    saveline: function (el) {
      var i = +el.dataset.i, name = ($('#en').value || '').trim(), q = parseInt($('#eq').value, 10);
      if (!name || !(q > 0)) return toast('Enter a name and a quantity above 0.'); S.D.lines[i].name = name; S.D.lines[i].qty = q; saveDraft(); closeSheet(); render();
    },
    rmline: function (el) { S.D.lines.splice(+el.dataset.i, 1); saveDraft(); render(); },
    clearlines: async function () { if (await confirmSheet('Clear all items?', 'Remove every item from this invoice?', 'Clear all', true)) { S.D.lines = []; saveDraft(); render(); } },
    canceledit: async function () { if (await confirmSheet('Cancel edit', 'Discard your changes to this invoice?', 'Discard', true)) { S.D = newDraft(); saveDraft(); render(); } },
    generate: generate, preview: previewNow,
    sharebill: function (el) { var b = billByName(el.dataset.n); if (b) sharePdf(b); }, openbill: function (el) { var b = billByName(el.dataset.n); if (b) openPdf(b); },
    bill: function (el) {
      var b = billByName(el.dataset.n); if (!b) return;
      openSheet('<h3>' + esc(b.invoice) + '</h3><p class="note">' + esc(billCustName(b)) + ' \u00B7 ' + esc(b.date) + '<br><b>' + inr(b.amount) + '</b> \u00B7 ' + b.items.length + ' item' + (b.items.length > 1 ? 's' : '') + '</p><div class="stack">' +
        '<button class="btn primary block" data-act="sharebill" data-n="' + esc(b.name) + '">' + icon('share') + 'Share PDF</button><button class="btn block" data-act="openbill" data-n="' + esc(b.name) + '">' + icon('external') + 'Open PDF</button>' +
        '<button class="btn block" data-act="editbill" data-n="' + esc(b.name) + '">' + icon('edit') + 'Edit</button><button class="btn danger block" data-act="delbill" data-n="' + esc(b.name) + '">' + icon('trash') + 'Delete</button></div>');
    },
    editbill: async function (el) {
      var b = billByName(el.dataset.n); if (!b) return;
      if ((S.D.lines.length || S.D.editing) && !(await confirmSheet('Replace current invoice?', 'The invoice you are working on will be discarded.', 'Continue'))) return;
      startEdit(b);
    },
    delbill: async function (el) {
      var b = billByName(el.dataset.n); if (!b) return;
      if (!(await confirmSheet('Delete ' + b.invoice + '?', 'This removes the bill from the phone. Back up first if you may need it.', 'Delete', true))) return;
      await billDel(b.name); S.bills = S.bills.filter(function (x) { return x.name !== b.name; });
      if (S.D.editing && S.D.editing.name === b.name) S.D = newDraft(); toast('Deleted ' + b.invoice); render();
    },
    hreset: function () { var d = $('details.filters'), open = d && d.open; S.H = freshH(); S.H.open = open; render(); },
    goimport: function () { S.tab = 'more'; S.sub = 'import'; render(true); }, goBackup: function () { S.tab = 'more'; S.sub = 'backup'; render(true); },
    pickimport: function () { $('#f-import').click(); }, pickrestore: function () { $('#f-restore').click(); },
    backup: backupNow, exportcsv: exportCSV,
    theme: async function (el) { S.settings.theme = el.dataset.v; await saveSettings(); applyTheme(); render(); },
    install: function () { if (S.installEvt) { S.installEvt.prompt(); S.installEvt = null; render(); } }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var a = el.dataset.act;
    if (a.indexOf('sub:') === 0) { S.sub = a.slice(4); S.q = ''; render(true); return; }
    if (a === 'overlay' && e.target !== el) return;
    if (ACT[a]) ACT[a](el, e);
  });
  var INP = {
    dc: function (el) { S.D.dc = el.value; saveDraft(); },
    q: function (el) { S.D.q = el.value; var r = $('#results'); if (r) r.innerHTML = resultsHTML(el.value); },
    hq: function (el) { S.H.q = el.value; refreshHist(); },
    lq: function (el) { S.q = el.value; $('#l-list').innerHTML = listHTML(S.sub); },
    prefix: function (el) { S.settings.prefix = el.value.trim() || 'NFE-'; saveSettings(); $('#prefix-eg').innerHTML = 'Next number looks like <b>' + esc(N.invoiceNo(S.settings.prefix, 1, N.financialYear(new Date()))) + '</b>'; }
  };
  function refreshHist() { var list = filteredBills(); $('#h-list').innerHTML = billRows(list); $('#h-count').textContent = list.length; $('#h-total').textContent = inr(list.reduce(function (s, b) { return s + b.amount; }, 0)); }
  document.addEventListener('input', function (e) { var n = e.target.dataset && e.target.dataset.in; if (n && INP[n]) INP[n](e.target); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var s = $('#sheet-root .sheet'); if (s) { var b = $('.btn.primary, .btn.danger', s); if (b && e.target.tagName === 'INPUT') { e.preventDefault(); b.click(); } return; }
    if (!S.user && (e.target.id === 'lu' || e.target.id === 'lp' || e.target.id === 'lp2')) { if (e.target.id === 'lu') $('#lp').focus(); else if (e.target.id === 'lp' && $('#lp2')) $('#lp2').focus(); else ACT.login(); }
  });
  var CHG = {
    cust: function (el) { S.D.customerId = el.value; saveDraft(); },
    date: function (el) { if (el.value) { S.D.dateISO = el.value; saveDraft(); render(); } },
    hcust: function (el) { S.H.cust = el.value; refreshHist(); }, hfrom: function (el) { S.H.from = el.value; refreshHist(); }, hto: function (el) { S.H.to = el.value; refreshHist(); },
    scust: function (el) { S.T.cust = el.value; render(); }, sfrom: function (el) { S.T.from = el.value; render(); }, sto: function (el) { S.T.to = el.value; render(); },
    stay: async function (el) { S.settings.stay = el.checked; await saveSettings(); },
    importfiles: async function (el) { var f = await readFiles(el.files); el.value = ''; importTexts(f); },
    restore: async function (el) { var f = await readFiles(el.files); el.value = ''; if (f[0]) restoreText(f[0].text); }
  };
  document.addEventListener('change', function (e) { var n = e.target.dataset && e.target.dataset.ch; if (n && CHG[n]) CHG[n](e.target); });

  // ---------------- start ----------------
async function boot() {
    try { db = await openDB(); } catch (e) { db = null; S.memoryMode = true; }
    try {
      var st = await kvGet('settings'); if (st) Object.assign(S.settings, st);
      if (S.settings.prefix === 'NFE-M-') { S.settings.prefix = 'NFE-'; await saveSettings(); }
      var c = await kvGet('customers'); if (c) { S.customers = c.map || {}; S.defaultCustomer = c.def || ''; }
      S.items = (await kvGet('items')) || []; S.importedAt = (await kvGet('importedAt')) || '';
      S.D = Object.assign(newDraft(), (await kvGet('draft')) || {}); S.bills = (await billsAll()) || [];
    } catch (e) { S.D = S.D || newDraft(); }
    if (!S.D) S.D = newDraft();
    S.H = freshH(); S.T = freshT(); applyTheme();
    if (S.settings.stay && S.settings.auth) S.user = S.settings.auth.user;
    if (navigator.storage && navigator.storage.persist) { try { S.persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { /* ignore */ } }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(function () {});
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvt = e; if (S.user && S.tab === 'more' && !S.sub) render(); });
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    render();
  }
  window.__nfe = { S: S, ACT: ACT, importTexts: importTexts, render: render, N: N, restoreText: restoreText, ready: false };
  boot().then(function () { window.__nfe.ready = true; });
})();
