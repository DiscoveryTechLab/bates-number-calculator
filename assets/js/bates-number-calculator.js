/* DiscoveryTechLab Bates Number Calculator & Browser PDF Stamper v2.0
 * Preserves all Tab 1 range/count formulas, IDs, warnings, CSV/Print exports.
 * Adds Suffix + Corner Placement Preview, Multi-Document Bates Index (Tab 2),
 * and 100% Browser-Local PDF Bates Stamping via self-hosted pdf-lib (Tab 3).
 */
var currentBatesMode = 'range';
var currentBatesTab = 'calc';
var currentBatesPos = 'bottom-right';
var batesDocRows = [
  { name: 'Complaint & Summons.pdf', pages: 14, withheld: false },
  { name: 'Master Services Agreement.pdf', pages: 28, withheld: false },
  { name: 'Withheld Privileged Email Thread (Slip-Sheet)', pages: 1, withheld: true }
];
var batesPdfQueue = []; // { id, name, bytes, pageCount, size }

function switchBatesMainTab(tab) {
  currentBatesTab = tab;
  var tabs = ['calc', 'index', 'pdf'];
  tabs.forEach(function (t) {
    var btn = document.getElementById('batesMainTab_' + t);
    var pane = document.getElementById('batesTabPane_' + t);
    if (btn) btn.classList.toggle('active', t === tab);
    if (pane) pane.style.display = (t === tab) ? 'block' : 'none';
  });
  if (tab === 'index') {
    renderBatesIndexTable();
  } else if (tab === 'pdf') {
    syncPdfTabFromCalc();
  }
}

function setBatesMode(mode) {
  currentBatesMode = mode;
  var btnRange = document.getElementById('btnModeRange');
  var btnCount = document.getElementById('btnModeCount');
  var grpEnd = document.getElementById('grpEndingNumber');
  var grpCount = document.getElementById('grpPageCount');
  if (mode === 'range') {
    if (btnRange) btnRange.classList.add('active');
    if (btnCount) btnCount.classList.remove('active');
    if (grpEnd) grpEnd.style.display = 'block';
    if (grpCount) grpCount.style.display = 'none';
  } else {
    if (btnRange) btnRange.classList.remove('active');
    if (btnCount) btnCount.classList.add('active');
    if (grpEnd) grpEnd.style.display = 'none';
    if (grpCount) grpCount.style.display = 'block';
  }
  updateBatesLive();
}

function formatBatesString(prefix, sepChar, numInt, pad, suffix) {
  var s = String(numInt);
  while (s.length < pad) s = '0' + s;
  var base = (prefix ? prefix + sepChar : '') + s;
  if (suffix) {
    var cleanSuf = suffix.trim();
    if (cleanSuf && !/^[-_.]/.test(cleanSuf)) {
      base += (sepChar || '-') + cleanSuf;
    } else {
      base += cleanSuf;
    }
  }
  return base;
}

