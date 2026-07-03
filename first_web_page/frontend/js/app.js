// ===========================================================================
// js/app.js
// ---------------------------------------------------------------------------
// This is the ONLY file with logic in it on the frontend. It talks to our
// backend API (server.js + routes/items.js) using fetch(), and updates the
// page based on what comes back. It never stores real data itself - the
// backend + database is the single source of truth.
//
// The file is organised top to bottom in the order things actually happen:
//   1) Constant lists (categories)
//   2) Small state variables this file needs to remember
//   3) Setup functions (populate dropdowns)
//   4) Tab switching (lost/found, browse lost/found)
//   5) Photo preview
//   6) Submitting a report
//   7) Loading + rendering the browse list
//   8) Kicking everything off when the page loads
// ===========================================================================

const CATEGORIES = [
  'Mobile Phone', 'Wallet / Purse', 'Bag / Backpack',
  'Documents (ID / Certificates)', 'Jewelry', 'Keys',
  'Electronics (Laptop / Camera)', 'Pet Animal', 'Other'
];

// Filled in once we fetch it from the backend (see loadStatesDistricts()).
let STATES_DISTRICTS = {};

// Small bits of "current UI state" this file needs to remember between events.
let currentReportType = 'lost';   // which form tab is active: 'lost' or 'found'
let currentBrowseType = 'lost';   // which browse tab is active: 'lost' or 'found'
let selectedPhotoFile = null;     // the File object chosen in the report form

// ---------------------------------------------------------------------------
// Small escaping helper: we build some HTML from text the user typed
// (like their description). Escaping stops that text from being treated
// as HTML, which is how you accidentally let people inject scripts (XSS).
// ---------------------------------------------------------------------------
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

// ===========================================================================
// 1) SETUP: populate all the dropdowns from shared data
// ===========================================================================

async function loadStatesDistricts() {
  const response = await fetch('/api/states-districts');
  STATES_DISTRICTS = await response.json();

  // Fill every state dropdown on the page (report form + browse filter)
  document.querySelectorAll('.state-select-target').forEach(fillStateOptions);
  fillStateOptions(document.getElementById('state'));
  fillStateOptions(document.getElementById('filter-state'), true);
}

function fillStateOptions(selectEl, includeAllOption) {
  const placeholder = includeAllOption
    ? '<option value="">All states</option>'
    : '<option value="">Select state</option>';
  selectEl.innerHTML = placeholder +
    Object.keys(STATES_DISTRICTS).map(s => `<option value="${s}">${s}</option>`).join('');
}

function fillDistrictOptions(selectEl, stateName, includeAllOption) {
  const districts = STATES_DISTRICTS[stateName] || [];
  const placeholder = includeAllOption
    ? '<option value="">All districts</option>'
    : '<option value="">Select district</option>';
  selectEl.innerHTML = placeholder + districts.map(d => `<option value="${d}">${d}</option>`).join('');
}

function fillCategoryOptions(selectEl, includeAllOption) {
  const placeholder = includeAllOption
    ? '<option value="">All categories</option>'
    : '<option value="">Select category</option>';
  selectEl.innerHTML = placeholder + CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
}

// ===========================================================================
// 2) TABS: switching between "Report Lost" / "Report Found",
//    and between "Browse Lost" / "Browse Found"
// ===========================================================================

function setReportType(type) {
  currentReportType = type;
  document.getElementById('item-type').value = type;

  document.getElementById('tab-lost').classList.toggle('active', type === 'lost');
  document.getElementById('tab-found').classList.toggle('active', type === 'found');

  const submitBtn = document.getElementById('submit-btn');
  const stateLabel = document.getElementById('state-label');
  if (type === 'lost') {
    submitBtn.textContent = 'Submit lost report';
    submitBtn.className = 'btn btn-brick';
    stateLabel.textContent = 'State (where it was lost)';
  } else {
    submitBtn.textContent = 'Submit found report';
    submitBtn.className = 'btn btn-teal';
    stateLabel.textContent = 'State (where it was found)';
  }

  document.getElementById('result-panel').classList.remove('show');
}

function setBrowseType(type) {
  currentBrowseType = type;
  document.getElementById('btab-lost').classList.toggle('active', type === 'lost');
  document.getElementById('btab-found').classList.toggle('active', type === 'found');
  loadAndRenderCards();
}

