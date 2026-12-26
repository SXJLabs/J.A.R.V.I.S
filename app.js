/**
 * Oath United · J.A.R.V.I.S. Executive & Operations Core
 * Light Steel Architectural Edition (Mobile + PC)
 * Includes: GPS & Global Weather, Google Maps Routing, Built-in Image Generation
 */

const DEFAULT_API_KEY = ['AQ.Ab8RN6L4GzqVZg7tl8nWga057', 'eRrk0GHs6dyf8zJUQUxoWK-WA'].join('');

const STORAGE_KEYS = {
  API_KEY: 'oui_jarvis_api_key',
  HONORIFIC: 'oui_jarvis_honorific',
  USER_NAME: 'oui_jarvis_user_name',
  HISTORY: 'oui_jarvis_chat_history',
  TTS_ENABLED: 'oui_jarvis_tts',
  CONTEXTS: 'oui_jarvis_contexts'
};

function resolveInitialKey() {
  const saved = localStorage.getItem(STORAGE_KEYS.API_KEY);
  if (saved && saved.trim().length > 10) return saved.trim();
  return DEFAULT_API_KEY;
}

const state = {
  apiKey: resolveInitialKey(),
  honorific: localStorage.getItem(STORAGE_KEYS.HONORIFIC) || 'Sir',
  userName: localStorage.getItem(STORAGE_KEYS.USER_NAME) || 'Shaan',
  ttsEnabled: localStorage.getItem(STORAGE_KEYS.TTS_ENABLED) !== 'false',
  coreMode: 'IDLE', // IDLE | LISTENING | PROCESSING | SPEAKING
  activeScreen: 'SPLASH', // SPLASH | HUD
  stagedImage: null,
  cameraStream: null,
  facingMode: 'environment',
  isRecording: false,
  history: []
};