function calculateBatesEngine() {
  var prefixInput = document.getElementById('batesPrefix');
  var suffixInput = document.getElementById('batesSuffix');
  var sepInput = document.getElementById('batesSeparator');
  var padInput = document.getElementById('batesPadding');
  var startInput = document.getElementById('batesStart');
  var endInput = document.getElementById('batesEnd');
  var countInput = document.getElementById('batesPageCount');

  var prefixRaw = prefixInput && prefixInput.value !== undefined ? String(prefixInput.value).trim() : 'ABC';
  var prefix = prefixRaw.toUpperCase();
  var suffixRaw = suffixInput && suffixInput.value !== undefined ? String(suffixInput.value).trim().toUpperCase() : '';
  var separator = sepInput ? sepInput.value : '-';
  var sepChar = separator === 'none' ? '' : separator;
  var pad = padInput ? parseInt(padInput.value, 10) : 6;
  var startRaw = startInput && startInput.value !== undefined ? String(startInput.value).trim() : '1';
  var endRaw = endInput && endInput.value !== undefined ? String(endInput.value).trim() : '1500';
  var countRaw = countInput && countInput.value !== undefined ? String(countInput.value).trim() : '1500';

  var errors = [];
  var warnings = [];

  if (prefix.length > 0 && !/^[A-Z0-9-_]+$/i.test(prefix)) {
    errors.push('Bates prefix can only contain letters, numbers, hyphens, and underscores.');
  } else if (prefix.length === 0) {
    warnings.push('No Bates prefix specified. Numbering will be formatted as sequential numeric values without prefix.');
  }
  if (suffixRaw.length > 0 && !/^[A-Z0-9-_.]+$/i.test(suffixRaw)) {
    errors.push('Bates suffix can only contain letters, numbers, hyphens, underscores, and periods.');
  }

  if (startRaw === '') {
    errors.push('Starting number cannot be empty.');
  } else if (startRaw.indexOf('.') !== -1) {
    errors.push('Starting number must be a whole positive integer without decimals.');
  } else if (!/^-?\d+$/.test(startRaw)) {
    errors.push('Starting number must contain only numeric digits.');
  }

  var start = parseInt(startRaw, 10);
  if (!isNaN(start)) {
    if (start < 1) errors.push('Starting number must be a positive whole number (>= 1).');
    else if (start > Number.MAX_SAFE_INTEGER) errors.push('Starting number exceeds the maximum safe integer limit.');
  }

  var end = 1500;
  if (currentBatesMode === 'range') {
    if (endRaw === '') errors.push('Ending number cannot be empty.');
    else if (endRaw.indexOf('.') !== -1) errors.push('Ending number must be a whole positive integer without decimals.');
    else if (!/^-?\d+$/.test(endRaw)) errors.push('Ending number must contain only numeric digits.');
    end = parseInt(endRaw, 10);
    if (!isNaN(end)) {
      if (end < 1) errors.push('Ending number must be a positive whole number (>= 1).');
      else if (end > Number.MAX_SAFE_INTEGER) errors.push('Ending number exceeds the maximum safe integer limit.');
    }
  } else {
    if (countRaw === '') errors.push('Page count cannot be empty.');
    else if (countRaw.indexOf('.') !== -1) errors.push('Page count must be a whole positive integer without decimals.');
    else if (!/^-?\d+$/.test(countRaw)) errors.push('Page count must contain only numeric digits.');
    var count = parseInt(countRaw, 10);
    if (isNaN(count)) count = 1;
    if (count < 1) errors.push('Page count must be at least 1 page.');
    else if (!isNaN(start)) {
      end = start + count - 1;
      if (endInput) endInput.value = end;
      if (end > Number.MAX_SAFE_INTEGER) errors.push('Calculated ending number exceeds the maximum safe integer limit.');
    }
  }

  if (errors.length === 0 && end < start) {
    errors.push('Ending number must be greater than or equal to starting number.');
  }
  if (errors.length > 0) return { success: false, errors: errors, warnings: warnings };

  var startDigits = String(start).length;
  var endDigits = String(end).length;
  if (startDigits > pad) {
    if (endDigits > pad) warnings.push('Starting number (' + start + ') and ending number (' + end + ') both exceed selected padding of ' + pad + ' digits. Numbers are preserved in full without truncation.');
    else warnings.push('Starting number (' + start + ') has ' + startDigits + ' digits, which exceeds selected padding of ' + pad + ' digits. Number is preserved without truncation.');
  } else if (endDigits > pad) {
    warnings.push('Ending number (' + end + ') has ' + endDigits + ' digits, which exceeds selected padding of ' + pad + ' digits. Number is preserved without truncation.');
  }

  var totalPages = end - start + 1;
  var nextNum = end + 1;
  var startFormatted = formatBatesString(prefix, sepChar, start, pad, suffixRaw);
  var endFormatted = formatBatesString(prefix, sepChar, end, pad, suffixRaw);
  var nextFormatted = formatBatesString(prefix, sepChar, nextNum, pad, suffixRaw);
  var completeRange = startFormatted + ' TO ' + endFormatted;

  return {
    success: true,
    prefix: prefix,
    suffix: suffixRaw,
    separator: separator,
    sepChar: sepChar,
    pad: pad,
    start: start,
    end: end,
    totalPages: totalPages,
    nextNum: nextNum,
    startFormatted: startFormatted,
    endFormatted: endFormatted,
    nextFormatted: nextFormatted,
    completeRange: completeRange,
    errors: errors,
    warnings: warnings
  };
}

function setBatesStampPos(pos) {
  currentBatesPos = pos;
  var btns = document.querySelectorAll('.dtl-pos-btn');
  btns.forEach(function (b) {
    var active = (b.getAttribute('data-pos') === pos);
    b.classList.toggle('active', active);
    b.setAttribute('aria-checked', active ? 'true' : 'false');
  });
  updateCornerPreview();
}

