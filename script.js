/*
  Vanilla JS Weather App using Open-Meteo
  - Uses fetch + async/await
  - Demonstrates callbacks and higher-order functions
  - Uses map/filter for data transformation
*/

const DOM = {
  searchInput: document.getElementById('search-input'),
  searchBtn: document.getElementById('search-btn'),
  geoBtn: document.getElementById('geo-btn'),
  suggestions: document.getElementById('suggestions'),
  status: document.getElementById('status'),
  currentSection: document.getElementById('current'),
  currentContent: document.getElementById('current-content'),
  dailySection: document.getElementById('daily'),
  dailyList: document.getElementById('daily-list'),
};

// state for suggestions navigation
let suggestionItems = [];
let activeSuggestion = -1;

// ---------- Utility: status and helpers ----------
function setStatus(msg, isError = false) {
  // Defensive: if status element is missing, log and skip DOM update
  if (!DOM.status) {
    // keep a console fallback so developers see status
    if (isError) console.error(msg); else console.log(msg);
    return;
  }
  DOM.status.textContent = msg;
  DOM.status.style.color = isError ? '#ffb4b4' : '';
}

function showSections(show = true) {
  if (show) {
    DOM.currentSection.classList.remove('hidden');
    DOM.dailySection.classList.remove('hidden');
  } else {
    DOM.currentSection.classList.add('hidden');
    DOM.dailySection.classList.add('hidden');
  }
}

// Higher-order: returns a formatter for temperature units
function createTempFormatter(unit = 'C') {
  return function formatTemp(val) {
    if (unit === 'F') return `${Math.round(val * 9/5 + 32)}°F`;
    return `${Math.round(val)}°C`;
  };
}

// Callback-based fetch helper (demonstrates callbacks alongside async functions)
function fetchWithCallback(url, cb) {
  fetch(url)
    .then(res => {
      if (!res.ok) throw new Error('Network response not OK');
      return res.json();
    })
    .then(data => cb(null, data))
    .catch(err => cb(err));
}

// Async fetch for convenience
async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  return res.json();
}

// Geocoding via Open-Meteo geocoding API
async function geocode(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const data = await fetchJson(url);
  return data.results || [];
}

