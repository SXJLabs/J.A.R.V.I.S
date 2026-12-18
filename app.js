/**
 * Oath United Industries - J.A.R.V.I.S. Tactical Executive OS
 * Core Engine: Gemini 2.5 Flash Multimodal, Optical Vision, Web Speech, Canvas HUD
 */

const STORAGE_KEYS = {
  API_KEY: 'oui_jarvis_api_key',
  HONORIFIC: 'oui_jarvis_honorific',
  USER_NAME: 'oui_jarvis_user_name',
  HISTORY: 'oui_jarvis_chat_history',
  TTS_ENABLED: 'oui_jarvis_tts'
};

// Application State
const state = {
  apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY) || '',
  honorific: localStorage.getItem(STORAGE_KEYS.HONORIFIC) || 'Sir',
  userName: localStorage.getItem(STORAGE_KEYS.USER_NAME) || '',
  ttsEnabled: localStorage.getItem(STORAGE_KEYS.TTS_ENABLED) !== 'false',
  coreMode: 'IDLE', // IDLE | LISTENING | PROCESSING | SPEAKING
  stagedImage: null, // { base64, mimeType, previewUrl }
  cameraStream: null,
  facingMode: 'environment',
  isRecording: false,
  history: [] // Text-only multi-turn history saved to localStorage
};

// DOM References
const dom = {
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
  initCoreVisualizer();
  initSpeechRecognition();
  loadSavedHistory();
  updateTtsButtonUI();

  if (!state.apiKey) {
    showToast('GEMINI API KEY REQUIRED — OPEN SETTINGS');
  }
});

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Fail silently on non-HTTPS local file previews
    });
  }
}

function showToast(message, duration = 3500) {
  dom.toastMsg.textContent = message.toUpperCase();
  dom.toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    dom.toast.classList.add('hidden');
  }, duration);
}

function setCoreMode(mode) {
  state.coreMode = mode;
  dom.coreStateLabel.textContent = `CORE ${mode}`;
  dom.coreStateLabel.style.color =
    mode === 'PROCESSING' ? 'var(--amber)' : 'var(--cyan)';
}

function initTelemetry() {
  const clockEl = document.getElementById('hud-clock');
  const netEl = document.getElementById('net-status');
  const batEl = document.getElementById('battery-status');
  const coreLoadEl = document.getElementById('core-load');

  // Digital Clock & Simulated Core Load
  setInterval(() => {
    const now = new Date();
    clockEl.textContent = now.toTimeString().split(' ')[0];
    const baseLoad = state.coreMode === 'PROCESSING' ? 68 : 11;
    const jitter = Math.floor(Math.random() * 9);
    coreLoadEl.textContent = `${baseLoad + jitter}%`;
  }, 1000);

  // Network Status
  const updateNet = () => {
    const online = navigator.onLine;
    netEl.textContent = online ? 'ONLINE' : 'OFFLINE';
    netEl.className = `metric-val ${online ? 'status-ok' : 'status-warn'}`;
  };
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);
  updateNet();

  // Battery API
  if ('getBattery' in navigator) {
    navigator.getBattery().then((battery) => {
      const updateBat = () => {
        batEl.textContent = `${Math.round(battery.level * 100)}%`;
      };
      updateBat();
      battery.addEventListener('levelchange', updateBat);
    });
  }
}

/* =========================================================
   2. HOLOGRAPHIC ARC REACTOR VISUALIZER (<canvas>)
   ========================================================= */