function updateCornerPreview() {
  var res = calculateBatesEngine();
  var sampleId = res.success ? res.startFormatted : 'ABC-000001';
  var badge = document.getElementById('batesMockStampBadge');
  var confBadge = document.getElementById('batesMockConfBadge');
  var confSel = document.getElementById('batesConfLegend');
  var confText = confSel ? confSel.value : '';

  if (badge) {
    badge.textContent = sampleId;
    badge.className = 'dtl-mock-stamp pos-' + currentBatesPos;
  }
  if (confBadge) {
    if (confText) {
      confBadge.style.display = 'inline-block';
      confBadge.textContent = confText;
      var confPos = (currentBatesPos === 'bottom-left') ? 'bottom-right' : 'bottom-left';
      confBadge.className = 'dtl-mock-conf pos-' + confPos;
    } else {
      confBadge.style.display = 'none';
    }
  }
}

function updateBatesLive() {
  var res = calculateBatesEngine();
  var errBox = document.getElementById('batesAlertError');
  var warnBox = document.getElementById('batesAlertWarning');
  var errMsg = document.getElementById('batesErrorMsg');
  var warnMsg = document.getElementById('batesWarningMsg');

  if (!res.success) {
    if (errBox) errBox.classList.add('show');
    if (errMsg) errMsg.textContent = res.errors.join(' ');
    if (warnBox) warnBox.classList.remove('show');
    return;
  }
  if (errBox) errBox.classList.remove('show');
  if (res.warnings.length > 0) {
    if (warnBox) warnBox.classList.add('show');
    if (warnMsg) warnMsg.textContent = res.warnings.join(' ');
  } else if (warnBox) {
    warnBox.classList.remove('show');
  }

  var mapIds = {
    prevFirst: res.startFormatted,
    prevLast: res.endFormatted,
    prevNext: res.nextFormatted,
    resTotalPages: res.totalPages.toLocaleString(),
    resNextNum: res.nextFormatted,
    resStartId: res.startFormatted,
    resEndId: res.endFormatted,
    tblPrefix: res.prefix ? res.prefix : '(No Prefix)',
    tblPadding: res.pad + ' Digits',
    tblNumRange: res.start.toLocaleString() + ' to ' + res.end.toLocaleString(),
    tblRange: res.completeRange,
    tblTotalCount: res.totalPages.toLocaleString() + ' Pages',
    tblNextId: res.nextFormatted,
    rptPrefix: res.prefix ? res.prefix : '(No Prefix)',
    rptPadding: res.pad + ' Digits',
    rptTotalPages: res.totalPages.toLocaleString() + ' Pages',
    rptStartNum: String(res.start),
    rptStartBates: res.startFormatted,
    rptEndNum: String(res.end),
    rptEndBates: res.endFormatted,
    rptNextNum: String(res.nextNum),
    rptNextBates: res.nextFormatted,
    rptNextBates2: res.nextFormatted,
    rptCompleteRange: res.completeRange,
    rptSuffix: res.suffix ? res.suffix : 'None',
    rptStampPos: currentBatesPos.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); })
  };
  var rptZeroes = '';
  for (var rz = 0; rz < res.pad; rz++) rptZeroes += '0';
  var rptOff = res.start - 1;
  var rptPfx = res.prefix ? (res.prefix + res.sepChar) : '';
  var rptSuf = res.suffix ? (((/^[-_.]/.test(res.suffix)) ? '' : (res.sepChar || '-')) + res.suffix) : '';
  mapIds.rptExcelFormula = '="' + rptPfx + '"&TEXT(' + (rptOff > 0 ? rptOff + '+' : '') + 'ROW(A1),"' + rptZeroes + '")' + (rptSuf ? '&"' + rptSuf + '"' : '');
  var sepName = res.separator === 'none' ? 'None' : (res.separator === '_' ? 'Underscore (_)' : (res.separator === '.' ? 'Period (.)' : 'Hyphen (-)'));
  mapIds.tblSeparator = sepName;
  mapIds.rptSeparator = sepName;

  Object.keys(mapIds).forEach(function (k) {
    var el = document.getElementById(k);
    if (el) el.textContent = mapIds[k];
  });

  var rptDate = document.getElementById('rptDate');
  if (rptDate) {
    rptDate.textContent = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  updateCornerPreview();
  if (currentBatesTab === 'index') renderBatesIndexTable();
  if (currentBatesTab === 'pdf') syncPdfTabFromCalc();
}

function calculateBatesManual() {
  updateBatesLive();
  showToast('Bates calculation completed!');
}

