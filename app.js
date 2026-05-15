/* =====================================================
   CBRT Eligible Investments — App
   ===================================================== */

const PAGE_SIZE = 50;

// State
const state = {
  data: [],
  filtered: [],
  page: 1,
  sortCol: '',
  sortDir: 'asc',
  view: 'table',
  filters: {
    search: '',
    theme: '',
    sector: '',
    sub_sector: '',
    investment_type: '',
    hazard_consequence: '',
    climate_resilience_solution: '',
    assessment_type: '',
    maladaptation_risk: '',
  },
};

/* ---- DOM refs ---- */
const $ = id => document.getElementById(id);

const els = {
  totalCount:    $('totalCount'),
  filteredPill:  $('filteredPill'),
  filteredCount: $('filteredCount'),
  resultsLabel:  $('resultsLabel'),
  tableBody:     $('tableBody'),
  cardGrid:      $('cardGrid'),
  dashGrid:      $('dashGrid'),
  pagination:    $('pagination'),
  cardPagination:$('cardPagination'),
  filterChips:   $('filterChips'),
  sidebarSummary:$('sidebarSummary'),
  modalOverlay:  $('modalOverlay'),
  modalId:       $('modalId'),
  modalTitle:    $('modalTitle'),
  modalBody:     $('modalBody'),
  searchInput:   $('searchInput'),
  themeFilter:   $('themeFilter'),
  sectorFilter:  $('sectorFilter'),
  subSectorFilter: $('subSectorFilter'),
  typeFilter:    $('typeFilter'),
  hazardFilter:  $('hazardFilter'),
  solutionFilter:$('solutionFilter'),
  assessmentFilter: $('assessmentFilter'),
  maladaptFilter:$('maladaptFilter'),
  clearAllBtn:   $('clearAllBtn'),
  exportCsvBtn:  $('exportCsvBtn'),
  viewTableBtn:  $('viewTableBtn'),
  viewCardBtn:   $('viewCardBtn'),
  viewDashBtn:   $('viewDashBtn'),
};

/* =====================================================
   INIT
   ===================================================== */