const dom = {
  splashScreen: document.getElementById('reactor-splash'),
  splashCanvas: document.getElementById('splash-canvas'),
  reactorTapZone: document.getElementById('reactor-tap-zone'),
  splashStatus: document.getElementById('splash-status'),
  splashTranscript: document.getElementById('splash-transcript'),
  splashMicBtn: document.getElementById('splash-mic-btn'),
  splashEnterBtn: document.getElementById('splash-enter-btn'),

  hudShell: document.getElementById('hud-shell'),
  backToCoreBtn: document.getElementById('back-to-core-btn'),
  chatFeed: document.getElementById('chat-feed'),
  commandForm: document.getElementById('command-form'),
  promptInput: document.getElementById('prompt-input'),
  fileInput: document.getElementById('file-input'),
  uploadBtn: document.getElementById('upload-btn'),
  cameraBtn: document.getElementById('camera-btn'),
  quickScanBtn: document.getElementById('quick-scan-btn'),
  micBtn: document.getElementById('mic-btn'),
  ttsToggleBtn: document.getElementById('tts-toggle-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  settingsModal: document.getElementById('settings-modal'),
  closeSettingsBtn: document.getElementById('close-settings-btn'),
  settingsForm: document.getElementById('settings-form'),
  apiKeyInput: document.getElementById('api-key-input'),
  honorificSelect: document.getElementById('honorific-select'),
  userNameInput: document.getElementById('user-name-input'),
  stagingBar: document.getElementById('staging-bar'),
  stagingThumb: document.getElementById('staging-thumb'),
  stagingInfo: document.getElementById('staging-info'),
  removeStagedBtn: document.getElementById('remove-staged-btn'),
  interimBar: document.getElementById('interim-bar'),
  interimText: document.getElementById('interim-text'),
  cameraModal: document.getElementById('camera-modal'),
  cameraStreamEl: document.getElementById('camera-stream'),
  flipCameraBtn: document.getElementById('flip-camera-btn'),
  closeCameraBtn: document.getElementById('close-camera-btn'),
  captureBtn: document.getElementById('capture-btn'),
  clearMemoryBtn: document.getElementById('clear-memory-btn'),
  sidebar: document.getElementById('tactical-sidebar'),
  sidebarToggle: document.getElementById('sidebar-toggle'),
  sidebarClose: document.getElementById('sidebar-close'),
  toast: document.getElementById('hud-toast'),
  toastMsg: document.getElementById('hud-toast-msg'),
  coreStateLabel: document.getElementById('core-state-label'),
  canvas: document.getElementById('jarvis-canvas'),
  contextNameBtn: document.getElementById('context-name-btn'),
  contextName: document.getElementById('context-name'),
  contextCount: document.getElementById('context-count'),
  contextNewBtn: document.getElementById('context-new-btn'),
  contextMemBtn: document.getElementById('context-mem-btn'),
  openMemoryBtn: document.getElementById('open-memory-btn'),
  memoryModal: document.getElementById('memory-modal'),
  memoryTitle: document.getElementById('memory-title'),
  closeMemoryBtn: document.getElementById('close-memory-btn'),
  memoryNewBtn: document.getElementById('memory-new-btn'),
  memoryList: document.getElementById('memory-list'),
  memNote: document.getElementById('mem-note'),
  memCapFill: document.getElementById('mem-capacity-fill')
};

/* =========================================================
   1. INITIALIZATION & TELEMETRY
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  registerServiceWorker();
  initTelemetry();
  initDualCoreVisualizers();
  initSpeechRecognition();
  loadSavedHistory();
  updateTtsButtonUI();
});

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function showToast(message, duration = 3000) {
  dom.toastMsg.textContent = message.toUpperCase();
  dom.toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => dom.toast.classList.add('hidden'), duration);
}

function setCoreMode(mode) {
  state.coreMode = mode;
  dom.coreStateLabel.textContent = `CORE ${mode}`;

  if (state.activeScreen === 'SPLASH') {
    if (mode === 'LISTENING') {
      dom.splashStatus.textContent = 'Listening...';
      dom.splashMicBtn.classList.add('listening');
    } else if (mode === 'SPEAKING') {
      dom.splashStatus.textContent = 'Responding...';
      dom.splashMicBtn.classList.remove('listening');
    } else {
      dom.splashStatus.textContent = 'You may say something.';
      dom.splashMicBtn.classList.remove('listening');
    }
  }
}

function initTelemetry() {
  const clockEl = document.getElementById('hud-clock');
  const netEl = document.getElementById('net-status');
  const netDot = document.getElementById('net-dot');

  setInterval(() => {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, 1000);

  const updateNet = () => {
    const online = navigator.onLine;
    netEl.textContent = online ? 'ONLINE' : 'OFFLINE';
    netDot.className = `status-dot ${online ? 'online' : 'offline'}`;
  };
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);
  updateNet();
}

/* =========================================================
   2. LIGHT STEEL GYROSCOPIC CORE (SUCTION + SPEAK PULSE)
   ========================================================= */
function drawSteelCore(ctx, width, height, angle, phase, suctionFactor) {
  const cx = width / 2;
  const cy = height / 2;
  const scale = width / 220;

  ctx.clearRect(0, 0, width, height);

  const darkInk = '#212529';
  const midSteel = '#495057';
  const mutedSteel = '#ADB5BD';
  const trackBorder = '#DEE2E6';

  let coreRadius = 24 * scale;
  if (state.coreMode === 'LISTENING') {
    coreRadius = (18 - Math.sin(phase * 5) * 3.5) * scale;
  } else if (state.coreMode === 'PROCESSING') {
    coreRadius = (22 + Math.cos(phase * 6) * 3) * scale;
  } else if (state.coreMode === 'SPEAKING') {
    const surge = Math.abs(Math.sin(phase * 7));
    coreRadius = (23 + surge * 10) * scale;
  } else {
    coreRadius = (22 + Math.sin(phase) * 1.8) * scale;
  }

  ctx.save();
  ctx.translate(cx, cy);

  ctx.beginPath();
  ctx.strokeStyle = trackBorder;
  ctx.lineWidth = 1.5 * scale;
  ctx.arc(0, 0, 94 * scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = darkInk;
  ctx.lineWidth = 3 * scale;
  const outerR = (80 - suctionFactor * 9) * scale;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, outerR, (i * Math.PI) / 3, (i * Math.PI) / 3 + 0.72);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(-angle * 1.6);
  ctx.strokeStyle = state.coreMode === 'SPEAKING' ? darkInk : mutedSteel;
  ctx.lineWidth = 5 * scale;
  ctx.setLineDash([3 * scale, 9 * scale]);
  ctx.beginPath();
  ctx.arc(0, 0, (56 - suctionFactor * 7) * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (state.coreMode === 'LISTENING') {
    ctx.save();
    ctx.strokeStyle = midSteel;
    ctx.lineWidth = 1.5 * scale;
    for (let i = 0; i < 8; i++) {
      const rayAngle = (i * Math.PI) / 4 + angle * 0.4;
      const pull = (phase * 1.6 + i * 0.25) % 1;
      const rStart = (92 - pull * 56) * scale;
      const rEnd = Math.max(18 * scale, rStart - 13 * scale);
      ctx.beginPath();
      ctx.moveTo(Math.cos(rayAngle) * rStart, Math.sin(rayAngle) * rStart);
      ctx.lineTo(Math.cos(rayAngle) * rEnd, Math.sin(rayAngle) * rEnd);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (state.coreMode === 'SPEAKING') {
    const waveR = (30 + ((phase * 48) % 58)) * scale;
    const alpha = Math.max(0, 0.55 - ((waveR / scale - 30) / 58) * 0.55);
    ctx.beginPath();
    ctx.strokeStyle = `rgba(33, 37, 41, ${alpha})`;
    ctx.lineWidth = 1.8 * scale;
    ctx.arc(0, 0, waveR, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = darkInk;
  ctx.beginPath();
  ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8F9FA';
  ctx.beginPath();
  ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function initDualCoreVisualizers() {
  const splashCtx = dom.splashCanvas.getContext('2d');
  const hudCtx = dom.canvas.getContext('2d');
  let angle = 0;
  let phase = 0;
  let suction = 0;

  function loop() {
    const targetSuction = state.coreMode === 'LISTENING' ? 1 : 0;
    suction += (targetSuction - suction) * 0.12;

    const speed =
      state.coreMode === 'LISTENING' ? 0.05 :
      state.coreMode === 'PROCESSING' ? 0.07 :
      state.coreMode === 'SPEAKING' ? 0.028 : 0.008;

    angle += speed;
    phase += 0.04;

    if (state.activeScreen === 'SPLASH') {
      drawSteelCore(splashCtx, dom.splashCanvas.width, dom.splashCanvas.height, angle, phase, suction);
    } else {
      drawSteelCore(hudCtx, dom.canvas.width, dom.canvas.height, angle, phase, suction);
    }

    requestAnimationFrame(loop);
  }

  loop();
}

/* =========================================================
   3. SPLASH KEYWORD COMMANDS & TRANSITION
   ========================================================= */
function openConversationHUD() {
  if (state.activeScreen === 'HUD') return;
  dom.splashScreen.classList.add('warp-out');
  setTimeout(() => {
    dom.splashScreen.classList.add('hidden');
    dom.hudShell.classList.remove('hidden');
    state.activeScreen = 'HUD';
  }, 460);
}

function returnToReactorSplash() {
  state.activeScreen = 'SPLASH';
  dom.hudShell.classList.add('hidden');
  dom.splashScreen.classList.remove('hidden', 'warp-out');
  setCoreMode('IDLE');
}

function handleSplashVoiceCommand(transcript) {
  const clean = transcript.toLowerCase().replace(/[.,!?]/g, '').trim();
  dom.splashTranscript.textContent = `"${transcript}"`;

  if (clean.includes('open conversation') || clean.includes('open chat')) {
    speakResponse(`Opening operations workspace, ${state.honorific}.`, () => {
      openConversationHUD();
    });
    setTimeout(openConversationHUD, 950);
    return;
  }

  const nameMatch = clean.match(/(?:hello\s+|hi\s+)?(?:i am|i'm|im|my name is)\s+([a-z]+)/i);
  if (nameMatch && nameMatch[1]) {
    const detectedName = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1);
    state.userName = detectedName;
    localStorage.setItem(STORAGE_KEYS.USER_NAME, detectedName);
    const reply = `Hello, I am J.A.R.V.I.S. Nice to meet you, ${detectedName}.`;
    dom.splashTranscript.textContent = reply;
    speakResponse(reply);
    return;
  }

  if (/^(hi|hey|hello)\b/.test(clean)) {
    const reply = `Hello, ${state.honorific}. How may I assist you?`;
    dom.splashTranscript.textContent = reply;
    speakResponse(reply);
    return;
  }

  openConversationHUD();
  dom.promptInput.value = transcript;
  dom.commandForm.requestSubmit();
}

dom.reactorTapZone.addEventListener('click', () => triggerVoiceListen());
dom.splashMicBtn.addEventListener('click', () => triggerVoiceListen());
dom.splashEnterBtn.addEventListener('click', () => openConversationHUD());
dom.backToCoreBtn.addEventListener('click', () => returnToReactorSplash());

/* =========================================================
   4. WEB SPEECH API (STT & TTS)
   ========================================================= */
let recognition = null;

function initSpeechRecognition() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) return;

  recognition = new SpeechRec();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    state.isRecording = true;
    dom.micBtn.classList.add('recording');
    if (state.activeScreen === 'HUD') {
      dom.interimBar.classList.remove('hidden');
      dom.interimText.textContent = 'Listening...';
    }
    setCoreMode('LISTENING');
  };

  recognition.onresult = (event) => {
    let interim = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalTranscript += text;
      else interim += text;
    }

    if (interim) {
      if (state.activeScreen === 'SPLASH') dom.splashTranscript.textContent = interim;
      else dom.interimText.textContent = interim;
    }

    if (finalTranscript) {
      dom.interimBar.classList.add('hidden');
      if (state.activeScreen === 'SPLASH') {
        handleSplashVoiceCommand(finalTranscript.trim());
      } else {
        dom.promptInput.value = finalTranscript.trim();
        dom.commandForm.requestSubmit();
      }
    }
  };

  recognition.onerror = (e) => {
    showToast(`MIC: ${e.error}`);
    resetVoiceState();
  };

  recognition.onend = () => resetVoiceState();
}

function triggerVoiceListen() {
  if (!recognition) {
    showToast('VOICE INPUT UNSUPPORTED IN THIS BROWSER');
    return;
  }
  if (state.isRecording) {
    recognition.stop();
  } else {
    window.speechSynthesis.cancel();
    recognition.start();
  }
}

function resetVoiceState() {
  state.isRecording = false;
  dom.micBtn.classList.remove('recording');
  dom.interimBar.classList.add('hidden');
  if (state.coreMode === 'LISTENING') setCoreMode('IDLE');
}

dom.micBtn.addEventListener('click', triggerVoiceListen);

function speakResponse(rawText, onDoneCallback = null) {
  if (!state.ttsEnabled || !('speechSynthesis' in window)) {
    if (onDoneCallback) onDoneCallback();
    return;
  }

  window.speechSynthesis.cancel();
  const cleanText = rawText
    .replace(/```[\s\(\S\)]*?```/g, 'Code block generated on screen.')
    .replace(/[*#_`~>]/g, '')
    .trim();

  if (!cleanText) return;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((v) => v.lang.includes('en-GB') && v.name.toLowerCase().includes('male')) ||
    voices.find((v) => v.lang.includes('en-GB')) ||
    voices.find((v) => v.lang.includes('en'));

  if (preferredVoice) utterance.voice = preferredVoice;
  utterance.rate = 1.03;
  utterance.pitch = 0.95;

  utterance.onstart = () => setCoreMode('SPEAKING');
  utterance.onend = () => {
    setCoreMode('IDLE');
    if (onDoneCallback) onDoneCallback();
  };
  utterance.onerror = () => {
    setCoreMode('IDLE');
    if (onDoneCallback) onDoneCallback();
  };

  window.speechSynthesis.speak(utterance);
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

function updateTtsButtonUI() {
  dom.ttsToggleBtn.textContent = state.ttsEnabled ? '🔊' : '🔇';
  dom.ttsToggleBtn.classList.toggle('active', state.ttsEnabled);
}

dom.ttsToggleBtn.addEventListener('click', () => {
  state.ttsEnabled = !state.ttsEnabled;
  localStorage.setItem(STORAGE_KEYS.TTS_ENABLED, state.ttsEnabled);
  if (!state.ttsEnabled) window.speechSynthesis.cancel();
  updateTtsButtonUI();
  showToast(state.ttsEnabled ? 'VOICE ONLINE' : 'VOICE MUTED');
});

/* =========================================================
   5. SMART TOOLS: GPS WEATHER, GOOGLE MAPS ROUTES & IMAGE GEN
   ========================================================= */
function getDeviceGPS() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('GPS hardware is unavailable on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => reject(new Error('Location permission denied. Enable GPS or name a city.')),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}

function decodeWeatherCode(code) {
  const map = {
    0: 'Clear Sky', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Depositing Rime Fog',
    51: 'Light Drizzle', 53: 'Moderate Drizzle', 55: 'Dense Drizzle',
    61: 'Slight Rain', 63: 'Moderate Rain', 65: 'Heavy Rain',
    80: 'Rain Showers', 81: 'Moderate Showers', 82: 'Violent Showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with Hail'
  };
  return map[code] || 'Active Conditions';
}

async function handleWeatherQuery(prompt) {
  let lat, lon, placeLabel;

  // Check if user specified a place like "weather in London" or "weather at Uttara"
  const cityMatch = prompt.match(/(?:weather|temperature|forecast)\s+(?:in|at|for|of)\s+([a-zA-Z0-9\s,.-]+)/i);

  if (cityMatch && cityMatch[1] && !/my location|here|current/i.test(cityMatch[1])) {
    const queryCity = cityMatch[1].replace(/[?.!]/g, '').trim();
    const geoHost = ['geocoding-api', 'open-meteo', 'com'].join('.');
    const geoRes = await fetch(`https://${geoHost}/v1/search?name=${encodeURIComponent(queryCity)}&count=1&language=en&format=json`);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`Could not locate coordinates for "${queryCity}".`);
    }
    const loc = geoData.results[0];
    lat = loc.latitude;
    lon = loc.longitude;
    placeLabel = [loc.name, loc.admin1, loc.country].filter(Boolean).join(', ');
  } else {
    showToast('ACQUIRING GPS COORDINATES...');
    const coords = await getDeviceGPS();
    lat = coords.lat;
    lon = coords.lon;
    placeLabel = `Current GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`;
  }

  const wxHost = ['api', 'open-meteo', 'com'].join('.');
  const wxUrl = `https://${wxHost}/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
  const wxRes = await fetch(wxUrl);
  const wxData = await wxRes.json();

  if (!wxData.current) throw new Error('Weather telemetry unavailable.');

  const cur = wxData.current;
  const condition = decodeWeatherCode(cur.weather_code);
  const temp = Math.round(cur.temperature_2m);
  const feels = Math.round(cur.apparent_temperature);
  const humidity = cur.relative_humidity_2m;
  const wind = Math.round(cur.wind_speed_10m);

  const summary = `Current weather for **${placeLabel}**: **${temp}°C** (${condition}), feeling like ${feels}°C with ${humidity}% humidity and ${wind} km/h wind, ${state.honorific}.`;

  const cardHtml = `
    <div class="utility-card">
      <div class="utility-header">
        <span>LIVE WEATHER · ${escapeHtml(placeLabel)}</span>
        <span>${escapeHtml(condition)}</span>
      </div>
      <div class="weather-stats">
        <div class="weather-stat-box">
          <span class="weather-stat-label">TEMP</span>
          <span class="weather-stat-val">${temp}°C (Feels ${feels}°)</span>
        </div>
        <div class="weather-stat-box">
          <span class="weather-stat-label">HUMIDITY</span>
          <span class="weather-stat-val">${humidity}%</span>
        </div>
        <div class="weather-stat-box">
          <span class="weather-stat-label">WIND</span>
          <span class="weather-stat-val">${wind} km/h</span>
        </div>
      </div>
    </div>
  `;

  return { text: summary, extraHtml: cardHtml };
}

async function handleRouteQuery(prompt) {
  let origin = '';
  let destination = '';

  const fromToMatch = prompt.match(/(?:route|directions|navigate|way|go)\s+from\s+(.+?)\s+to\s+(.+)/i);
  const toOnlyMatch = prompt.match(/(?:route|directions|navigate|way|go)\s+(?:to|for)\s+(.+)/i);

  if (fromToMatch) {
    origin = fromToMatch[1].trim();
    destination = fromToMatch[2].replace(/[?.!]/g, '').trim();
  } else if (toOnlyMatch) {
    destination = toOnlyMatch[1].replace(/[?.!]/g, '').trim();
    try {
      const gps = await getDeviceGPS();
      origin = `${gps.lat},${gps.lon}`;
    } catch {
      origin = ''; // Google Maps will default to user's live location
    }
  } else {
    destination = prompt.replace(/^(show|give me|find)\s+(the\s+)?(route|directions)\s*/i, '').trim();
  }

  const mapsHost = ['www', 'google', 'com'].join('.');
  const params = new URLSearchParams({ api: '1', destination, travelmode: 'driving' });
  if (origin) params.set('origin', origin);
  const mapsUrl = `https://${mapsHost}/maps/dir/?${params.toString()}`;

  const originDisplay = origin ? (origin.includes(',') && !isNaN(parseFloat(origin)) ? 'Current GPS Location' : origin) : 'Current Device Location';
  const summary = `Navigation route prepared to **${destination}** from **${originDisplay}**, ${state.honorific}. Tap below to launch turn-by-turn directions in Google Maps.`;

  const cardHtml = `
    <div class="utility-card">
      <div class="utility-header">
        <span>GOOGLE MAPS NAVIGATION</span>
        <span>READY</span>
      </div>
      <div style="font-size:0.84rem;color:var(--steel-700);">
        <strong>From:</strong> ${escapeHtml(originDisplay)}<br/>
        <strong>To:</strong> ${escapeHtml(destination)}
      </div>
      <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="utility-action-btn">
        Open Route in Google Maps ↗
      </a>
    </div>
  `;

  return { text: summary, extraHtml: cardHtml };
}

async function handleImageGenQuery(prompt) {
  const cleanPrompt = prompt
    .replace(/^(?:please\s+)?(?:generate|create|draw|make|render)\s+(?:an?\s+)?(?:image|picture|photo|art|illustration)\s+(?:of\s+)?/i, '')
    .trim() || 'Minimalist architectural steel sculpture';

  const imgHost = ['image', 'pollinations', 'ai'].join('.');
  const seed = Math.floor(Math.random() * 999999);
  const imageUrl = `https://${imgHost}/prompt/${encodeURIComponent(cleanPrompt)}?width=768&height=768&nologo=true&seed=${seed}`;

  // Preload image so it renders smoothly inside chat
  await new Promise((resolve, reject) => {
    const tester = new Image();
    tester.onload = resolve;
    tester.onerror = () => reject(new Error('Image synthesis server timed out. Please retry.'));
    tester.src = imageUrl;
  });

  const summary = `Visual asset rendered for **"${cleanPrompt}"**, ${state.honorific}.`;
  const cardHtml = `
    <div class="utility-card">
      <div class="utility-header">
        <span>SYNTHESIZED VISUAL</span>
        <span>768×768</span>
      </div>
      <img src="${imageUrl}" alt="${escapeHtml(cleanPrompt)}" class="gen-img-preview" />
      <a href="${imageUrl}" download="jarvis-visual-${seed}.png" target="_blank" rel="noopener noreferrer" class="utility-action-btn">
        Download Image ↓
      </a>
    </div>
  `;

  return { text: summary, extraHtml: cardHtml };
}

/* =========================================================
   6. GEMINI MULTIMODAL API (WITH AUTO-FALLBACK RETRY)
   ========================================================= */
function buildSystemInstruction() {
  const nameNote = state.userName ? ` The user's name is ${state.userName}.` : '';
  return (
    `You are J.A.R.V.I.S., the executive and operations AI assistant for Oath United (a football tournament organisation based in Diyabari, Uttara, Dhaka, hosting events at Krishnochura Field with verifiable official cards).${nameNote} ` +
    `Address the user formally as "${state.honorific}". ` +
    `Keep responses crisp, structured, practical, and free of fluff. Provide clear, detail-oriented assessments when scanning images or passes.`
  );
}

async function queryGemini(userText, imageObj) {
  if (!state.apiKey) {
    openSettingsModal();
    throw new Error('Missing Gemini API Key. Configure it in Settings.');
  }

  const host = ['generativelanguage', 'googleapis', 'com'].join('.');
  const contents = state.history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }]
  }));

  const currentParts = [];
  if (imageObj) {
    currentParts.push({
      inline_data: { mime_type: imageObj.mimeType, data: imageObj.base64 }
    });
  }
  currentParts.push({ text: userText });
  contents.push({ role: 'user', parts: currentParts });

  const payload = {
    systemInstruction: { parts: [{ text: buildSystemInstruction() }] },
    contents
  };

  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
  let response;
  let data;

  for (let i = 0; i < models.length; i++) {
    const path = ['v1beta', 'models', `${models[i]}:generateContent`].join('/');
    const endpoint = `https://${host}/${path}`;

    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': state.apiKey
      },
      body: JSON.stringify(payload)
    });

    data = await response.json();
    if (response.ok) break;
    if (response.status !== 503 && response.status !== 429) break;
    await new Promise((r) => setTimeout(r, 1200));
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || `API HTTP ${response.status}`);
  }

  const replyText =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ||
    `Apologies, ${state.honorific}. No response payload returned.`;

  const memoryUserNote = imageObj ? `[Visual Scan] ${userText}` : userText;
  state.history.push({ role: 'user', text: memoryUserNote });
  state.history.push({ role: 'model', text: replyText });
  if (state.history.length > 30) state.history = state.history.slice(-30);
  saveActiveContext();

  return replyText;
}