function resetBatesDefaults() {
  var p = document.getElementById('batesPrefix');
  var suf = document.getElementById('batesSuffix');
  var s = document.getElementById('batesSeparator');
  var pad = document.getElementById('batesPadding');
  var st = document.getElementById('batesStart');
  var end = document.getElementById('batesEnd');
  var c = document.getElementById('batesPageCount');
  if (p) p.value = 'ABC';
  if (suf) suf.value = '';
  if (s) s.value = '-';
  if (pad) pad.value = '6';
  if (st) st.value = '1';
  if (end) end.value = '1500';
  if (c) c.value = '1500';
  setBatesMode('range');
  setBatesStampPos('bottom-right');
  showToast('Parameters reset to defaults (ABC, 1-1500, 6 digits)');
}

function copyBatesProductionSummary() {
  var res = calculateBatesEngine();
  if (!res.success) { showToast('Please fix input errors before copying.'); return; }
  var sepName = res.separator === 'none' ? 'None' : (res.separator === '_' ? 'Underscore (_)' : (res.separator === '.' ? 'Period (.)' : 'Hyphen (-)'));
  var summaryText = [
    'DISCOVERYTECHLAB BATES PRODUCTION SUMMARY',
    'Bates Prefix: ' + (res.prefix ? res.prefix : '(None)'),
    'Prefix Separator: ' + sepName,
    'Zero Padding: ' + res.pad + ' Digits',
    'Optional Suffix: ' + (res.suffix || '(None)'),
    'Starting Number: ' + res.start,
    'Ending Number: ' + res.end,
    'Starting Bates ID: ' + res.startFormatted,
    'Ending Bates ID: ' + res.endFormatted,
    'Complete Production Range: ' + res.completeRange,
    'Total Bates Numbers: ' + res.totalPages.toLocaleString(),
    'Next Available Bates ID: ' + res.nextFormatted,
    'https://discoverytechlab.com/bates-number-calculator/'
  ].join('\n');
  copyTextSafe(summaryText, 'Production Summary copied to clipboard!');
}

function copyTextSafe(text, successMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { showToast(successMsg); }).catch(function () { fallbackCopy(text, successMsg); });
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast(successMsg || 'Copied to clipboard!'); }
  catch (e) { showToast('Unable to copy automatically.'); }
  document.body.removeChild(ta);
}

function triggerCsvDownload(rows, filename) {
  var csvContent = rows.map(function (e) {
    return e.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\r\n');
  triggerBlobDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), filename);
}

