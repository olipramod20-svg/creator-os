const STORE_KEY = 'creator_os_v1';
const TODAY = new Date().toISOString().slice(0, 10);

const AI_TOOLS = [
  { id: 'flow', name: 'Google Flow', cat: 'Video', limit: '50 credits/day', url: 'https://labs.google/fx/tools/flow' },
  { id: 'dreamina', name: 'Dreamina', cat: 'Video', limit: '120 credits/day (US)', url: 'https://dreamina.capcut.com/' },
  { id: 'leonardo', name: 'Leonardo.Ai', cat: 'Image + Video', limit: '150 tokens/day', url: 'https://leonardo.ai/' },
  { id: 'pixverse', name: 'PixVerse', cat: 'Video', limit: '30 credits/day', url: 'https://pixverse.ai/' },
  { id: 'meta', name: 'Meta AI', cat: 'Image + Video', limit: 'Daily free cap', url: 'https://www.meta.ai/' },
  { id: 'bing', name: 'Bing Image Creator', cat: 'Image', limit: 'Soft-unlimited', url: 'https://www.bing.com/images/create' },
  { id: 'ideogram', name: 'Ideogram', cat: 'Image / Text', limit: '10 credits/day', url: 'https://ideogram.ai/' },
  { id: 'perchance', name: 'Perchance', cat: 'Image', limit: 'Unlimited, no login', url: 'https://perchance.org/ai-text-to-image-generator' },
  { id: 'ttsmaker', name: 'TTSMaker', cat: 'Voiceover', limit: 'Unlimited free voices', url: 'https://ttsmaker.com/' },
  { id: 'crikk', name: 'Crikk TTS', cat: 'Voiceover', limit: 'Free MP3, no login', url: 'https://crikk.com/text-to-speech' },
  { id: 'eleven', name: 'ElevenLabs', cat: 'Voiceover', limit: '10,000 credits/mo', url: 'https://elevenlabs.io/' },
  { id: 'gemini', name: 'Google Gemini', cat: 'Script + Image', limit: 'Free resets/5h', url: 'https://gemini.google.com/' },
];

const SAMPLE_SCENES = [
  { title: 'Scene 1 — Rainy Bridge', img: 'Wide cinematic shot on an ancient stone bridge in heavy rain, blue lightning overhead', vid: 'Slow camera push-in, rain pouring, cloak blowing in wind', vo: 'For seven winters, everyone believed his brother was dead.', status: 'Idea' },
  { title: 'Scene 2 — Close-Up Reveal', img: 'Dramatic close-up portrait, water droplets on face, faint smirk, shallow depth of field', vid: 'Subtle head turn, blinking, lightning flash illuminates face', vo: 'Until the night the storm returned.', status: 'Idea' },
];

const STARTER_PROMPT = `I use my live CBP Bridge (https://gpt-to-github.pages.dev) for GitHub (olipramod20-svg/<repo>, main).
Output ONE complete CBP v1.0 block (<<<CBP_PACKAGE_START>>> ... <<<CBP_PACKAGE_END>>>) using OPERATION: CREATE, only new/changed files (1-3 files per paste).`;

let state = loadState();
let queueSteps = [];
let queueIndex = 0;

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (raw.checkedDate !== TODAY) { raw.checked = {}; raw.checkedDate = TODAY; }
    return {
      charLock: raw.charLock || '',
      scenes: Array.isArray(raw.scenes) && raw.scenes.length ? raw.scenes : [...SAMPLE_SCENES],
      checked: raw.checked || {},
      checkedDate: TODAY,
      srtScript: raw.srtScript || '',
      upTitle: raw.upTitle || '',
      upThumb: raw.upThumb || '',
      upDesc: raw.upDesc || '',
    };
  } catch {
    return { charLock: '', scenes: [...SAMPLE_SCENES], checked: {}, checkedDate: TODAY, srtScript: '', upTitle: '', upThumb: '', upDesc: '' };
  }
}
function saveState() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1600);
}

// Reliable copy helper with textarea fallback
function copyText(txt, label) {
  if (!txt) { toast('Nothing to copy!'); return; }
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); toast(label || 'Copied!'); } catch { toast('Copy blocked — select manually'); }
    document.body.removeChild(ta);
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(txt).then(() => toast(label || 'Copied!')).catch(fallback);
  } else {
    fallback();
  }
}

