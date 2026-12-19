/**
 * Oath United · J.A.R.V.I.S. Executive & Operations Core
 * Light Steel Architectural Edition (Mobile + PC)
 */

const DEFAULT_API_KEY = ['AQ.Ab8RN6L4GzqVZg7tl8nWga057', 'eRrk0GHs6dyf8zJUQUxoWK-WA'].join('');

const STORAGE_KEYS = {
  API_KEY: 'oui_jarvis_api_key',
  HONORIFIC: 'oui_jarvis_honorific',
  USER_NAME: 'oui_jarvis_user_name',
  HISTORY: 'oui_jarvis_chat_history',
  TTS_ENABLED: 'oui_jarvis_tts'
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
  canvas: document.getElementById('jarvis-canvas')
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

  // Light Steel Monochrome Palette
  const darkInk = '#212529';
  const midSteel = '#495057';
  const mutedSteel = '#ADB5BD';
  const trackBorder = '#DEE2E6';

  let coreRadius = 24 * scale;
  if (state.coreMode === 'LISTENING') {
    // Inward suction contraction
    coreRadius = (18 - Math.sin(phase * 5) * 3.5) * scale;
  } else if (state.coreMode === 'PROCESSING') {
    coreRadius = (22 + Math.cos(phase * 6) * 3) * scale;
  } else if (state.coreMode === 'SPEAKING') {
    // Crisp expansion pulse when speaking
    const surge = Math.abs(Math.sin(phase * 7));
    coreRadius = (23 + surge * 10) * scale;
  } else {
    coreRadius = (22 + Math.sin(phase) * 1.8) * scale;
  }

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle Outer Hairline Track
  ctx.beginPath();
  ctx.strokeStyle = trackBorder;
  ctx.lineWidth = 1.5 * scale;
  ctx.arc(0, 0, 94 * scale, 0, Math.PI * 2);
  ctx.stroke();

  // Outer Precision Segmented Ring (contracts inward on suction)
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

  // Middle Counter-Rotating Tick Ring
  ctx.save();
  ctx.rotate(-angle * 1.6);
  ctx.strokeStyle = state.coreMode === 'SPEAKING' ? darkInk : mutedSteel;
  ctx.lineWidth = 5 * scale;
  ctx.setLineDash([3 * scale, 9 * scale]);
  ctx.beginPath();
  ctx.arc(0, 0, (56 - suctionFactor * 7) * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Listening Suction Vector Lines (pulling inward toward center)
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

  // Speaking Shockwave Ring
  if (state.coreMode === 'SPEAKING') {
    const waveR = (30 + ((phase * 48) % 58)) * scale;
    const alpha = Math.max(0, 0.55 - ((waveR / scale - 30) / 58) * 0.55);
    ctx.beginPath();
    ctx.strokeStyle = `rgba(33, 37, 41, ${alpha})`;
    ctx.lineWidth = 1.8 * scale;
    ctx.arc(0, 0, waveR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Solid Graphite Center Core
  ctx.fillStyle = darkInk;
  ctx.beginPath();
  ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
  ctx.fill();

  // Inner White Precision Dot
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

  // Keyword 3: Open Conversation
  if (clean.includes('open conversation') || clean.includes('open chat')) {
    speakResponse(`Opening operations workspace, ${state.honorific}.`, () => {
      openConversationHUD();
    });
    setTimeout(openConversationHUD, 950);
    return;
  }

  // Keyword 2: "Hello I am Shaan" / "I am [name]"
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

  // Keyword 1: Any "Hi..." greeting
  if (/^(hi|hey|hello)\b/.test(clean)) {
    const reply = `Hello, ${state.honorific}. How may I assist you?`;
    dom.splashTranscript.textContent = reply;
    speakResponse(reply);
    return;
  }

  // Any other directive opens conversation and submits to Gemini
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
   5. GEMINI MULTIMODAL API (WITH AUTO-FALLBACK RETRY)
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
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));

  return replyText;
}

/* =========================================================
   6. CAMERA SCANNER, IMAGE UPLOAD & CHAT RENDERING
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
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
    if (Array.isArray(saved) && saved.length > 0) {
      state.history = saved;
      saved.forEach((item) => appendMessage(item.role === 'user' ? 'user' : 'jarvis', item.text));
      return;
    }
  } catch {
    state.history = [];
  }
  appendMessage('jarvis', `Systems online, ${state.honorific}. How may I assist Oath United today?`);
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

function appendMessage(sender, text, imagePreviewUrl = null) {
  const msgEl = document.createElement('div');
  msgEl.className = `msg ${sender}`;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const label = sender === 'jarvis' ? 'J.A.R.V.I.S.' : state.honorific.toUpperCase();
  const imgHtml = imagePreviewUrl ? `<img src="${imagePreviewUrl}" class="msg-attached-img" alt="Visual" />` : '';

  msgEl.innerHTML = `
    <div class="msg-meta"><span>${label}</span><span>${time}</span></div>
    ${imgHtml}
    <div class="msg-body">${formatMarkdown(text)}</div>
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

dom.clearMemoryBtn.addEventListener('click', () => {
  state.history = [];
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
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
