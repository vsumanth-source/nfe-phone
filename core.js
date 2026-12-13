/* NFE Billing (phone) - core logic: money, GST, invoice numbers, number-to-words, CSV, SHA-256, PDF layout.
   Works in the browser (window.NFE) and in Node (module.exports) so it can be tested. */
(function (root) {
  'use strict';

  var GST_PERCENT = 9;                 // CGST and SGST, each
  var MAX_ITEMS = 12;                  // rows that fit on one invoice

  // ---------- small helpers ----------
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  function money(x) { return Number.isInteger(x) ? String(x) : x.toFixed(2); }
  function inr(x, decimals) {          // 12,34,567.50 style for the screen
    return '\u20B9' + Number(x).toLocaleString('en-IN', { minimumFractionDigits: decimals || 0, maximumFractionDigits: decimals || 0 });
  }
  function parseDMY(s) {               // 'dd-mm-yyyy' -> Date (or null)
    var m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(s || '').trim());
    if (!m) return null;
    var d = new Date(+m[3], +m[2] - 1, +m[1]);
    return d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d : null;
  }
  function fmtDMY(d) { return pad(d.getDate(), 2) + '-' + pad(d.getMonth() + 1, 2) + '-' + d.getFullYear(); }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); }
  function fromISO(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }

  // ---------- financial year (1 April - 31 March) ----------
  function financialYear(d) {
    var y = d.getFullYear(), m = d.getMonth() + 1;
    var start = m > 3 ? y : y - 1;
    return pad(start % 100, 2) + '-' + pad((start + 1) % 100, 2);
  }
  function fyRange(fy) {               // '26-27' -> [1 Apr 2026, 31 Mar 2027]
    var a = parseInt(fy.split('-')[0], 10);
    return [new Date(2000 + a, 3, 1), new Date(2001 + a, 2, 31)];
  }

  // ---------- GST (same rounding as the PC app) ----------
  function calcTotals(items, gstPercent) {
    var sub = 0;
    items.forEach(function (it) { sub += it.qty * it.cost; });
    var gst = Math.floor(gstPercent / 100 * sub + 0.5);        // round half up
    var grand = Math.floor(sub + 2 * gst + 0.5);               // whole rupees
    return { subtotal: sub, gst: gst, grand: grand };
  }

  // ---------- invoice numbers ----------
  function billName(n, fy) { return n + '--' + fy; }
  function invoiceNo(prefix, n, fy) { return prefix + pad(n, 3) + '/' + fy; }
  function nextBillNumber(bills, fy) {  // lowest unused number in this financial year
    var used = {};
    bills.forEach(function (b) {
      var p = String(b.name).split('--');
      if (p[1] === fy) used[parseInt(p[0], 10)] = true;
    });
    var n = 1;
    while (used[n]) n++;
    return n;
  }

  // ---------- amount in words (Indian style) ----------
  var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
    'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function below100(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
  function numberToWords(n) {
    n = Math.floor(n);
    if (n === 0) return 'Zero';
    var crore = Math.floor(n / 1e7); n %= 1e7;
    var lakh = Math.floor(n / 1e5); n %= 1e5;
    var thousand = Math.floor(n / 1e3); n %= 1e3;
    var hundred = Math.floor(n / 100); n %= 100;
    var parts = [];
    if (crore) parts.push(numberToWords(crore) + ' Crore');
    if (lakh) parts.push(below100(lakh) + ' Lakh');
    if (thousand) parts.push(below100(thousand) + ' Thousand');
    if (hundred) parts.push(ONES[hundred] + ' Hundred');
    if (n) parts.push((parts.length ? 'and ' : '') + below100(n));
    return parts.join(' ');
  }

  // ---------- CSV ----------
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, '');
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
        row = [];
      } else cur += c;
    }
    row.push(cur);
    if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
    return rows;
  }
  function csvEscape(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function toCSV(rows) { return rows.map(function (r) { return r.map(csvEscape).join(','); }).join('\r\n') + '\r\n'; }

  // ---------- importing the PC's customers / items ----------
  var CUST_FIELDS = ['NAME', 'ADD1', 'ADD2', 'ADD3', 'GSTIN'];
  function str(v) { return v == null ? '' : String(v).trim(); }
  function customersFromJSON(data) {   // the PC app's customers.json
    var out = { map: {}, def: str(data.default) };
    (data.customers || []).forEach(function (r) {
      var id = str(r.ID);
      if (!id) return;
      var c = { HIDDEN: !!r.HIDDEN };
      CUST_FIELDS.forEach(function (k) { c[k] = str(r[k]); });
      out.map[id] = c;
    });
    return out;
  }
  function customersFromCSV(rows) {    // the old Customers.csv
    var head = rows[0].map(function (h) { return h.trim().toUpperCase(); });
    var out = { map: {}, def: '' };
    rows.slice(1).forEach(function (r) {
      var rec = {};
      head.forEach(function (h, i) { if (h) rec[h] = str(r[i]); });
      if (!rec.ID) return;
      var c = { HIDDEN: false };
      CUST_FIELDS.forEach(function (k) { c[k] = rec[k] || ''; });
      out.map[rec.ID] = c;
      if (!out.def) out.def = rec.ID;
    });
    return out;
  }
  function itemsFromJSON(data) {       // the PC app's items.json
    var out = [];
    (data.items || []).forEach(function (r) {
      var id = parseInt(r.ID, 10), cost = parseFloat(r.cost);
      if (isNaN(id) || isNaN(cost)) return;
      out.push({ ID: id, name: str(r.name), cost: cost, PO: str(r.PO) });
    });
    return out;
  }
  function itemsFromCSV(rows) {        // the old items.csv
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var out = [];
    rows.slice(1).forEach(function (r) {
      var rec = {};
      head.forEach(function (h, i) { if (h) rec[h] = str(r[i]); });
      var id = parseInt(rec.id, 10), cost = parseFloat(rec.cost);
      if (isNaN(id) || isNaN(cost)) return;
      out.push({ ID: id, name: rec.name || '', cost: cost, PO: rec.po || '' });
    });
    return out;
  }
  // text of a picked file -> {kind:'customers'|'items', ...} or null
  function detectImport(filename, text) {
    var lower = filename.toLowerCase();
    try {
      if (lower.endsWith('.json')) {
        var data = JSON.parse(text);
        if (data && Array.isArray(data.customers)) return { kind: 'customers', value: customersFromJSON(data) };
        if (data && Array.isArray(data.items)) return { kind: 'items', value: itemsFromJSON(data) };
        return null;
      }
      var rows = parseCSV(text);
      if (rows.length < 2) return null;
      var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
      if (head.indexOf('id') >= 0 && head.indexOf('name') >= 0 && head.indexOf('cost') >= 0) return { kind: 'items', value: itemsFromCSV(rows) };
      if (head.indexOf('id') >= 0 && head.indexOf('name') >= 0) return { kind: 'customers', value: customersFromCSV(rows) };
    } catch (e) { /* fall through */ }
    return null;
  }

  // ---------- SHA-256 (works without HTTPS, unlike crypto.subtle) ----------
  var K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
    0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
    0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function utf8Bytes(s) {
    var out = [];
    s = unescape(encodeURIComponent(s));
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function sha256(message) {
    var bytes = utf8Bytes(message), bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    [hi, lo].forEach(function (w) { bytes.push((w >>> 24) & 255, (w >>> 16) & 255, (w >>> 8) & 255, w & 255); });
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < bytes.length; off += 64) {
      var w = new Array(64);
      for (var i = 0; i < 16; i++) w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
      for (i = 16; i < 64; i++) {
        var s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K256[i] + w[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = [H[0] + a, H[1] + b, H[2] + c, H[3] + d, H[4] + e, H[5] + f, H[6] + g, H[7] + h].map(function (x) { return x | 0; });
    }
    return H.map(function (x) { return pad((x >>> 0).toString(16), 8); }).join('');
  }

  // ---------- the invoice PDF (same layout as the PC app, A4, millimetres) ----------
  var KPT = 72 / 25.4;                 // points per mm
  var CM = 1;                          // cell margin used by the PC app's PDF library

  function clean(s) {                  // the built-in PDF fonts only know Western characters
    return String(s == null ? '' : s)
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
  }
  function cell(doc, x, y, w, h, text, o) {
    o = o || {};
    if (o.border) doc.rect(x, y, w, h);
    text = clean(text);
    if (!text) return;
    var fs = doc.getFontSize() / KPT, tw = doc.getTextWidth(text), tx = x + CM;
    if (o.align === 'C') tx = x + (w - tw) / 2;
    else if (o.align === 'R') tx = x + w - CM - tw;
    doc.text(text, tx, y + h / 2 + 0.3 * fs);
  }
  function wrap(doc, text, maxW) {
    var out = [];
    String(text).split('\n').forEach(function (para) {
      if (para.trim() === '') { out.push(para); return; }
      var line = '';
      para.split(' ').forEach(function (word) {
        var test = line ? line + ' ' + word : word;
        if (!line || doc.getTextWidth(test) <= maxW) line = test; else { out.push(line); line = word; }
      });
      out.push(line);
    });
    return out;
  }
  function multiCell(doc, x, y, w, h, text, o) {   // returns the y below the block
    o = o || {};
    var lines = wrap(doc, clean(text), w - 2 * CM);
    if (o.border) doc.rect(x, y, w, lines.length * h);
    lines.forEach(function (ln, i) { cell(doc, x, y + i * h, w, h, ln, { align: o.align }); });
    return y + lines.length * h;
  }

  function drawPage(doc, inv, t, duplicate) {
    var c = inv.customer || {};
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
    var y = multiCell(doc, 10, 10, 190, 5,
      'NEW FORTUNE ENGINEERING\nNO.10/47,KAVERI STREET\nGANDHI NAGAR,EKKATTUTHANGAL\nCHENNAI-600 032\n' +
      'PHONE: +91 8056019034/ E-MAIL: newfortuneengg@gmail.com\nGSTIN:33BPAPS2537A1ZE | PAN:BPAPS2537A',
      { align: 'C', border: true });
    cell(doc, 10, y, 190, 5, duplicate ? 'TAX INVOICE (Duplicate)' : 'TAX INVOICE (Original)', { align: 'C', border: true });
    y += 5;
    multiCell(doc, 10, y, 95, 5, 'TO\n' + (c.NAME || '') + '\n' + (c.ADD1 || '') + '\n' + (c.ADD2 || '') + '\n' + (c.ADD3 || '') +
      '\nGSTIN:' + (c.GSTIN || ''), { align: 'L', border: true });
    var yHead = multiCell(doc, 105, 45, 95, 5, 'INVOICE DETAILS\nInvoice Number:' + inv.invoice + '\nInvoice Date:' + inv.date +
      '\nYour DC Ref and Date:\nOur DC Ref and Date:' + (inv.dc || '') + '\n ', { border: true });

    // header row
    var widths = [15, 80, 17.5, 20.5, 10, 22, 25], titles = ['S.no', 'Item Description', 'HSN/SAC', 'PO', 'Qty', 'Unit Price', 'Amount'];
    var x = 10;
    widths.forEach(function (w, i) { cell(doc, x, yHead, w, 8, titles[i], { border: true, align: 'C' }); x += w; });
    var yTable = yHead + 8;
    x = 10;
    widths.forEach(function (w) { cell(doc, x, yTable, w, 100, '', { border: true }); x += w; });
    var yBelow = yTable + 100;
    cell(doc, 10, yBelow, 133, 40, '', { border: true });
    cell(doc, 143, yBelow, 32, 10, 'Sub-Total', { border: true, align: 'C' });
    cell(doc, 175, yBelow, 25, 10, '', { border: true });
    [['CGST @ ' + GST_PERCENT + '%', 193], ['SGST @ ' + GST_PERCENT + '%', 203], ['Grand Total', 213]].forEach(function (r) {
      cell(doc, 143, r[1], 32, 10, r[0], { border: true, align: 'C' });
      cell(doc, 175, r[1], 25, 10, '', { border: true });
    });
    cell(doc, 10, 223, 190, 53, '', { border: true });

    doc.setFont('times', 'normal'); doc.setFontSize(10);
    cell(doc, 10, 183, 130, 10, 'Grand Total Rupees(In words)');
    cell(doc, 10, 223, 190, 5, 'Payment can be remitted at our bank: Indian Overseas Bank, SME Guindy Branch');
    cell(doc, 10, 228, 190, 5, 'Account Number: 144702000001592');
    cell(doc, 10, 233, 90, 5, 'IFSC Code: IOBA0001447');
    cell(doc, 100, 233, 100, 5, 'For NEW FORTUNE ENGINEERING', { align: 'R' });
    cell(doc, 10, 266, 190, 5, 'Authorised Signatory', { align: 'R' });

    inv.items.forEach(function (it, i) {
      var ry = 83 + i * 8.33;
      cell(doc, 10, ry, 15, 8.33, String(i + 1), { align: 'C' });
      cell(doc, 25, ry, 80, 8.33, it.name);
      cell(doc, 105, ry, 17.5, 8.33, '998898', { align: 'C' });
      cell(doc, 122.5, ry, 20.5, 8.33, it.po || '', { align: 'C' });
      cell(doc, 143, ry, 10, 8.33, String(it.qty), { align: 'C' });
      cell(doc, 153, ry, 22, 8.33, money(it.cost), { align: 'C' });
      cell(doc, 175, ry, 25, 8.33, money(it.qty * it.cost), { align: 'C' });
    });
    cell(doc, 175, 183, 25, 10, money(t.subtotal), { align: 'C' });
    cell(doc, 175, 193, 25, 10, money(t.gst), { align: 'C' });
    cell(doc, 175, 203, 25, 10, money(t.gst), { align: 'C' });
    cell(doc, 175, 213, 25, 10, money(t.grand), { align: 'C' });
    multiCell(doc, 10, 190, 130, 10, numberToWords(t.grand) + ' only');
  }

  // inv = {invoice, date:'dd-mm-yyyy', dc, customer:{NAME,ADD1..}, items:[{name,po,qty,cost}]}
  function buildInvoicePdf(JsPDF, inv) {
    var doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    doc.setLineWidth(0.2);
    var t = calcTotals(inv.items, GST_PERCENT);
    drawPage(doc, inv, t, false);
    doc.addPage();
    drawPage(doc, inv, t, true);
    return doc;
  }

  var api = {
    GST_PERCENT: GST_PERCENT, MAX_ITEMS: MAX_ITEMS, pad: pad, money: money, inr: inr, parseDMY: parseDMY, fmtDMY: fmtDMY,
    toISO: toISO, fromISO: fromISO, financialYear: financialYear, fyRange: fyRange, calcTotals: calcTotals,
    billName: billName, invoiceNo: invoiceNo, nextBillNumber: nextBillNumber, numberToWords: numberToWords,
    parseCSV: parseCSV, toCSV: toCSV, detectImport: detectImport, sha256: sha256, buildInvoicePdf: buildInvoicePdf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NFE = api;
})(typeof window !== 'undefined' ? window : this);