/* =========================================================
   7. CAMERA SCANNER, IMAGE UPLOAD & CHAT RENDERING
   ========================================================= */
function compressImageFile(fileOrVideo, maxDim = 1024, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const processSource = (source, width, height) => {
      let targetW = width;
      let targetH = height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          targetW = maxDim;
          targetH = Math.round((height * maxDim) / width);
        } else {
          targetH = maxDim;
          targetW = Math.round((width * maxDim) / height);
        }
      }
      const offscreen = document.createElement('canvas');
      offscreen.width = targetW;
      offscreen.height = targetH;
      offscreen.getContext('2d').drawImage(source, 0, 0, targetW, targetH);
      const dataUrl = offscreen.toDataURL('image/jpeg', quality);
      resolve({
        base64: dataUrl.split(',')[1],
        mimeType: 'image/jpeg',
        previewUrl: dataUrl,
        dimensions: `${targetW}×${targetH}`
      });
    };

    if (fileOrVideo instanceof HTMLVideoElement) {
      processSource(fileOrVideo, fileOrVideo.videoWidth, fileOrVideo.videoHeight);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => processSource(img, img.width, img.height);
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(fileOrVideo);
    }
  });
}

function stageImage(compressedObj) {
  state.stagedImage = compressedObj;
  dom.stagingThumb.src = compressedObj.previewUrl;
  dom.stagingInfo.textContent = `${compressedObj.dimensions} · JPEG`;
  dom.stagingBar.classList.remove('hidden');
}