function fmtTime(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${h}:${m}:${s},000`;
}

function downloadSrt() {
  const raw = document.getElementById('srt-script').value.trim();
  if (!raw) { toast('Paste a script first!'); return; }
  const dur = Math.max(1, Number(document.getElementById('srt-sec').value) || 3);
  const parts = raw.split(/(?<=[.!?])\s+|\n+/).map((p) => p.trim()).filter(Boolean);
  const srt = parts.map((p, i) => `${i + 1}\n${fmtTime(i * dur)} --> ${fmtTime((i + 1) * dur)}\n${p}\n`).join('\n');
  document.getElementById('srt-preview').textContent = srt;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([srt], { type: 'text/plain' }));
  a.download = 'captions.srt';
  a.click();
  toast('Downloaded captions.srt!');
}

// Tabs
document.querySelectorAll('.tab').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  };
});

// StoryForge
const charLockEl = document.getElementById('char-lock');
const scenesEl = document.getElementById('scenes-list');
const srtScript = document.getElementById('srt-script');
const upTitle = document.getElementById('up-title');
const upThumb = document.getElementById('up-thumb');
const upDesc = document.getElementById('up-desc');

function syncInputs() {
  charLockEl.value = state.charLock;
  srtScript.value = state.srtScript;
  upTitle.value = state.upTitle;
  upThumb.value = state.upThumb;
  upDesc.value = state.upDesc;
}
charLockEl.oninput = () => { state.charLock = charLockEl.value; saveState(); };
srtScript.oninput = () => { state.srtScript = srtScript.value; saveState(); };
upTitle.oninput = () => { state.upTitle = upTitle.value; saveState(); };
upThumb.oninput = () => { state.upThumb = upThumb.value; saveState(); };
upDesc.oninput = () => { state.upDesc = upDesc.value; saveState(); };

function renderScenes() {
  scenesEl.innerHTML = '';
  state.scenes.forEach((sc, i) => {
    const card = document.createElement('div');
    card.className = 'card stack';
    card.innerHTML = `
      <div class="scene-head">
        <input type="text" data-k="title" value="${sc.title.replace(/"/g, '&quot;')}" style="max-width:320px;font-weight:700" />
        <div class="row gap">
          <select data-k="status" style="width:auto">
            ${['Idea','Image','Video','Edited','Posted'].map((s) => `<option ${sc.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
          <button class="btn danger" data-act="del">✕</button>
        </div>
      </div>
      <label class="label">Image Prompt</label>
      <textarea rows="2" data-k="img">${sc.img}</textarea>
      <label class="label">Video Motion Prompt</label>
      <textarea rows="2" data-k="vid">${sc.vid}</textarea>
      <label class="label">Voiceover Line</label>
      <input type="text" data-k="vo" value="${sc.vo.replace(/"/g, '&quot;')}" />
      <div class="row gap wrap">
        <button class="btn primary" data-act="copy-img">📋 Copy Image (+Char)</button>
        <button class="btn" data-act="copy-vid">📋 Copy Video</button>
        <button class="btn" data-act="copy-vo">📋 Copy Voice</button>
      </div>`;
    card.querySelectorAll('[data-k]').forEach((el) => {
      el.oninput = () => { state.scenes[i][el.dataset.k] = el.value; saveState(); };
    });
    card.querySelector('[data-act="del"]').onclick = () => { state.scenes.splice(i, 1); saveState(); renderScenes(); };
    card.querySelector('[data-act="copy-img"]').onclick = () => copyText(`${state.charLock ? state.charLock + '. ' : ''}${state.scenes[i].img}`, 'Image prompt copied!');
    card.querySelector('[data-act="copy-vid"]').onclick = () => copyText(state.scenes[i].vid, 'Video prompt copied!');
    card.querySelector('[data-act="copy-vo"]').onclick = () => copyText(state.scenes[i].vo, 'Voice line copied!');
    scenesEl.appendChild(card);
  });
}

document.getElementById('add-scene-btn').onclick = () => {
  state.scenes.push({ title: `Scene ${state.scenes.length + 1}`, img: '', vid: '', vo: '', status: 'Idea' });
  saveState(); renderScenes();
};

// ONE-PASTE FULL STORY PARSER
const importModal = document.getElementById('import-modal');
document.getElementById('import-story-btn').onclick = () => { importModal.style.display = 'flex'; };
document.getElementById('import-cancel-btn').onclick = () => { importModal.style.display = 'none'; };
document.getElementById('import-apply-btn').onclick = () => {
  const raw = document.getElementById('import-text').value;
  const charM = raw.match(/^CHARACTER:\s*(.+)$/im);
  const titleM = raw.match(/^TITLE:\s*(.+)$/im);
  const thumbM = raw.match(/^THUMB:\s*(.+)$/im);
  const descM = raw.match(/^DESC:\s*(.+)$/im);
  const blocks = raw.split(/^(?=SCENE:\s*)/im).filter((b) => /^SCENE:/im.test(b.trim()));
  if (!blocks.length) { toast('No SCENE: lines found!'); return; }
  if (charM) state.charLock = charM[1].trim();
  if (titleM) state.upTitle = titleM[1].trim();
  if (thumbM) state.upThumb = thumbM[1].trim();
  if (descM) state.upDesc = descM[1].trim();
  state.scenes = blocks.map((b, idx) => {
    const t = (b.match(/^SCENE:\s*(.+)$/im) || [])[1] || `Scene ${idx + 1}`;
    const img = (b.match(/^IMAGE:\s*(.+)$/im) || [])[1] || '';
    const vid = (b.match(/^VIDEO:\s*(.+)$/im) || [])[1] || '';
    const vo = (b.match(/^VOICE:\s*(.+)$/im) || [])[1] || '';
    return { title: t.trim(), img: img.trim(), vid: vid.trim(), vo: vo.trim(), status: 'Idea' };
  });
  state.srtScript = state.scenes.map((s) => s.vo).filter(Boolean).join('\n');
  saveState();
  syncInputs();
  renderScenes();
  importModal.style.display = 'none';
  document.getElementById('import-text').value = '';
  toast(`Auto-filled ${state.scenes.length} scenes + captions!`);
};