// ===========================================================================
// 3) PHOTO PREVIEW
// ===========================================================================

function handlePhotoChosen(file) {
  selectedPhotoFile = file;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = e => {
    document.querySelector('#photo-drop .photo-preview').innerHTML =
      `<img src="${e.target.result}" alt="Selected photo preview">`;
    document.querySelector('#photo-drop .photo-label').textContent = 'Photo attached — click to change';
  };
  reader.readAsDataURL(file);
}

// ===========================================================================
// 4) SUBMITTING A REPORT
// ===========================================================================

async function submitReport(event) {
  event.preventDefault(); // stop the browser's default "reload the page" form behaviour

  const errorEl = document.getElementById('form-error');
  errorEl.textContent = '';

  // FormData lets us send text fields AND a file together in one request -
  // this is required because we're uploading a photo (multipart/form-data).
  const formData = new FormData();
  formData.append('type', currentReportType);
  formData.append('category', document.getElementById('category').value);
  formData.append('state', document.getElementById('state').value);
  formData.append('district', document.getElementById('district').value);
  formData.append('description', document.getElementById('description').value);
  formData.append('reporterName', document.getElementById('reporter-name').value);
  formData.append('contactNumber', document.getElementById('contact-number').value);
  if (selectedPhotoFile) {
    formData.append('photo', selectedPhotoFile);
  }

  try {
    const response = await fetch('/api/items', { method: 'POST', body: formData });
    const data = await response.json();

    if (!response.ok) {
      errorEl.textContent = data.error || 'Something went wrong. Please check your details.';
      return;
    }

    showResultPanel(data);
    resetReportForm();
    loadAndRenderCards(); // refresh the browse grid so the new report shows up

  } catch (err) {
    console.error(err);
    errorEl.textContent = 'Could not reach the server. Is the backend running?';
  }
}

function showResultPanel(data) {
  const panel = document.getElementById('result-panel');

  if (data.matched) {
    const otherLabel = data.matchedItem.type === 'found' ? 'found' : 'lost';
    panel.className = 'result-panel match show';
    panel.innerHTML = `
      <h3>It's a match — a ${otherLabel} report lines up with yours</h3>
      <p>Same category, same state and district. Contact details are now visible below.</p>
      <div class="match-item">
        <div class="cat mono">${escapeHtml(data.matchedItem.category)} · ${escapeHtml(data.matchedItem.district)}, ${escapeHtml(data.matchedItem.state)}</div>
        <div>${escapeHtml(data.matchedItem.description) || 'No description given'}</div>
        <div>Reported by <strong>${escapeHtml(data.matchedItem.reporterName)}</strong></div>
        <div class="contact">${escapeHtml(data.matchedItem.contactNumber)}</div>
      </div>
    `;
  } else {
    panel.className = 'result-panel nomatch show';
    const oppositeLabel = data.yourItem.type === 'lost' ? 'found' : 'lost';
    panel.innerHTML = `
      <h3>Report filed — no match yet</h3>
      <p>Your report is now in the registry. If a matching ${oppositeLabel} report comes in for the same category, state and district, contact details will be exchanged automatically.</p>
      <span class="ticket-id mono">${escapeHtml(data.yourItem.ticketId)}</span>
    `;
  }
}

function resetReportForm() {
  document.getElementById('report-form').reset();
  document.querySelector('#photo-drop .photo-preview').innerHTML = '';
  document.querySelector('#photo-drop .photo-label').textContent = 'Click to upload a photo';
  selectedPhotoFile = null;
  fillDistrictOptions(document.getElementById('district'), '');
}

// ===========================================================================
// 5) BROWSE: loading reports from the backend and rendering them as cards
// ===========================================================================