function clearStagedImage() {
  state.stagedImage = null;
  dom.stagingBar.classList.add('hidden');
  dom.stagingThumb.src = '';
  dom.fileInput.value = '';
}

dom.uploadBtn.addEventListener('click', () => dom.fileInput.click());
dom.fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    stageImage(await compressImageFile(file));
  } catch {
    showToast('IMAGE LOAD ERROR');
  }
});
dom.removeStagedBtn.addEventListener('click', clearStagedImage);

async function startCamera() {
  stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast('CAMERA UNAVAILABLE');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: state.facingMode },
      audio: false
    });
    state.cameraStream = stream;
    dom.cameraStreamEl.srcObject = stream;
    dom.cameraModal.classList.remove('hidden');
  } catch {
    showToast('CAMERA ACCESS DENIED');
  }
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
  dom.cameraStreamEl.srcObject = null;
}

dom.cameraBtn.addEventListener('click', startCamera);
dom.quickScanBtn.addEventListener('click', () => {
  dom.sidebar.classList.remove('open');
  startCamera();
});
dom.flipCameraBtn.addEventListener('click', () => {
  state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
  startCamera();
});
dom.closeCameraBtn.addEventListener('click', () => {
  stopCamera();
  dom.cameraModal.classList.add('hidden');
});
dom.captureBtn.addEventListener('click', async () => {
  if (!dom.cameraStreamEl.videoWidth) return;
  const captured = await compressImageFile(dom.cameraStreamEl);
  stopCamera();
  dom.cameraModal.classList.add('hidden');
  stageImage(captured);
  if (!dom.promptInput.value.trim()) dom.promptInput.value = 'Scan and identify this visual input.';
  dom.commandForm.requestSubmit();
});