function triggerBlobDownload(blob, filename) {
  if (window.navigator && window.navigator.msSaveBlob) {
    window.navigator.msSaveBlob(blob, filename);
    return;
  }
  var link = document.createElement('a');
  var url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function downloadBatesCSV() {
  var res = calculateBatesEngine();
  if (!res.success) { showToast('Please fix input errors before exporting.'); return; }
  var sepName = res.separator === 'none' ? 'None' : (res.separator === '_' ? 'Underscore' : (res.separator === '.' ? 'Period' : 'Hyphen'));
  var rows = [
    ['Metric', 'Value'],
    ['Bates Prefix', res.prefix ? res.prefix : 'None'],
    ['Prefix Separator', sepName],
    ['Zero Padding', res.pad + ' Digits'],
    ['Optional Suffix', res.suffix || 'None'],
    ['Starting Number', String(res.start)],
    ['Ending Number', String(res.end)],
    ['Starting Bates Identifier', res.startFormatted],
    ['Ending Bates Identifier', res.endFormatted],
    ['Complete Production Range', res.completeRange],
    ['Total Production Pages', String(res.totalPages)],
    ['Next Available Bates Identifier', res.nextFormatted],
    ['Timestamp', new Date().toISOString()],
    ['Engine', 'DiscoveryTechLab Bates Number Calculator']
  ];
  var filename = 'bates_production_' + (res.prefix ? res.prefix + '_' : '') + res.start + '_to_' + res.end + '.csv';
  triggerCsvDownload(rows, filename);
  showToast('CSV report downloaded: ' + filename);
}

function mountBatesPrintPortal() {
  var rpt = document.getElementById('dtlPrintReportArea');
  if (rpt && rpt.parentNode !== document.body) {
    document.body.appendChild(rpt);
  }
}

function printBatesReport() {
  mountBatesPrintPortal();
  updateBatesLive();
  var res = calculateBatesEngine();
  if (!res.success) { showToast('Please resolve errors before printing.'); return; }
  setTimeout(function () { window.print(); }, 60);
}

/* ── TAB 2: MULTI-DOCUMENT BATES INDEX & EXCEL PLANNER ── */
function computeDocumentIndex() {
  var res = calculateBatesEngine();
  var prefix = res.success ? res.prefix : 'ABC';
  var sepChar = res.success ? res.sepChar : '-';
  var pad = res.success ? res.pad : 6;
  var suffix = res.success ? res.suffix : '';
  var cur = res.success ? res.start : 1;

  var computed = [];
  var totalPages = 0;
  batesDocRows.forEach(function (doc, idx) {
    var pgs = Math.max(1, parseInt(doc.pages, 10) || 1);
    var begInt = cur;
    var endInt = cur + pgs - 1;
    var begStr = formatBatesString(prefix, sepChar, begInt, pad, suffix);
    var endStr = formatBatesString(prefix, sepChar, endInt, pad, suffix);
    computed.push({
      order: idx + 1,
      name: doc.name || ('Document ' + (idx + 1)),
      pages: pgs,
      withheld: !!doc.withheld,
      begInt: begInt,
      endInt: endInt,
      begBates: begStr,
      endBates: endStr
    });
    cur = endInt + 1;
    totalPages += pgs;
  });
  var nextBates = formatBatesString(prefix, sepChar, cur, pad, suffix);
  return { rows: computed, totalPages: totalPages, nextStartInt: cur, nextBates: nextBates, prefix: prefix, sepChar: sepChar, pad: pad, startInt: res.success ? res.start : 1 };
}

function renderBatesIndexTable() {
  var tbody = document.getElementById('batesIndexTbody');
  if (!tbody) return;
  var info = computeDocumentIndex();
  tbody.innerHTML = '';

  info.rows.forEach(function (row, idx) {
    var tr = document.createElement('tr');
    if (row.withheld) tr.style.background = '#fffbeb';

    var tdNum = document.createElement('td');
    tdNum.textContent = String(row.order);
    tdNum.style.fontWeight = '700';

    var tdName = document.createElement('td');
    var inName = document.createElement('input');
    inName.type = 'text';
    inName.className = 'dtl-input-text';
    inName.style.padding = '6px 10px';
    inName.value = row.name;
    inName.setAttribute('aria-label', 'Document Name ' + row.order);
    inName.onchange = function () { batesDocRows[idx].name = this.value; };
    tdName.appendChild(inName);

    var tdPages = document.createElement('td');
    var inPages = document.createElement('input');
    inPages.type = 'number';
    inPages.min = '1';
    inPages.className = 'dtl-input-text';
    inPages.style.padding = '6px 8px';
    inPages.style.width = '76px';
    inPages.value = String(row.pages);
    inPages.setAttribute('aria-label', 'Page Count ' + row.order);
    inPages.onchange = function () { batesDocRows[idx].pages = Math.max(1, parseInt(this.value, 10) || 1); renderBatesIndexTable(); };
    tdPages.appendChild(inPages);

    var tdBeg = document.createElement('td');
    tdBeg.textContent = row.begBates;
    tdBeg.style.fontFamily = 'monospace';
    tdBeg.style.fontWeight = '700';

    var tdEnd = document.createElement('td');
    tdEnd.textContent = row.endBates;
    tdEnd.style.fontFamily = 'monospace';
    tdEnd.style.fontWeight = '700';

    var tdSlip = document.createElement('td');
    var chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = row.withheld;
    chk.title = 'Mark as withheld slip-sheet placeholder';
    chk.onchange = function () { batesDocRows[idx].withheld = this.checked; renderBatesIndexTable(); };
    tdSlip.style.textAlign = 'center';
    tdSlip.appendChild(chk);

    var tdAct = document.createElement('td');
    var btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'dtl-btn-secondary';
    btnDel.style.padding = '4px 10px';
    btnDel.style.fontSize = '12px';
    btnDel.textContent = 'Remove';
    btnDel.onclick = function () { batesDocRows.splice(idx, 1); renderBatesIndexTable(); };
    tdAct.appendChild(btnDel);

    tr.appendChild(tdNum);
    tr.appendChild(tdName);
    tr.appendChild(tdPages);
    tr.appendChild(tdBeg);
    tr.appendChild(tdEnd);
    tr.appendChild(tdSlip);
    tr.appendChild(tdAct);
    tbody.appendChild(tr);
  });

  var kpiDocs = document.getElementById('idxTotalDocs');
  var kpiPages = document.getElementById('idxTotalPages');
  var kpiNext = document.getElementById('idxNextBates');
  var excelBox = document.getElementById('excelFormulaPreview');

  if (kpiDocs) kpiDocs.textContent = String(info.rows.length);
  if (kpiPages) kpiPages.textContent = info.totalPages.toLocaleString();
  if (kpiNext) kpiNext.textContent = info.nextBates;

  var zeroes = '';
  for (var z = 0; z < info.pad; z++) zeroes += '0';
  var offset = info.startInt - 1;
  var pfx = info.prefix ? (info.prefix + info.sepChar) : '';
  var formula = '="' + pfx + '"&TEXT(' + (offset > 0 ? offset + '+' : '') + 'ROW(A1),"' + zeroes + '")';
  if (excelBox) excelBox.textContent = formula;
}

function addBatesDocRow() {
  var nameEl = document.getElementById('newDocName');
  var pagesEl = document.getElementById('newDocPages');
  var slipEl = document.getElementById('newDocSlip');
  var nm = nameEl && nameEl.value.trim() ? nameEl.value.trim() : ('Exhibit ' + (batesDocRows.length + 1));
  var pg = pagesEl ? Math.max(1, parseInt(pagesEl.value, 10) || 1) : 1;
  var wh = slipEl ? !!slipEl.checked : false;
  batesDocRows.push({ name: nm, pages: pg, withheld: wh });
  if (nameEl) nameEl.value = '';
  if (pagesEl) pagesEl.value = '5';
  if (slipEl) slipEl.checked = false;
  renderBatesIndexTable();
  showToast('Added document row: ' + nm);
}

function parseBulkBatesDocs() {
  var ta = document.getElementById('bulkDocInput');
  if (!ta || !ta.value.trim()) { showToast('Paste lines like "Exhibit A, 12" first.'); return; }
  var lines = ta.value.trim().split(/\r?\n/);
  var parsed = [];
  lines.forEach(function (line) {
    var parts = line.split(/[,\t|]/);
    if (parts.length >= 2) {
      var nm = parts[0].trim();
      var pg = parseInt(parts[1].replace(/[^\d]/g, ''), 10);
      if (nm && pg >= 1) parsed.push({ name: nm, pages: pg, withheld: /withheld|slip|priv/i.test(line) });
    }
  });
  if (parsed.length === 0) { showToast('Could not parse rows. Format: Document Name, PageCount'); return; }
  batesDocRows = parsed;
  renderBatesIndexTable();
  showToast('Imported ' + parsed.length + ' document rows into Bates Index!');
}

function copyExcelBatesFormula() {
  var box = document.getElementById('excelFormulaPreview');
  if (box && box.textContent) copyTextSafe(box.textContent, 'Excel Bates formula copied to clipboard!');
}

function downloadDocumentIndexCSV() {
  var info = computeDocumentIndex();
  if (info.rows.length === 0) { showToast('Add at least one document row first.'); return; }
  var confEl = document.getElementById('batesConfLegend');
  var conf = confEl ? confEl.value : '';
  var rows = [['Doc_Order', 'Document_Name', 'Page_Count', 'Beg_Bates', 'End_Bates', 'Status', 'Confidentiality']];
  info.rows.forEach(function (r) {
    rows.push([String(r.order), r.name, String(r.pages), r.begBates, r.endBates, r.withheld ? 'Withheld / Slip-Sheet' : 'Produced', conf || 'None']);
  });
  triggerCsvDownload(rows, 'bates_document_index_' + (info.prefix || 'PROD') + '.csv');
  showToast('Document Bates Index CSV downloaded!');
}

/* ── TAB 3: BROWSER-LOCAL PDF BATES STAMPER ── */
function syncPdfTabFromCalc() {
  var info = document.getElementById('pdfSyncSummary');
  var res = calculateBatesEngine();
  if (info && res.success) {
    info.textContent = 'Starting at ' + res.startFormatted + ' | Padding: ' + res.pad + ' digits | Position: ' + currentBatesPos;
  }
  renderPdfQueueList();
}

function handleBatesPdfFiles(fileList) {
  if (!fileList || !fileList.length) return;
  if (!window.PDFLib) { showToast('PDF engine loading... please retry in a moment.'); return; }
  var files = Array.prototype.slice.call(fileList);
  var statusEl = document.getElementById('pdfStampStatus');
  if (statusEl) statusEl.textContent = 'Inspecting ' + files.length + ' PDF file(s) in browser memory...';

  Promise.all(files.map(function (file) {
    return file.arrayBuffer().then(function (buf) {
      return window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true }).then(function (doc) {
        batesPdfQueue.push({
          id: 'pdf_' + Math.random().toString(36).slice(2, 9),
          name: file.name,
          bytes: buf,
          pageCount: doc.getPageCount(),
          size: file.size
        });
      });
    }).catch(function (err) {
      showToast('Could not read ' + file.name + ': ' + (err && err.message ? err.message : 'Invalid PDF'));
    });
  })).then(function () {
    renderPdfQueueList();
    if (statusEl) statusEl.textContent = 'Ready. ' + batesPdfQueue.length + ' PDF(s) queued in browser memory.';
  });
}