// Higher-order: debounce helper
function debounce(fn, wait = 300) {
  let t = null;
  return function (...args) {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

// Render suggestion list
function renderSuggestions(results) {
  const ul = DOM.suggestions;
  ul.innerHTML = '';
  suggestionItems = [];
  activeSuggestion = -1;

  if (!results || !results.length) {
    ul.classList.add('hidden');
    return;
  }

  const nodes = results.map((r, idx) => {
    const li = document.createElement('li');
    li.className = 'suggestion-item';
    li.setAttribute('role', 'option');
    li.dataset.lat = r.latitude;
    li.dataset.lon = r.longitude;
    li.dataset.label = r.name;
    const country = r.country ? `, ${r.country}` : '';
    li.innerHTML = `<span class="label">${r.name}${country}</span><span class="sub">${r.admin1 || ''} ${r.admin2 || ''}</span>`;

    li.addEventListener('click', (e) => {
      DOM.searchInput.value = `${r.name}${country}`;
      ul.classList.add('hidden');
      runWithCoords(r.latitude, r.longitude, `${r.name}${country}`);
    });

    return li;
  });

  nodes.forEach(n => ul.appendChild(n));
  suggestionItems = Array.from(ul.querySelectorAll('.suggestion-item'));
  ul.classList.remove('hidden');
}

// Fetch suggestions and render (used by debounce)
const fetchAndRenderSuggestions = debounce(async (q) => {
  if (!q || q.length < 2) { DOM.suggestions.classList.add('hidden'); return; }
  try {
    const results = await geocode(q);
    renderSuggestions(results.slice(0, 5));
  } catch (err) {
    console.error('suggestion error', err);
    DOM.suggestions.classList.add('hidden');
  }
}, 300);

// Fetch forecast from Open-Meteo
async function fetchForecast(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relativehumidity_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&current_weather=true&timezone=auto`;
  return fetchJson(url);
}

// Transform daily arrays into objects (uses map and filter)
function normalizeDaily(daily) {
  // daily.time, daily.temperature_2m_max, daily.temperature_2m_min, daily.precipitation_sum
  const times = daily.time || [];
  const maxes = daily.temperature_2m_max || [];
  const mins = daily.temperature_2m_min || [];
  const prec = daily.precipitation_sum || [];

  return times.map((t, i) => ({
    date: t,
    max: maxes[i],
    min: mins[i],
    precip: prec[i],
  })).filter(item => !!item.date); // simple filter example
}

// Render functions
function renderCurrent(current, tz, formatter) {
  DOM.currentContent.innerHTML = '';
  const temp = current.temperature;
  const wind = current.windspeed;
  const weatherTime = current.time;

  const left = document.createElement('div');
  left.innerHTML = `<div class="current-temp">${formatter(temp)}</div><div class="current-details">As of ${weatherTime} (${tz})</div>`;

  const right = document.createElement('div');
  right.innerHTML = `<div class="current-details">Wind: ${Math.round(wind)} km/h</div><div class="current-details">Weather code: ${current.weathercode}</div>`;

  DOM.currentContent.appendChild(left);
  DOM.currentContent.appendChild(right);
}

function renderDaily(dailyArray, formatter) {
  DOM.dailyList.innerHTML = '';
  dailyArray.forEach(d => {
    const node = document.createElement('div');
    node.className = 'day';
    const date = new Date(d.date);
    const label = date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    node.innerHTML = `<h3>${label}</h3><div class="t">${formatter(d.max)} / ${formatter(d.min)}</div><div class="current-details">Precip: ${d.precip} mm</div>`;
    DOM.dailyList.appendChild(node);
  });
}

// Main flow: handle coordinates -> fetch -> render
async function runWithCoords(lat, lon, placeName) {
  try {
    showSections(false);
    setStatus(`Loading forecast for ${placeName || `${lat},${lon}`}...`);

    // Demonstrate fetchWithCallback in parallel with async call (for demo)
    const cbUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
    // We'll call callback helper to fetch a quick current-weather-only payload (not necessary but demonstrates callback usage)
    fetchWithCallback(cbUrl, (err, cbData) => {
      if (err) console.debug('callback fetch error', err);
      else console.debug('callback quick payload', cbData?.current_weather);
    });

    const data = await fetchForecast(lat, lon);

    // Use higher-order formatter (user could switch to 'F')
    const formatter = createTempFormatter('C');

    // Normalize daily using map/filter
    const daily = normalizeDaily(data.daily).slice(0, 7);

    // Render
    renderCurrent(data.current_weather, data.timezone, formatter);
    renderDaily(daily, formatter);

    setStatus(`Showing forecast for ${placeName || `${lat.toFixed(3)},${lon.toFixed(3)}`}`);
    showSections(true);
  } catch (err) {
    console.error(err);
    setStatus('Error fetching forecast — see console', true);
    showSections(false);
  }
}

// UI handlers
DOM.searchBtn.addEventListener('click', async () => {
  const q = DOM.searchInput.value.trim();
  if (!q) return setStatus('Please enter a city name', true);
  setStatus('Looking up location...');
  try {
    const results = await geocode(q);
    if (!results.length) return setStatus('No location found', true);
    // pick the first result; show choices would be an enhancement
    const r = results[0];
    await runWithCoords(r.latitude, r.longitude, `${r.name}${r.country ? ', ' + r.country : ''}`);
  } catch (err) {
    console.error(err);
    setStatus('Error during geocoding', true);
  }
});

DOM.geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return setStatus('Geolocation not supported', true);
  setStatus('Fetching your location...');
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude, longitude } = pos.coords;
    await runWithCoords(latitude, longitude, 'Your location');
  }, (err) => {
    console.error(err);
    setStatus('Unable to get location', true);
  });
});

// Optional: Enter key triggers search
DOM.searchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') DOM.searchBtn.click(); });

// Input suggestions: handle input and keyboard navigation
DOM.searchInput.addEventListener('input', (e) => {
  const q = e.target.value.trim();
  fetchAndRenderSuggestions(q);
});

DOM.searchInput.addEventListener('keydown', (e) => {
  const ul = DOM.suggestions;
  if (ul.classList.contains('hidden')) return;

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeSuggestion = Math.min(activeSuggestion + 1, suggestionItems.length - 1);
    updateSuggestionActive();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeSuggestion = Math.max(activeSuggestion - 1, 0);
    updateSuggestionActive();
  } else if (e.key === 'Enter') {
    if (activeSuggestion >= 0 && suggestionItems[activeSuggestion]) {
      const li = suggestionItems[activeSuggestion];
      li.click();
      e.preventDefault();
    }
  } else if (e.key === 'Escape') {
    ul.classList.add('hidden');
  }
});

function updateSuggestionActive() {
  suggestionItems.forEach((it, i) => {
    if (i === activeSuggestion) it.classList.add('active'); else it.classList.remove('active');
  });
  if (activeSuggestion >= 0 && suggestionItems[activeSuggestion]) {
    suggestionItems[activeSuggestion].scrollIntoView({ block: 'nearest' });
    DOM.searchInput.value = suggestionItems[activeSuggestion].dataset.label + (suggestionItems[activeSuggestion].dataset.label ? '' : '');
  }
}

// Hide suggestions when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) {
    DOM.suggestions.classList.add('hidden');
  }
});

// Initial hint
showSections(false);