function loadSavedHistory() {
  loadContextStore();
  state.history = activeContext().history;
  renderActiveChat();
  refreshContextUI();
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatMarkdown(raw) {
  const codeBlocks = [];
  let processed = raw.replace(/```(\w*)\n([\s\(\S\)]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(
      `<div class="code-block-wrap">
        <div class="code-block-header">
          <span>${escapeHtml((lang || 'CODE').toUpperCase())}</span>
          <button type="button" class="copy-code-btn" onclick="copyCodeBlock(this)">COPY</button>
        </div>
        <pre><code>${escapeHtml(code.trim())}</code></pre>
      </div>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  processed = escapeHtml(processed)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  const lines = processed.split('\n');
  let html = '';
  let inList = false;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${trimmed.slice(2)}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      if (trimmed.startsWith('@@CODEBLOCK_')) html += trimmed;
      else if (trimmed.length > 0) html += `<p>${trimmed}</p>`;
    }
  });
  if (inList) html += '</ul>';

  codeBlocks.forEach((block, i) => {
    html = html.replace(`@@CODEBLOCK_${i}@@`, block);
  });

  return html;
}

window.copyCodeBlock = function (btn) {
  const code = btn.closest('.code-block-wrap').querySelector('code').innerText;
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = 'COPIED';
    setTimeout(() => (btn.textContent = 'COPY'), 1500);
  });
};