function moveBatesPdf(idx, dir) {
  var target = idx + dir;
  if (target < 0 || target >= batesPdfQueue.length) return;
  var tmp = batesPdfQueue[idx];
  batesPdfQueue[idx] = batesPdfQueue[target];
  batesPdfQueue[target] = tmp;
  renderPdfQueueList();
}

function removeBatesPdf(idx) {
  batesPdfQueue.splice(idx, 1);
  renderPdfQueueList();
}

function clearBatesPdfQueue() {
  batesPdfQueue = [];
  renderPdfQueueList();
}

function renderPdfQueueList() {
  var listEl = document.getElementById('pdfQueueList');
  if (!listEl) return;
  if (batesPdfQueue.length === 0) {
    listEl.innerHTML = '<div style="padding:18px;text-align:center;color:#64748b;font-size:13.5px;">No PDFs queued yet. Drop files above to preview page counts and assigned Bates ranges.</div>';
    return;
  }
  var res = calculateBatesEngine();
  var prefix = res.success ? res.prefix : 'ABC';
  var sepChar = res.success ? res.sepChar : '-';
  var pad = res.success ? res.pad : 6;
  var suffix = res.success ? res.suffix : '';
  var cur = res.success ? res.start : 1;
  var skipFirst = !!(document.getElementById('pdfSkipFirst') && document.getElementById('pdfSkipFirst').checked);

  var html = '';
  batesPdfQueue.forEach(function (f, idx) {
    var stampedPages = skipFirst && idx === 0 ? Math.max(0, f.pageCount - 1) : f.pageCount;
    var beg = stampedPages > 0 ? formatBatesString(prefix, sepChar, cur, pad, suffix) : '(Skipped Cover)';
    var end = stampedPages > 0 ? formatBatesString(prefix, sepChar, cur + stampedPages - 1, pad, suffix) : '-';
    cur += stampedPages;
    html += '<div class="dtl-pdf-item">'
      + '<div><strong>' + (idx + 1) + '. ' + f.name.replace(/</g, '&lt;') + '</strong>'
      + '<div style="font-size:12px;color:#475569;">' + f.pageCount + ' pages (' + Math.round(f.size / 1024) + ' KB) | Assigned: <code>' + beg + (stampedPages > 1 ? ' to ' + end : '') + '</code></div></div>'
      + '<div style="display:flex;gap:6px;">'
      + '<button type="button" class="dtl-btn-secondary" style="padding:4px 8px;font-size:12px;" onclick="moveBatesPdf(' + idx + ',-1)">Up</button>'
      + '<button type="button" class="dtl-btn-secondary" style="padding:4px 8px;font-size:12px;" onclick="moveBatesPdf(' + idx + ',1)">Down</button>'
      + '<button type="button" class="dtl-btn-secondary" style="padding:4px 8px;font-size:12px;" onclick="removeBatesPdf(' + idx + ')">X</button>'
      + '</div></div>';
  });
  listEl.innerHTML = html;
}