async function init() {
  els.tableBody.innerHTML = `<tr><td colspan="10"><div class="loading-spinner"><div class="spinner-ring"></div> Loading data…</div></td></tr>`;

  try {
    const resp = await fetch('cbrt_data.json');
    state.data = await resp.json();
  } catch (e) {
    els.tableBody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><h3>Failed to load data</h3><p>${e.message}</p></div></td></tr>`;
    return;
  }

  els.totalCount.textContent = state.data.length.toLocaleString();
  populateFilters();
  applyFilters();
  bindEvents();
}

/* =====================================================
   FILTER POPULATION
   ===================================================== */
function populateFilters() {
  const unique = key => [...new Set(state.data.map(d => d[key]).filter(Boolean))].sort();

  const fill = (el, values) => {
    values.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      el.appendChild(opt);
    });
  };

  fill(els.themeFilter,      unique('theme'));
  fill(els.sectorFilter,     unique('sector'));
  fill(els.subSectorFilter,  unique('sub_sector'));
  fill(els.typeFilter,       unique('investment_type'));
  fill(els.hazardFilter,     unique('hazard_consequence'));
  fill(els.assessmentFilter, unique('assessment_type').filter(v => v && v !== 'n/a'));
}

/* =====================================================
   FILTERING & SORTING
   ===================================================== */
function applyFilters() {
  const f = state.filters;
  const q = f.search.toLowerCase().trim();

  state.filtered = state.data.filter(d => {
    if (f.theme              && d.theme              !== f.theme)              return false;
    if (f.sector             && d.sector             !== f.sector)             return false;
    if (f.sub_sector         && d.sub_sector         !== f.sub_sector)         return false;
    if (f.investment_type    && d.investment_type    !== f.investment_type)    return false;
    if (f.hazard_consequence && d.hazard_consequence !== f.hazard_consequence) return false;
    if (f.climate_resilience_solution && d.climate_resilience_solution !== f.climate_resilience_solution) return false;
    if (f.assessment_type    && d.assessment_type    !== f.assessment_type)    return false;
    if (f.maladaptation_risk && d.maladaptation_risk !== f.maladaptation_risk) return false;

    if (q) {
      const blob = [
        d.investment, d.theme, d.sector, d.sub_sector,
        d.output_substantial_contribution, d.screening_criteria,
        d.hazard_consequence, d.impact, d.unique_id,
        d.climate_resilience_outcome, d.investment_type,
      ].join(' ').toLowerCase();
      if (!blob.includes(q)) return false;
    }

    return true;
  });

  // Sort
  if (state.sortCol) {
    state.filtered.sort((a, b) => {
      const va = (a[state.sortCol] || '').toLowerCase();
      const vb = (b[state.sortCol] || '').toLowerCase();
      const cmp = va.localeCompare(vb);
      return state.sortDir === 'asc' ? cmp : -cmp;
    });
  }

  state.page = 1;
  updateHeader();
  updateChips();
  updateSidebarSummary();

  if (state.view === 'table') renderTable();
  else if (state.view === 'card') renderCards();
  else renderDashboard();
}

function updateHeader() {
  const total = state.data.length;
  const n     = state.filtered.length;
  const hasFilter = Object.values(state.filters).some(v => v !== '');

  els.filteredPill.style.display = hasFilter ? '' : 'none';
  els.filteredCount.textContent  = n.toLocaleString();
  els.resultsLabel.textContent   = hasFilter
    ? `Showing ${n.toLocaleString()} of ${total.toLocaleString()}`
    : `${total.toLocaleString()} investments`;
}

/* =====================================================
   TABLE VIEW
   ===================================================== */
function renderTable() {
  const start = (state.page - 1) * PAGE_SIZE;
  const slice = state.filtered.slice(start, start + PAGE_SIZE);

  if (state.filtered.length === 0) {
    els.tableBody.innerHTML = `
      <tr><td colspan="10">
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <h3>No results found</h3>
          <p>Try adjusting your filters or search query.</p>
        </div>
      </td></tr>`;
    els.pagination.innerHTML = '';
    return;
  }

  els.tableBody.innerHTML = slice.map(d => `
    <tr>
      <td class="td-id">${esc(d.unique_id)}</td>
      <td class="td-theme">${esc(d.theme)}</td>
      <td class="td-sector">${esc(d.sector)}</td>
      <td class="td-subsector">${esc(d.sub_sector)}</td>
      <td class="td-investment">${esc(d.investment)}</td>
      <td>${typeBadge(d.investment_type)}</td>
      <td>${ynBadge(d.climate_resilience_solution, 'solution')}</td>
      <td><span class="badge badge-hazard">${esc(d.hazard_consequence)}</span></td>
      <td>${ynBadge(d.maladaptation_risk, 'risk')}</td>
      <td><button class="btn-detail" data-id="${esc(d.unique_id)}">View</button></td>
    </tr>
  `).join('');

  // Attach detail listeners
  els.tableBody.querySelectorAll('.btn-detail').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.id));
  });

  renderPagination(els.pagination, 'table');
}

/* =====================================================
   CARD VIEW
   ===================================================== */
function renderCards() {
  const start = (state.page - 1) * PAGE_SIZE;
  const slice = state.filtered.slice(start, start + PAGE_SIZE);

  if (state.filtered.length === 0) {
    els.cardGrid.innerHTML = `<div class="empty-state"><h3>No results found</h3><p>Try adjusting your filters.</p></div>`;
    els.cardPagination.innerHTML = '';
    return;
  }

  els.cardGrid.innerHTML = slice.map(d => `
    <div class="card" data-id="${esc(d.unique_id)}" tabindex="0" role="button">
      <div class="card-top">
        <span class="card-id">${esc(d.unique_id)}</span>
        <span class="card-solution-badge">${ynBadge(d.climate_resilience_solution, 'solution')}</span>
      </div>
      <div class="card-title">${esc(d.investment)}</div>
      <div class="card-meta">
        ${typeBadge(d.investment_type)}
        <span class="card-divider"></span>
        <span class="card-sector">${esc(d.sector)}</span>
      </div>
      <div class="card-output">${esc(d.output_substantial_contribution || 'n/a')}</div>
      <div class="card-bottom">
        <div class="card-hazard-wrap">
          <span class="badge badge-hazard">${esc(d.hazard_consequence)}</span>
          ${d.maladaptation_risk === 'Y' ? '<span class="badge badge-risk" title="Maladaptation risk">Mal. Risk</span>' : ''}
        </div>
        <button class="btn-detail" data-id="${esc(d.unique_id)}">Details</button>
      </div>
    </div>
  `).join('');

  els.cardGrid.querySelectorAll('.btn-detail').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); openModal(btn.dataset.id); });
  });
  els.cardGrid.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => openModal(card.dataset.id));
    card.addEventListener('keydown', e => { if (e.key === 'Enter') openModal(card.dataset.id); });
  });

  renderPagination(els.cardPagination, 'card');
}

/* =====================================================
   DASHBOARD VIEW
   ===================================================== */
function renderDashboard() {
  const d = state.filtered;
  if (d.length === 0) {
    els.dashGrid.innerHTML = `<div class="empty-state"><h3>No data to display</h3><p>Adjust filters to see analytics.</p></div>`;
    return;
  }

  const count = (arr, key) => {
    const m = {};
    arr.forEach(r => { const v = r[key] || 'Unknown'; m[v] = (m[v] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };

  const maxVal = arr => Math.max(...arr.map(([,v]) => v), 1);

  const barChart = (entries, colorClass = '') => {
    const max = maxVal(entries);
    return entries.slice(0, 12).map(([label, cnt]) => `
      <div class="dash-bar-row">
        <div class="dash-bar-label" title="${esc(label)}">${esc(label)}</div>
        <div class="dash-bar-track">
          <div class="dash-bar-fill ${colorClass}" style="width:${Math.round(cnt/max*100)}%"></div>
        </div>
        <div class="dash-bar-count">${cnt}</div>
      </div>
    `).join('');
  };

  const byCRS  = count(d, 'climate_resilience_solution');
  const byMal  = count(d, 'maladaptation_risk');
  const crsY   = (byCRS.find(([k]) => k === 'Y') || ['Y', 0])[1];
  const malY   = (byMal.find(([k]) => k === 'Y') || ['Y', 0])[1];

  els.dashGrid.innerHTML = `
    <div class="dash-card">
      <div class="dash-card-title">Summary</div>
      <div class="dash-stat-grid">
        <div class="dash-stat">
          <div class="dash-stat-value">${d.length.toLocaleString()}</div>
          <div class="dash-stat-label">Total Investments</div>
        </div>
        <div class="dash-stat">
          <div class="dash-stat-value">${crsY}</div>
          <div class="dash-stat-label">Resilience Solutions</div>
        </div>
        <div class="dash-stat">
          <div class="dash-stat-value">${[...new Set(d.map(r => r.sector))].length}</div>
          <div class="dash-stat-label">Sectors</div>
        </div>
        <div class="dash-stat">
          <div class="dash-stat-value">${malY}</div>
          <div class="dash-stat-label">Maladaptation Risks</div>
        </div>
      </div>
    </div>

    <div class="dash-card">
      <div class="dash-card-title">By Climate Resilience Theme</div>
      ${barChart(count(d, 'theme'))}
    </div>

    <div class="dash-card">
      <div class="dash-card-title">By Primary Sector</div>
      ${barChart(count(d, 'sector'), 'blue')}
    </div>

    <div class="dash-card">
      <div class="dash-card-title">By Investment Type</div>
      ${barChart(count(d, 'investment_type'), 'orange')}
    </div>

    <div class="dash-card">
      <div class="dash-card-title">By Climate Hazard</div>
      ${barChart(count(d, 'hazard_consequence'), 'red')}
    </div>

    <div class="dash-card">
      <div class="dash-card-title">By Assessment Type</div>
      ${barChart(count(d, 'assessment_type').filter(([k]) => k !== 'n/a'), 'purple')}
    </div>
  `;
}

/* =====================================================
   PAGINATION
   ===================================================== */
function renderPagination(el, type) {
  const total = state.filtered.length;
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) { el.innerHTML = ''; return; }

  const p = state.page;
  let html = '';

  html += `<button class="pg-btn" ${p===1?'disabled':''} data-pg="${p-1}">‹ Prev</button>`;

  const range = getPageRange(p, pages);
  let prev = null;
  range.forEach(n => {
    if (prev !== null && n - prev > 1) html += `<span class="pg-info">…</span>`;
    html += `<button class="pg-btn ${n===p?'active':''}" data-pg="${n}">${n}</button>`;
    prev = n;
  });

  html += `<button class="pg-btn" ${p===pages?'disabled':''} data-pg="${p+1}">Next ›</button>`;
  html += `<span class="pg-info">${((p-1)*PAGE_SIZE+1).toLocaleString()}–${Math.min(p*PAGE_SIZE, total).toLocaleString()} / ${total.toLocaleString()}</span>`;

  el.innerHTML = html;
  el.querySelectorAll('.pg-btn[data-pg]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.page = parseInt(btn.dataset.pg, 10);
      if (type === 'table') renderTable();
      else renderCards();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function getPageRange(current, total) {
  const delta = 2;
  const range = new Set([1, total]);
  for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) range.add(i);
  return [...range].sort((a, b) => a - b);
}

/* =====================================================
   MODAL
   ===================================================== */
function openModal(id) {
  const d = state.data.find(r => r.unique_id === id);
  if (!d) return;

  els.modalId.textContent    = d.unique_id;
  els.modalTitle.textContent = d.investment;

  const row = (label, value) => {
    if (!value || value === 'n/a' || value === 'N/A') return '';
    return `<div class="modal-row">
      <div class="modal-row-label">${label}</div>
      <div class="modal-row-value">${esc(value)}</div>
    </div>`;
  };

  els.modalBody.innerHTML = `
    <!-- Classification -->
    <div class="modal-section">
      <div class="modal-section-title">Classification</div>
      ${row('Theme', d.theme)}
      ${row('Primary Sector', d.sector)}
      ${row('Sub-sector', d.sub_sector)}
      ${row('Secondary Sector(s)', d.secondary_sector)}
      <div class="modal-row">
        <div class="modal-row-label">Investment Type</div>
        <div class="modal-row-value">${typeBadge(d.investment_type)}</div>
      </div>
      <div class="modal-row">
        <div class="modal-row-label">Resilience Solution</div>
        <div class="modal-row-value">${ynBadge(d.climate_resilience_solution, 'solution')}</div>
      </div>
    </div>

    <!-- Substantial Contribution -->
    <div class="modal-section">
      <div class="modal-section-title">Substantial Contribution</div>
      ${d.output_substantial_contribution && d.output_substantial_contribution !== 'n/a'
        ? `<div class="modal-highlight"><strong>Output:</strong> ${esc(d.output_substantial_contribution)}</div>` : ''}
      ${d.climate_resilience_outcome && d.climate_resilience_outcome !== 'n/a'
        ? `<div class="modal-highlight"><strong>Outcome:</strong> ${esc(d.climate_resilience_outcome)}</div>` : ''}
      ${row('Screening Criteria', d.screening_criteria)}
      ${row('Assessment Type', d.assessment_type)}
      ${row('Means of Testing', d.means_of_testing)}
      ${row('Eligibility Criteria Type', d.eligibility_criteria_type)}
      <div class="modal-row">
        <div class="modal-row-label">SC Regardless of Context</div>
        <div class="modal-row-value">${ynBadge(d.sc_regardless_context, 'solution')}</div>
      </div>
    </div>

    <!-- Hazard & Impact -->
    <div class="modal-section">
      <div class="modal-section-title">Hazard &amp; Impact</div>
      ${row('Climate Hazard Consequence', d.hazard_consequence)}
      ${row('Environmental/Social/Economic Impact', d.impact)}
    </div>

    <!-- Risk & DNSH -->
    <div class="modal-section">
      <div class="modal-section-title">Risk &amp; Do No Significant Harm</div>
      <div class="modal-row">
        <div class="modal-row-label">Maladaptation Risk</div>
        <div class="modal-row-value">${ynBadge(d.maladaptation_risk, 'risk')}</div>
      </div>
      ${row('DNSH to Mitigation', d.dnsh_mitigation)}
      ${row('DNSH to Other E&S', d.dnsh_other)}
    </div>

    ${d.references && d.references !== 'n/a' ? `
    <div class="modal-section">
      <div class="modal-section-title">References</div>
      <div class="modal-row-value" style="font-size:.82rem;color:var(--gray-600)">${esc(d.references)}</div>
    </div>` : ''}
  `;

  els.modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Rebind close button fresh every open to guarantee it works
  const closeBtn = document.getElementById('modalClose');
  if (closeBtn) {
    closeBtn.onclick = null;
    closeBtn.onclick = closeModal;
  }
}

function closeModal() {
  els.modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

/* =====================================================
   BADGES
   ===================================================== */
function typeBadge(type) {
  const map = {
    'Adapting Measure':  'badge-adapting',
    'Adapted Activity':  'badge-adapted',
    'Enabling Measure':  'badge-enabling-m',
    'Enabling Activity': 'badge-enabling-a',
  };
  return `<span class="badge ${map[type] || 'badge-no'}">${esc(type || 'n/a')}</span>`;
}

function ynBadge(val, context) {
  if (val === 'Y') {
    const cls = context === 'risk' ? 'badge-risk' : 'badge-yes';
    return `<span class="badge ${cls}">Yes</span>`;
  }
  if (val === 'N') return `<span class="badge badge-no">No</span>`;
  return `<span class="badge badge-no">${esc(val || 'n/a')}</span>`;
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* =====================================================
   FILTER CHIPS
   ===================================================== */
const FILTER_LABELS = {
  search:                     'Search',
  theme:                      'Theme',
  sector:                     'Sector',
  sub_sector:                 'Sub-sector',
  investment_type:            'Type',
  hazard_consequence:         'Hazard',
  climate_resilience_solution:'CRS',
  assessment_type:            'Assessment',
  maladaptation_risk:         'Maladaptation Risk',
};

function updateChips() {
  const chips = Object.entries(state.filters)
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `
      <span class="chip">
        <b>${FILTER_LABELS[k] || k}:</b>&nbsp;${esc(v === 'Y' ? 'Yes' : v === 'N' ? 'No' : v)}
        <span class="chip-remove" data-key="${k}" title="Remove filter">×</span>
      </span>
    `).join('');

  els.filterChips.innerHTML = chips;
  els.filterChips.querySelectorAll('.chip-remove').forEach(btn => {
    btn.addEventListener('click', () => clearFilter(btn.dataset.key));
  });
}

function clearFilter(key) {
  state.filters[key] = '';
  // Reset the corresponding DOM element
  const elMap = {
    search: els.searchInput,
    theme: els.themeFilter,
    sector: els.sectorFilter,
    sub_sector: els.subSectorFilter,
    investment_type: els.typeFilter,
    hazard_consequence: els.hazardFilter,
    climate_resilience_solution: els.solutionFilter,
    assessment_type: els.assessmentFilter,
    maladaptation_risk: els.maladaptFilter,
  };
  if (elMap[key]) elMap[key].value = '';
  applyFilters();
}

/* =====================================================
   SIDEBAR SUMMARY
   ===================================================== */
function updateSidebarSummary() {
  const d = state.filtered;
  if (!d.length) { els.sidebarSummary.innerHTML = ''; return; }

  const solutions = d.filter(r => r.climate_resilience_solution === 'Y').length;
  const types = [...new Set(d.map(r => r.investment_type))];
  const hazards = [...new Set(d.map(r => r.hazard_consequence))];

  els.sidebarSummary.innerHTML = `
    <strong>${d.length.toLocaleString()}</strong> investments matched<br>
    <strong>${solutions}</strong> resilience solutions<br>
    <strong>${types.length}</strong> investment type${types.length !== 1 ? 's' : ''}<br>
    <strong>${hazards.length}</strong> climate hazard${hazards.length !== 1 ? 's' : ''}
  `;
}

/* =====================================================
   CSV EXPORT
   ===================================================== */
function exportCsv() {
  const cols = [
    ['unique_id',                     'Unique ID'],
    ['theme',                         'Theme'],
    ['sector',                        'Sector'],
    ['sub_sector',                    'Sub-sector'],
    ['secondary_sector',              'Secondary Sector'],
    ['investment',                    'Investment'],
    ['investment_type',               'Investment Type'],
    ['climate_resilience_solution',   'Climate Resilience Solution'],
    ['output_substantial_contribution','Output Substantial Contribution'],
    ['screening_criteria',            'Interim Screening Criteria'],
    ['assessment_type',               'Assessment Type'],
    ['means_of_testing',              'Means of Testing'],
    ['dnsh_mitigation',               'DNSH to Mitigation'],
    ['dnsh_other',                    'DNSH to Other E&S'],
    ['hazard_consequence',            'Climate Hazard Consequence'],
    ['impact',                        'Impact'],
    ['climate_resilience_outcome',    'Climate Resilience Outcome'],
    ['sc_regardless_context',         'SC Regardless of Context'],
    ['maladaptation_risk',            'Maladaptation Risk'],
    ['eligibility_criteria_type',     'Eligibility Criteria Type'],
    ['references',                    'References'],
  ];

  const csvRow = vals => vals.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',');
  const header = csvRow(cols.map(([, label]) => label));
  const rows   = state.filtered.map(d => csvRow(cols.map(([key]) => d[key] || '')));

  const csv  = [header, ...rows].join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `CBRT_Eligible_Investments_${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* =====================================================
   EVENT BINDING
   ===================================================== */
function bindEvents() {
  // Search (debounced)
  let debounceTimer;
  els.searchInput.addEventListener('input', e => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.filters.search = e.target.value;
      applyFilters();
    }, 250);
  });

  // Dropdowns
  const dropdowns = [
    [els.themeFilter,       'theme'],
    [els.sectorFilter,      'sector'],
    [els.subSectorFilter,   'sub_sector'],
    [els.typeFilter,        'investment_type'],
    [els.hazardFilter,      'hazard_consequence'],
    [els.solutionFilter,    'climate_resilience_solution'],
    [els.assessmentFilter,  'assessment_type'],
    [els.maladaptFilter,    'maladaptation_risk'],
  ];
  dropdowns.forEach(([el, key]) => {
    el.addEventListener('change', () => {
      state.filters[key] = el.value;
      applyFilters();
    });
  });

  // Clear all
  els.clearAllBtn.addEventListener('click', () => {
    Object.keys(state.filters).forEach(k => state.filters[k] = '');
    els.searchInput.value = '';
    dropdowns.forEach(([el]) => el.value = '');
    applyFilters();
  });

  // Export
  els.exportCsvBtn.addEventListener('click', exportCsv);

  // View toggle
  els.viewTableBtn.addEventListener('click', () => switchView('table'));
  els.viewCardBtn .addEventListener('click', () => switchView('card'));
  els.viewDashBtn .addEventListener('click', () => switchView('dash'));

  // Table sort
  document.querySelectorAll('.data-table th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (state.sortCol === col) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortCol = col;
        state.sortDir = 'asc';
      }
      document.querySelectorAll('.data-table th.sortable').forEach(t => {
        t.classList.remove('sort-asc', 'sort-desc');
      });
      th.classList.add(state.sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
      applyFilters();
    });
  });

  // Modal close — event delegation covers the button, backdrop, and Escape
  document.addEventListener('click', e => {
    if (e.target.closest('#modalClose')) { closeModal(); return; }
    if (e.target === els.modalOverlay)    { closeModal(); return; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}

function switchView(view) {
  state.view = view;
  state.page = 1;

  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.btn-view').forEach(b => b.classList.remove('active'));

  if (view === 'table') {
    $('tableView').classList.add('active');
    els.viewTableBtn.classList.add('active');
    renderTable();
  } else if (view === 'card') {
    $('cardView').classList.add('active');
    els.viewCardBtn.classList.add('active');
    renderCards();
  } else {
    $('dashView').classList.add('active');
    els.viewDashBtn.classList.add('active');
    renderDashboard();
  }
}

/* =====================================================
   BOOT
   ===================================================== */
window.closeModal = closeModal;   // global fallback for onclick attribute
document.addEventListener('DOMContentLoaded', init);