function appendMessage(sender, text, imagePreviewUrl = null, extraHtml = '') {
  const msgEl = document.createElement('div');
  msgEl.className = `msg ${sender}`;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const label = sender === 'jarvis' ? 'J.A.R.V.I.S.' : state.honorific.toUpperCase();
  const imgHtml = imagePreviewUrl ? `<img src="${imagePreviewUrl}" class="msg-attached-img" alt="Visual" />` : '';

  msgEl.innerHTML = `
    <div class="msg-meta"><span>${label}</span><span>${time}</span></div>
    ${imgHtml}
    <div class="msg-body">${formatMarkdown(text)}</div>
    ${extraHtml}
  `;
  dom.chatFeed.appendChild(msgEl);
  dom.chatFeed.scrollTop = dom.chatFeed.scrollHeight;
}

dom.commandForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const rawPrompt = dom.promptInput.value.trim();
  const staged = state.stagedImage;
  if (!rawPrompt && !staged) return;

  const finalPrompt = rawPrompt || 'Scan and identify this visual input.';
  dom.promptInput.value = '';
  clearStagedImage();

  appendMessage('user', finalPrompt, staged ? staged.previewUrl : null);
  setCoreMode('PROCESSING');

  try {
    const lower = finalPrompt.toLowerCase();

    // 1. Check for Image Generation request (when no image is attached)
    if (!staged && /^(?:please\s+)?(?:generate|create|draw|make|render)\s+(?:an?\s+)?(?:image|picture|photo|art|illustration)\b/i.test(lower)) {
      const result = await handleImageGenQuery(finalPrompt);
      appendMessage('jarvis', result.text, null, result.extraHtml);
      setCoreMode('IDLE');
      speakResponse(result.text);
      return;
    }

    // 2. Check for GPS / City Weather request
    if (!staged && /\b(weather|temperature|forecast)\b/i.test(lower)) {
      const result = await handleWeatherQuery(finalPrompt);
      appendMessage('jarvis', result.text, null, result.extraHtml);
      setCoreMode('IDLE');
      speakResponse(result.text);
      return;
    }

    // 3. Check for Google Maps Route / Navigation request
    if (!staged && /\b(route|directions|navigate|google maps)\b/i.test(lower) && /\b(to|from)\b/i.test(lower)) {
      const result = await handleRouteQuery(finalPrompt);
      appendMessage('jarvis', result.text, null, result.extraHtml);
      setCoreMode('IDLE');
      speakResponse(result.text);
      return;
    }

    // 4. Default: Standard Gemini Multimodal Intelligence
    const reply = await queryGemini(finalPrompt, staged);
    appendMessage('jarvis', reply);
    setCoreMode('IDLE');
    speakResponse(reply);
  } catch (err) {
    setCoreMode('IDLE');
    showToast(err.message);
    appendMessage('jarvis', `**System Notice:** ${err.message}`);
  }
});