async function loadAndRenderCards() {
  const container = document.getElementById('cards-container');
  const emptyNote = document.getElementById('empty-note');
  const loadingNote = document.getElementById('loading-note');

  container.innerHTML = '';
  emptyNote.style.display = 'none';
  loadingNote.style.display = 'block';

  const params = new URLSearchParams({ type: currentBrowseType });
  const category = document.getElementById('filter-category').value;
  const state = document.getElementById('filter-state').value;
  const district = document.getElementById('filter-district').value;
  const search = document.getElementById('filter-search').value;
  if (category) params.append('category', category);
  if (state) params.append('state', state);
  if (district) params.append('district', district);
  if (search) params.append('search', search);

  try {
    const response = await fetch(`/api/items?${params.toString()}`);
    const items = await response.json();

    loadingNote.style.display = 'none';

    if (items.length === 0) {
      emptyNote.style.display = 'block';
      return;
    }

    container.innerHTML = items.map(renderCard).join('');

  } catch (err) {
    console.error(err);
    loadingNote.textContent = 'Could not reach the server. Is the backend running?';
  }
}

//------it's my made change

async function loadStats() {
  try {
    const response = await fetch('/api/stats');
    const stats = await response.json();
    animateCount('stat-lost', stats.lost);
    animateCount('stat-found', stats.found);
    animateCount('stat-matched', stats.matched);
  } catch (err) {
    console.error('Could not load stats:', err);
  }
}

function animateCount(elementId, target) {
  const el = document.getElementById(elementId);
  const duration = 700;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    el.textContent = Math.round(target * progress);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function renderCard(item) {
  const photoHtml = item.photoUrl
    ? `<img class="card-photo" src="${item.photoUrl}" alt="${escapeHtml(item.category)}">`
    : '';

  const contactHtml = item.matched
    ? `Matched — ${escapeHtml(item.contactNumber)}`
    : 'Hidden — revealed automatically on a match';

  return `
    <div class="card ${item.type}">
      <div class="strip"></div>
      <span class="ticket-tag mono">${escapeHtml(item.ticketId)}</span>
      ${photoHtml}
      <div class="card-body">
        <div class="cat">${escapeHtml(item.category)}</div>
        <h4>${escapeHtml(item.district)}, ${escapeHtml(item.state)}</h4>
        <div class="desc">${escapeHtml(item.description) || 'No description given'}</div>
        <div class="contact-line ${item.matched ? 'revealed' : ''}">${contactHtml}</div>
      </div>
    </div>
  `;
}

// ===========================================================================
// 6) WIRE UP EVENT LISTENERS AND KICK THINGS OFF
// ===========================================================================

document.addEventListener('DOMContentLoaded', async () => {
  // Fill in dropdowns that don't depend on backend data
  fillCategoryOptions(document.getElementById('category'));
  fillCategoryOptions(document.getElementById('filter-category'), true);

  // Fetch shared state/district data from the backend, then fill those dropdowns
  await loadStatesDistricts();

  // Report form: tabs
  document.getElementById('tab-lost').addEventListener('click', () => setReportType('lost'));
  document.getElementById('tab-found').addEventListener('click', () => setReportType('found'));
  document.getElementById('hero-lost-btn').addEventListener('click', () => {
    setReportType('lost');
    document.getElementById('report').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('hero-found-btn').addEventListener('click', () => {
    setReportType('found');
    document.getElementById('report').scrollIntoView({ behavior: 'smooth' });
  });

  // Report form: state -> district cascading dropdown
  document.getElementById('state').addEventListener('change', (e) => {
    fillDistrictOptions(document.getElementById('district'), e.target.value);
  });

  // Report form: photo picker
  document.getElementById('photo-drop').addEventListener('click', () => {
    document.getElementById('photo-input').click();
  });
  document.getElementById('photo-input').addEventListener('change', (e) => {
    handlePhotoChosen(e.target.files[0]);
  });

  // Report form: submit
  document.getElementById('report-form').addEventListener('submit', submitReport);

  // Browse: tabs
  document.getElementById('btab-lost').addEventListener('click', () => setBrowseType('lost'));
  document.getElementById('btab-found').addEventListener('click', () => setBrowseType('found'));

  // Browse: filters (state -> district cascading dropdown too)
  document.getElementById('filter-state').addEventListener('change', (e) => {
    fillDistrictOptions(document.getElementById('filter-district'), e.target.value, true);
    loadAndRenderCards();
  });
  ['filter-category', 'filter-district'].forEach(id => {
    document.getElementById(id).addEventListener('change', loadAndRenderCards);
  });
  document.getElementById('filter-search').addEventListener('input', loadAndRenderCards);

  // Initial paint
  document.getElementById('filter-district').innerHTML = '<option value="">All districts</option>';
  loadAndRenderCards();
  loadStats();
});