function initCoreVisualizer() {
  const ctx = dom.canvas.getContext('2d');
  const cx = dom.canvas.width / 2;
  const cy = dom.canvas.height / 2;
  let angle = 0;
  let pulsePhase = 0;

  function render() {
    ctx.clearRect(0, 0, dom.canvas.width, dom.canvas.height);

    let speed = 0.008;
    let primaryColor = '#00f0ff';
    let glowIntensity = 12;
    let radiusOffset = Math.sin(pulsePhase) * 3;

    if (state.coreMode === 'LISTENING') {
      speed = 0.045;
      radiusOffset = Math.sin(pulsePhase * 4) * 7;
      glowIntensity = 22;
    } else if (state.coreMode === 'PROCESSING') {
      speed = 0.07;
      primaryColor = '#ffaa00';
      glowIntensity = 25;
      radiusOffset = Math.cos(pulsePhase * 5) * 5;
    } else if (state.coreMode === 'SPEAKING') {
      speed = 0.025;
      radiusOffset = Math.abs(Math.sin(pulsePhase * 6)) * 10;
      glowIntensity = 24;
    }

    angle += speed;
    pulsePhase += 0.04;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer Segmented Ring
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 3;
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = glowIntensity;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 78 + radiusOffset * 0.4, (i * Math.PI) / 3, (i * Math.PI) / 3 + 0.7);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-Rotating Tactical Ticks
    ctx.save();
    ctx.rotate(-angle * 1.6);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 6;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner Glowing Core
    const coreRadius = 26 + radiusOffset;
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, coreRadius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, primaryColor);
    grad.addColorStop(1, 'rgba(0, 240, 255, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    requestAnimationFrame(render);
  }

  render();
}

/* =========================================================
   3. IMAGE COMPRESSION, UPLOAD & LIVE CAMERA SCANNER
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
      const ctx = offscreen.getContext('2d');
      ctx.drawImage(source, 0, 0, targetW, targetH);

      const dataUrl = offscreen.toDataURL('image/jpeg', quality);
      const base64 = dataUrl.split(',')[1];
      resolve({
        base64,
        mimeType: 'image/jpeg',
        previewUrl: dataUrl,
        dimensions: `${targetW}x${targetH}`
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
  dom.stagingInfo.textContent = `JPEG // ${compressedObj.dimensions} // READY`;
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
    const compressed = await compressImageFile(file);
    stageImage(compressed);
    showToast('VISUAL ASSET BUFFERED');
  } catch (err) {
    showToast('FAILED TO PROCESS IMAGE FILE');
  }
});

dom.removeStagedBtn.addEventListener('click', clearStagedImage);

// Camera Controls
async function startCamera() {
  stopCamera();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('OPTICAL HARDWARE UNAVAILABLE IN THIS BROWSER');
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
  } catch (err) {
    showToast('CAMERA ACCESS DENIED OR UNAVAILABLE');
  }
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((track) => track.stop());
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
  try {
    const captured = await compressImageFile(dom.cameraStreamEl);
    stopCamera();
    dom.cameraModal.classList.add('hidden');
    stageImage(captured);
    if (!dom.promptInput.value.trim()) {
      dom.promptInput.value = 'Analyze this visual input.';
    }
    dom.commandForm.requestSubmit();
  } catch (err) {
    showToast('OPTICAL CAPTURE ERROR');
  }
});

/* =========================================================
   4. WEB SPEECH API (STT & TTS)
   ========================================================= */
let recognition = null;

function initSpeechRecognition() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    dom.micBtn.title = 'Speech Recognition unsupported in this browser';
    return;
  }

  recognition = new SpeechRec();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    state.isRecording = true;
    dom.micBtn.classList.add('recording');
    dom.interimBar.classList.remove('hidden');
    dom.interimText.textContent = 'Listening for vocal directive...';
    setCoreMode('LISTENING');
  };

  recognition.onresult = (event) => {
    let interim = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript;
      } else {
        interim += transcript;
      }
    }

    if (interim) {
      dom.interimText.textContent = interim;
    }

    if (finalTranscript) {
      dom.promptInput.value = finalTranscript.trim();
      dom.interimBar.classList.add('hidden');
      dom.commandForm.requestSubmit();
    }
  };

  recognition.onerror = (event) => {
    showToast(`VOCAL SENSOR ERROR: ${event.error}`);
    resetVoiceState();
  };

  recognition.onend = () => {
    resetVoiceState();
  };
}