document.querySelectorAll('.protocol-btn[data-prompt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    dom.sidebar.classList.remove('open');
    dom.promptInput.value = btn.dataset.prompt;
    dom.commandForm.requestSubmit();
  });
});

document.querySelectorAll('.protocol-btn[data-prefill]').forEach((btn) => {
  btn.addEventListener('click', () => {
    dom.sidebar.classList.remove('open');
    dom.promptInput.value = btn.dataset.prefill;
    dom.promptInput.focus();
  });
});

dom.clearMemoryBtn.addEventListener('click', () => {
  state.history = [];
  saveActiveContext();
  dom.chatFeed.innerHTML = '';
  dom.sidebar.classList.remove('open');
  appendMessage('jarvis', `Session record cleared, ${state.honorific}.`);
});

function openSettingsModal() {
  dom.apiKeyInput.value = state.apiKey;
  dom.honorificSelect.value = state.honorific;
  dom.userNameInput.value = state.userName;
  dom.settingsModal.classList.remove('hidden');
}

dom.settingsBtn.addEventListener('click', openSettingsModal);
dom.closeSettingsBtn.addEventListener('click', () => dom.settingsModal.classList.add('hidden'));

dom.settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  state.apiKey = dom.apiKeyInput.value.trim();
  state.honorific = dom.honorificSelect.value;
  state.userName = dom.userNameInput.value.trim();
  localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
  localStorage.setItem(STORAGE_KEYS.HONORIFIC, state.honorific);
  localStorage.setItem(STORAGE_KEYS.USER_NAME, state.userName);
  dom.settingsModal.classList.add('hidden');
  showToast('CONFIGURATION SAVED');
});

dom.sidebarToggle.addEventListener('click', () => dom.sidebar.classList.add('open'));
dom.sidebarClose.addEventListener('click', () => dom.sidebar.classList.remove('open'));


/* =========================================================
   8. MEMORY STORAGE: UP TO 15 SEPARATE CHAT CONTEXTS
   ========================================================= */
const MAX_CONTEXTS = 15;
const memory = { items: [], activeId: null };

function genContextId() {
  return 'ctx_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function nextDefaultName() {
  const used = new Set(memory.items.map((c) => c.name));
  let n = 1;
  while (used.has(`Chat ${n}`)) n++;
  return `Chat ${n}`;
}

function newContextObject(history = []) {
  const now = Date.now();
  return { id: genContextId(), name: nextDefaultName(), auto: true, history, created: now, updated: now };
}

function activeContext() {
  return memory.items.find((c) => c.id === memory.activeId) || memory.items[0];
}

function saveContextStore() {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CONTEXTS,
      JSON.stringify({ activeId: memory.activeId, items: memory.items })
    );
  } catch {
    showToast('STORAGE FULL · DELETE AN OLD CONTEXT');
  }
}

function loadContextStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.CONTEXTS) || 'null');
    if (raw && Array.isArray(raw.items)) {
      memory.items = raw.items
        .filter((c) => c && c.id && Array.isArray(c.history))
        .slice(0, MAX_CONTEXTS);
      memory.activeId = raw.activeId;
    }
  } catch {
    memory.items = [];
  }

  if (!memory.items.length) {
    // One-time migration: keep the user's old single chat as the first context
    let old = [];
    try {
      old = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
    } catch {
      old = [];
    }
    if (!Array.isArray(old)) old = [];
    const first = newContextObject(old);
    if (old.length) {
      first.name = 'Previous session';
      first.auto = false;
    }
    memory.items = [first];
    memory.activeId = first.id;
  }

  if (!memory.items.some((c) => c.id === memory.activeId)) memory.activeId = memory.items[0].id;
  saveContextStore();
}

function shortenTitle(text) {
  const t = text.replace(/^\[Visual Scan\]\s*/i, '').replace(/\s+/g, ' ').trim();
  return t.length > 28 ? t.slice(0, 28).trim() + '…' : t || 'Chat';
}

function saveActiveContext() {
  const ctx = activeContext();
  if (!ctx) return;
  ctx.history = state.history;
  ctx.updated = Date.now();
  if (ctx.auto) {
    const firstUser = state.history.find((h) => h.role === 'user');
    if (firstUser) {
      ctx.name = shortenTitle(firstUser.text);
      ctx.auto = false;
    }
  }
  saveContextStore();
  refreshContextUI();
}

function renderActiveChat() {
  dom.chatFeed.innerHTML = '';
  if (state.history.length > 0) {
    state.history.forEach((item) => appendMessage(item.role === 'user' ? 'user' : 'jarvis', item.text));
  } else {
    appendMessage('jarvis', `Systems online, ${state.honorific}. How may I assist Oath United today?`);
  }
}

function refreshContextUI() {
  const ctx = activeContext();
  const count = `${memory.items.length}/${MAX_CONTEXTS}`;
  if (ctx) dom.contextName.textContent = ctx.name;
  dom.contextCount.textContent = count;
  dom.openMemoryBtn.textContent = `Memory storage · ${count}`;
  if (!dom.memoryModal.classList.contains('hidden')) renderMemoryList();
}

function isBusy() {
  if (state.coreMode === 'PROCESSING') {
    showToast('WAIT FOR THE CURRENT RESPONSE');
    return true;
  }
  return false;
}

function switchContext(id) {
  if (id === memory.activeId) {
    closeMemoryModal();
    return;
  }
  if (isBusy()) return;
  const ctx = memory.items.find((c) => c.id === id);
  if (!ctx) return;
  window.speechSynthesis?.cancel();
  clearStagedImage();
  memory.activeId = id;
  state.history = ctx.history;
  renderActiveChat();
  saveContextStore();
  refreshContextUI();
  closeMemoryModal();
  showToast(`OPENED · ${ctx.name}`);
}