// GUIDED QUEUE RUNNER
const queueBar = document.getElementById('queue-bar');
function showQueueStep() {
  if (queueIndex >= queueSteps.length) {
    queueBar.style.display = 'none';
    downloadSrt();
    toast('All steps done! captions.srt downloaded!');
    return;
  }
  const st = queueSteps[queueIndex];
  queueBar.style.display = 'flex';
  document.getElementById('queue-step-label').textContent = `Step ${queueIndex + 1}/${queueSteps.length}: ${st.label}`;
  document.getElementById('queue-prompt-preview').textContent = st.prompt;
  document.getElementById('queue-open-link').href = st.url;
  document.getElementById('queue-open-link').textContent = `Open ${st.tool} ↗`;
  copyText(st.prompt, `Copied: ${st.label}`);
}
document.getElementById('start-queue-btn').onclick = () => {
  queueSteps = [];
  state.scenes.forEach((s, i) => {
    queueSteps.push({ idx: i, type: 'Image', label: `${s.title} — Image`, prompt: `${state.charLock ? state.charLock + '. ' : ''}${s.img}`, tool: 'Bing / Leonardo', url: 'https://www.bing.com/images/create' });
  });
  state.scenes.forEach((s, i) => {
    queueSteps.push({ idx: i, type: 'Video', label: `${s.title} — Video`, prompt: s.vid, tool: 'Google Flow', url: 'https://labs.google/fx/tools/flow' });
  });
  const fullVo = state.scenes.map((s) => s.vo).filter(Boolean).join('\n');
  queueSteps.push({ idx: -1, type: 'Voice', label: 'Full Voiceover (All Scenes)', prompt: fullVo, tool: 'Crikk TTS', url: 'https://crikk.com/text-to-speech' });
  queueIndex = 0;
  showQueueStep();
};
document.getElementById('queue-copy-btn').onclick = () => {
  const st = queueSteps[queueIndex];
  if (st) copyText(st.prompt, 'Prompt copied!');
};
document.getElementById('queue-next-btn').onclick = () => {
  const st = queueSteps[queueIndex];
  if (st && st.idx >= 0) { state.scenes[st.idx].status = st.type; saveState(); renderScenes(); }
  queueIndex += 1;
  showQueueStep();
};
document.getElementById('queue-close-btn').onclick = () => { queueBar.style.display = 'none'; };

// AI Router
const toolsGrid = document.getElementById('tools-grid');
document.getElementById('router-date').textContent = `Auto-resets daily • Today: ${TODAY}`;
function renderTools() {
  toolsGrid.innerHTML = '';
  AI_TOOLS.forEach((t) => {
    const done = Boolean(state.checked[t.id]);
    const el = document.createElement('div');
    el.className = `card tool-card${done ? ' done' : ''}`;
    el.innerHTML = `
      <div class="row between"><strong>${t.name}</strong><span class="pill">${t.cat}</span></div>
      <p class="muted">${t.limit}</p>
      <div class="row between wrap">
        <label class="muted row gap"><input type="checkbox" ${done ? 'checked' : ''} /> Used today</label>
        <a class="btn primary" href="${t.url}" target="_blank" rel="noopener">Open ↗</a>
      </div>`;
    el.querySelector('input').onchange = (e) => { state.checked[t.id] = e.target.checked; saveState(); renderTools(); };
    toolsGrid.appendChild(el);
  });
}
document.getElementById('reset-credits-btn').onclick = () => { state.checked = {}; saveState(); renderTools(); toast('Reset!'); };
document.getElementById('gen-srt-btn').onclick = downloadSrt;
document.getElementById('copy-upload-btn').onclick = () => copyText(`Title: ${upTitle.value}\nThumbnail: ${upThumb.value}\n\n${upDesc.value}`, 'Upload Kit copied!');
document.getElementById('copy-starter-btn').onclick = () => copyText(STARTER_PROMPT, 'Starter prompt copied!');

syncInputs();
renderScenes();
renderTools();