function resetVoiceState() {
  state.isRecording = false;
  dom.micBtn.classList.remove('recording');
  dom.interimBar.classList.add('hidden');
  if (state.coreMode === 'LISTENING') {
    setCoreMode('IDLE');
  }
}

dom.micBtn.addEventListener('click', () => {
  if (!recognition) {
    showToast('SPEECH RECOGNITION NOT SUPPORTED');
    return;
  }
  if (state.isRecording) {
    recognition.stop();
  } else {
    window.speechSynthesis.cancel();
    recognition.start();
  }
});

function speakResponse(rawText) {
  if (!state.ttsEnabled || !('speechSynthesis' in window)) return;

  window.speechSynthesis.cancel();
  // Strip markdown syntax for natural speech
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
  utterance.onend = () => setCoreMode('IDLE');
  utterance.onerror = () => setCoreMode('IDLE');

  window.speechSynthesis.speak(utterance);
}

// Ensure voices load asynchronously on Chrome/Android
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
  showToast(state.ttsEnabled ? 'VOICE SYNTHESIS ONLINE' : 'VOICE SYNTHESIS MUTED');
});

/* =========================================================
   5. GEMINI 2.5 FLASH MULTIMODAL API INTEGRATION
   ========================================================= */
function buildSystemInstruction() {
  const nameNote = state.userName ? ` The user's name is ${state.userName}.` : '';
  return (
    `You are J.A.R.V.I.S., the advanced artificial intelligence executive and tactical assistant for Oath United Industries.${nameNote} ` +
    `Address the user formally as "${state.honorific}". ` +
    `Maintain a sophisticated, loyal, proactive, and concise British executive tone. ` +
    `When analyzing visual or optical camera inputs, deliver sharp, structured, tactical, and detail-oriented assessments.`
  );
}

async function queryGemini(userText, imageObj) {
  if (!state.apiKey) {
    openSettingsModal();
    throw new Error('Missing Gemini API Key. Please configure it in Settings.');
  }

    const host = 'generativelanguage' + '.googleapis.com';
  const path = '/v1beta/models/gemini-2.5-flash:generateContent';
  const endpoint = `https://${host}${path}?key=${encodeURIComponent(state.apiKey)}`;


  // Construct payload from stored text history + current turn
  const contents = state.history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }]
  }));

  const currentParts = [];
  if (imageObj) {
    currentParts.push({
      inline_data: {
        mime_type: imageObj.mimeType,
        data: imageObj.base64
      }
    });
  }
  currentParts.push({ text: userText });

  contents.push({
    role: 'user',
    parts: currentParts
  });

  const payload = {
    systemInstruction: {
      parts: [{ text: buildSystemInstruction() }]
    },
    contents
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    const errMsg = data?.error?.message || `API HTTP ${response.status}`;
    throw new Error(errMsg);
  }

  const replyText =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ||
    `Apologies, ${state.honorific}. No telemetry payload was returned.`;

  // Save clean text-only turns to avoid localStorage quota bloat
  const memoryUserNote = imageObj ? `[Optical Image Attached] ${userText}` : userText;
  state.history.push({ role: 'user', text: memoryUserNote });
  state.history.push({ role: 'model', text: replyText });

  // Keep last 30 turns max
  if (state.history.length > 30) {
    state.history = state.history.slice(-30);
  }
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));

  return replyText;
}

/* =========================================================
   6. CHAT RENDERING, MARKDOWN PARSER & COMMAND DISPATCH
   ========================================================= */
function loadSavedHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
    if (Array.isArray(saved) && saved.length > 0) {
      state.history = saved;
      saved.forEach((item) => {
        appendMessage(item.role === 'user' ? 'user' : 'jarvis', item.text);
      });
      return;
    }
  } catch (e) {
    state.history = [];
  }

  appendMessage(
    'jarvis',
    `Good evening, ${state.honorific}. All Oath United Industries tactical systems and optical sensors are online. How may I assist you?`
  );
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMarkdown(raw) {
  // Extract code blocks first
  const codeBlocks = [];
  let processed = raw.replace(/```(\w*)\n([\s\(\S\)]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    const language = lang || 'CODE';
    codeBlocks.push(
      `<div class="code-block-wrap">
        <div class="code-block-header">
          <span>${escapeHtml(language.toUpperCase())}</span>
          <button type="button" class="copy-code-btn" onclick="copyCodeBlock(this)">COPY</button>
        </div>
        <pre><code>${escapeHtml(code.trim())}</code></pre>
      </div>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  processed = escapeHtml(processed);

  // Inline code
  processed = processed.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic
  processed = processed.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Bullet lists & paragraphs
  const lines = processed.split('\n');
  let html = '';
  let inList = false;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${trimmed.slice(2)}</li>`;
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      if (trimmed.startsWith('@@CODEBLOCK_')) {
        html += trimmed;
      } else if (trimmed.length > 0) {
        html += `<p>${trimmed}</p>`;
      }
    }
  });
  if (inList) html += '</ul>';

  // Re-inject code blocks
  codeBlocks.forEach((block, i) => {
    html = html.replace(`@@CODEBLOCK_${i}@@`, block);
  });

  return html;
}

window.copyCodeBlock = function (btn) {
  const code = btn.closest('.code-block-wrap').querySelector('code').innerText;
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = 'COPIED';
    setTimeout(() => (btn.textContent = 'COPY'), 1800);
  });
};

function appendMessage(sender, text, imagePreviewUrl = null) {
  const msgEl = document.createElement('div');
  msgEl.className = `msg ${sender}`;

  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const label = sender === 'jarvis' ? 'J.A.R.V.I.S.' : `${state.honorific.toUpperCase()}`;

  let imgHtml = '';
  if (imagePreviewUrl) {
    imgHtml = `<img src="${imagePreviewUrl}" class="msg-attached-img" alt="Attached visual" />`;
  }

  msgEl.innerHTML = `
    <div class="msg-meta">
      <span>${label}</span>
      <span>${time}</span>
    </div>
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

  const finalPrompt = rawPrompt || 'Analyze this visual input.';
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
    appendMessage(
      'jarvis',
      `⚠️ **System Alert:** Unable to complete request. (${err.message})`
    );
  }
});

/* =========================================================
   7. SIDEBAR COMMANDS & SETTINGS MODAL
   ========================================================= */
document.querySelectorAll('.cmd-btn[data-prompt]').forEach((btn) => {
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
  appendMessage('jarvis', `Session memory purged, ${state.honorific}. Standing by.`);
  showToast('MEMORY BANKS CLEARED');
});

function openSettingsModal() {
  dom.apiKeyInput.value = state.apiKey;
  dom.honorificSelect.value = state.honorific;
  dom.userNameInput.value = state.userName;
  dom.settingsModal.classList.remove('hidden');
}

dom.settingsBtn.addEventListener('click', openSettingsModal);
dom.closeSettingsBtn.addEventListener('click', () => {
  dom.settingsModal.classList.add('hidden');
});

dom.settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  state.apiKey = dom.apiKeyInput.value.trim();
  state.honorific = dom.honorificSelect.value;
  state.userName = dom.userNameInput.value.trim();

  localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
  localStorage.setItem(STORAGE_KEYS.HONORIFIC, state.honorific);
  localStorage.setItem(STORAGE_KEYS.USER_NAME, state.userName);

  dom.settingsModal.classList.add('hidden');
  showToast('SYSTEM CONFIGURATION SAVED');
});

// Mobile Drawer Toggles
dom.sidebarToggle.addEventListener('click', () => dom.sidebar.classList.add('open'));
dom.sidebarClose.addEventListener('click', () => dom.sidebar.classList.remove('open'));