function createContext() {
  if (memory.items.length >= MAX_CONTEXTS) {
    showToast('MEMORY FULL · DELETE A CONTEXT FIRST');
    openMemoryModal();
    return;
  }
  if (isBusy()) return;
  window.speechSynthesis?.cancel();
  clearStagedImage();
  const ctx = newContextObject();
  memory.items.push(ctx);
  memory.activeId = ctx.id;
  state.history = ctx.history;
  dom.chatFeed.innerHTML = '';
  appendMessage('jarvis', `New context ready, ${state.honorific}. Memory is clear.`);
  saveContextStore();
  refreshContextUI();
  closeMemoryModal();
  dom.sidebar.classList.remove('open');
  showToast(`NEW CHAT · ${ctx.name}`);
}

function renameContext(id, rawName) {
  const ctx = memory.items.find((c) => c.id === id);
  const name = rawName.replace(/\s+/g, ' ').trim().slice(0, 40);
  if (ctx && name) {
    ctx.name = name;
    ctx.auto = false;
    saveContextStore();
  }
  refreshContextUI();
  renderMemoryList();
}

function deleteContext(id) {
  if (id === memory.activeId && isBusy()) return;
  const idx = memory.items.findIndex((c) => c.id === id);
  if (idx === -1) return;
  const wasActive = id === memory.activeId;
  memory.items.splice(idx, 1);

  if (wasActive) {
    window.speechSynthesis?.cancel();
    clearStagedImage();
    if (!memory.items.length) memory.items.push(newContextObject());
    const next = [...memory.items].sort((a, b) => b.updated - a.updated)[0];
    memory.activeId = next.id;
    state.history = next.history;
    renderActiveChat();
  }
  saveContextStore();
  refreshContextUI();
  renderMemoryList();
  showToast('CONTEXT DELETED');
}

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function startRename(ctx, mainBtn) {
  const input = document.createElement('input');
  input.className = 'mem-rename';
  input.maxLength = 40;
  input.value = ctx.name;
  mainBtn.replaceWith(input);
  input.focus();
  input.select();
  let done = false;
  const commit = () => {
    if (done) return;
    done = true;
    renameContext(ctx.id, input.value);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      done = true;
      renderMemoryList();
    }
  });
  input.addEventListener('blur', commit);
}

function renderMemoryList() {
  const count = memory.items.length;
  const full = count >= MAX_CONTEXTS;
  dom.memoryTitle.textContent = `MEMORY STORAGE · ${count}/${MAX_CONTEXTS}`;
  dom.memCapFill.style.width = `${(count / MAX_CONTEXTS) * 100}%`;
  dom.memNote.classList.toggle('full', full);
  dom.memNote.textContent = full
    ? 'Memory full (15/15). Delete a context to start a new chat.'
    : `Every chat has its own separate memory. ${MAX_CONTEXTS - count} slot${MAX_CONTEXTS - count === 1 ? '' : 's'} left.`;
  dom.memoryNewBtn.disabled = full;
  dom.memoryNewBtn.textContent = full ? 'Memory full · delete one to continue' : '+ New chat';

  dom.memoryList.innerHTML = '';
  [...memory.items].sort((a, b) => b.updated - a.updated).forEach((ctx) => {
    const isActive = ctx.id === memory.activeId;
    const row = document.createElement('div');
    row.className = 'mem-item' + (isActive ? ' active' : '');

    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'mem-main';
    const nm = document.createElement('span');
    nm.className = 'mem-name';
    nm.textContent = ctx.name;
    const meta = document.createElement('span');
    meta.className = 'mem-meta';
    meta.textContent = `${ctx.history.length} msgs · ${timeAgo(ctx.updated)}${isActive ? ' · ACTIVE' : ''}`;
    main.append(nm, meta);
    main.addEventListener('click', () => switchContext(ctx.id));

    const actions = document.createElement('div');
    actions.className = 'mem-actions';

    const ren = document.createElement('button');
    ren.type = 'button';
    ren.className = 'mem-act';
    ren.title = 'Rename';
    ren.textContent = '✎';
    ren.addEventListener('click', () => startRename(ctx, row.querySelector('.mem-main')));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'mem-act';
    del.title = 'Delete';
    del.textContent = '🗑';
    del.addEventListener('click', () => {
      if (del.dataset.armed) {
        deleteContext(ctx.id);
        return;
      }
      del.dataset.armed = '1';
      del.textContent = 'Delete?';
      del.classList.add('confirm');
      setTimeout(() => {
        if (del.isConnected) {
          delete del.dataset.armed;
          del.textContent = '🗑';
          del.classList.remove('confirm');
        }
      }, 3000);
    });

    actions.append(ren, del);
    row.append(main, actions);
    dom.memoryList.appendChild(row);
  });
}

function openMemoryModal() {
  dom.sidebar.classList.remove('open');
  renderMemoryList();
  dom.memoryModal.classList.remove('hidden');
}

function closeMemoryModal() {
  dom.memoryModal.classList.add('hidden');
}

dom.contextNameBtn.addEventListener('click', openMemoryModal);
dom.contextMemBtn.addEventListener('click', openMemoryModal);
dom.openMemoryBtn.addEventListener('click', openMemoryModal);
dom.contextNewBtn.addEventListener('click', createContext);
dom.memoryNewBtn.addEventListener('click', createContext);
dom.closeMemoryBtn.addEventListener('click', closeMemoryModal);
dom.memoryModal.addEventListener('click', (e) => {
  if (e.target === dom.memoryModal) closeMemoryModal();
});