function getStampCoordinates(pageWidth, pageHeight, textWidth, fontSize, margin, pos) {
  var x = margin;
  var y = margin;
  if (pos.indexOf('top-') === 0) y = pageHeight - margin - fontSize;
  else y = margin;

  if (pos.indexOf('-center') !== -1) x = (pageWidth - textWidth) / 2;
  else if (pos.indexOf('-right') !== -1) x = pageWidth - margin - textWidth;
  else x = margin;

  return { x: Math.max(8, x), y: Math.max(8, y) };
}

function stampAndDownloadPdfs(mergeIntoOne) {
  if (batesPdfQueue.length === 0) { showToast('Drop at least one PDF file first.'); return; }
  if (!window.PDFLib) { showToast('PDF library is unavailable.'); return; }
  var res = calculateBatesEngine();
  if (!res.success) { showToast('Fix Bates prefix/starting number errors first.'); return; }

  var statusEl = document.getElementById('pdfStampStatus');
  if (statusEl) statusEl.textContent = 'Stamping Bates numbers in browser memory...';

  var fontSize = parseInt((document.getElementById('pdfFontSize') || { value: '10' }).value, 10) || 10;
  var margin = parseInt((document.getElementById('pdfMargin') || { value: '22' }).value, 10) || 22;
  var confText = ((document.getElementById('batesConfLegend') || { value: '' }).value || '').trim();
  var skipFirst = !!(document.getElementById('pdfSkipFirst') && document.getElementById('pdfSkipFirst').checked);

  var cur = res.start;
  var newIndexRows = [];

  (function runStamp() {
    var chain = Promise.resolve();
    var mergedDocPromise = mergeIntoOne ? window.PDFLib.PDFDocument.create() : null;

    batesPdfQueue.forEach(function (fileObj, fIdx) {
      chain = chain.then(function () {
        return window.PDFLib.PDFDocument.load(fileObj.bytes, { ignoreEncryption: true }).then(function (pdfDoc) {
          return pdfDoc.embedFont(window.PDFLib.StandardFonts.HelveticaBold).then(function (font) {
            var pages = pdfDoc.getPages();
            var docBeg = null;
            var docEnd = null;
            var docStampedCount = 0;

            pages.forEach(function (pg, pIdx) {
              if (skipFirst && fIdx === 0 && pIdx === 0) return;
              var label = formatBatesString(res.prefix, res.sepChar, cur, res.pad, res.suffix);
              if (!docBeg) docBeg = label;
              docEnd = label;
              docStampedCount++;
              cur++;

              var sz = pg.getSize();
              var tw = font.widthOfTextAtSize(label, fontSize);
              var coords = getStampCoordinates(sz.width, sz.height, tw, fontSize, margin, currentBatesPos);

              pg.drawText(label, {
                x: coords.x,
                y: coords.y,
                size: fontSize,
                font: font,
                color: window.PDFLib.rgb(0.05, 0.14, 0.27)
              });

              if (confText) {
                var cPos = (currentBatesPos === 'bottom-left') ? 'bottom-right' : 'bottom-left';
                var cw = font.widthOfTextAtSize(confText, Math.max(8, fontSize - 1));
                var cCoords = getStampCoordinates(sz.width, sz.height, cw, Math.max(8, fontSize - 1), margin, cPos);
                pg.drawText(confText, {
                  x: cCoords.x,
                  y: cCoords.y,
                  size: Math.max(8, fontSize - 1),
                  font: font,
                  color: window.PDFLib.rgb(0.45, 0.1, 0.1)
                });
              }
            });

            newIndexRows.push({
              name: fileObj.name,
              pages: pages.length,
              withheld: false,
              beg: docBeg || '(Skipped)',
              end: docEnd || '(Skipped)'
            });

            if (mergeIntoOne && mergedDocPromise) {
              return mergedDocPromise.then(function (merged) {
                return merged.copyPages(pdfDoc, pdfDoc.getPageIndices()).then(function (copied) {
                  copied.forEach(function (cp) { merged.addPage(cp); });
                });
              });
            } else {
              return pdfDoc.save().then(function (outBytes) {
                var cleanName = 'bates_' + fileObj.name;
                triggerBlobDownload(new Blob([outBytes], { type: 'application/pdf' }), cleanName);
              });
            }
          });
        });
      });
    });

    chain.then(function () {
      if (mergeIntoOne && mergedDocPromise) {
        return mergedDocPromise.then(function (merged) {
          return merged.save().then(function (mBytes) {
            var endNum = Math.max(res.start, cur - 1);
            var fname = 'bates_production_' + (res.prefix || 'DOC') + '_' + res.start + '_to_' + endNum + '.pdf';
            triggerBlobDownload(new Blob([mBytes], { type: 'application/pdf' }), fname);
          });
        });
      }
    }).then(function () {
      // Sync stamped PDFs back to Tab 2 Index and Tab 1 Page Count cleanly
      batesDocRows = newIndexRows.map(function (r) { return { name: r.name, pages: r.pages, withheld: false }; });
      var nextStr = formatBatesString(res.prefix, res.sepChar, cur, res.pad, res.suffix);
      if (statusEl) {
        statusEl.textContent = 'Done! Stamped ' + (cur - res.start) + ' page(s). Next Volume Start: ' + nextStr + ' (Synced to Tab 2 Index).';
      }
      showToast('PDF stamping finished locally! Next start: ' + nextStr);
    }).catch(function (err) {
      if (statusEl) statusEl.textContent = 'Error stamping PDF: ' + (err && err.message ? err.message : 'Unknown error');
      showToast('PDF stamping failed: ' + (err && err.message ? err.message : 'Check file format'));
    });
  })();
}

function showToast(msg) {
  var toast = document.getElementById('dtlToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(function () { toast.classList.remove('show'); }, 2800);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    mountBatesPrintPortal();
    updateBatesLive();
  });
} else {
  mountBatesPrintPortal();
  updateBatesLive();
}
