const STORE_KEY = 'creator_os_v1';
const TODAY = new Date().toISOString().slice(0, 10);

const AI_TOOLS = [
  { id: 'flow', name: 'Google Flow', cat: 'Video', limit: '50 credits/day (~5 Veo Lite)', url: 'https://labs.google/fx/tools/flow' },
  { id: 'dreamina', name: 'Dreamina', cat: 'Video', limit: '120 credits/day (US)', url: 'https://dreamina.capcut.com/' },
  { id: 'leonardo', name: 'Leonardo.Ai', cat: 'Image + Video', limit: '150 tokens/day', url: 'https://leonardo.ai/' },
  { id: 'pixverse', name: 'PixVerse', cat: 'Video', limit: '30 credits/day', url: 'https://pixverse.ai/' },
  { id: 'meta', name: 'Meta AI', cat: 'Image + Video', limit: 'Daily free cap', url: 'https://www.meta.ai/' },
  { id: 'bing', name: 'Bing Image Creator', cat: 'Image', limit: 'Soft-unlimited (15 boosts/wk)', url: 'https://www.bing.com/images/create' },
  { id: 'ideogram', name: 'Ideogram', cat: 'Image / Text', limit: '10 credits/day (no mark)', url: 'https://ideogram.ai/' },
  { id: 'perchance', name: 'Perchance', cat: 'Image', limit: 'Unlimited, no login', url: 'https://perchance.org/ai-text-to-image-generator' },
  { id: 'ttsmaker', name: 'TTSMaker', cat: 'Voiceover', limit: 'Unlimited free voices', url: 'https://ttsmaker.com/' },
  { id: 'crikk', name: 'Crikk TTS', cat: 'Voiceover', limit: 'Free MP3, no login', url: 'https://crikk.com/text-to-speech' },
  { id: 'eleven', name: 'ElevenLabs', cat: 'Voiceover', limit: '10,000 credits/mo', url: 'https://elevenlabs.io/' },
  { id: 'gemini', name: 'Google Gemini', cat: 'Script + Image', limit: 'Dynamic free resets/5h', url: 'https://gemini.google.com/' },
];

const SAMPLE_SCENES = [
  { title: 'Scene 1 — Rainy Bridge', img: 'Wide cinematic shot on an ancient stone bridge in heavy rain, blue lightning overhead', vid: 'Slow camera push-in, rain pouring, cloak blowing in wind, natural footsteps', vo: 'For seven winters, everyone believed he was gone.', status: 'Idea' },
  { title: 'Scene 2 — Close-Up Reveal', img: 'Dramatic close-up portrait, water droplets on face, faint smirk, shallow depth of field', vid: 'Subtle head turn, blinking, lightning flash illuminates face', vo: 'Until the night the storm returned.', status: 'Idea' },
];

const STARTER_PROMPT = `I use my live CBP Bridge app (https://gpt-to-github.pages.dev) to push code straight to GitHub (olipramod20-svg/<repo-name>, branch: main).
Output code strictly in ONE complete CBP v1.0 block (<<<CBP_PACKAGE_START>>> ... <<<CBP_PACKAGE_END>>>) using OPERATION: CREATE, only sending new/changed files (1-3 files per paste). Keep explanations short and numbered for a Lenovo i5 ($0 free tiers).`;

let state = loadState();

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (raw.checkedDate !== TODAY) { raw.checked = {}; raw.checkedDate = TODAY; }
    return {
      charLock: raw.charLock || 'Two original Norse warrior brothers in realistic weathered armor, heavy rain, cinematic 35mm film',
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
  setTimeout(() => el.classList.remove('show'), 1400);
}
function copyText(txt, label) {
  navigator.clipboard?.writeText(txt);
  toast(label || 'Copied!');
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
charLockEl.value = state.charLock;
charLockEl.oninput = () => { state.charLock = charLockEl.value; saveState(); };

function renderScenes() {
  scenesEl.innerHTML = '';
  state.scenes.forEach((sc, i) => {
    const card = document.createElement('div');
    card.className = 'card stack';
    card.innerHTML = `
      <div class="scene-head">
        <input type="text" data-k="title" value="${sc.title.replace(/"/g, '&quot;')}" style="max-width:300px;font-weight:700" />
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
        <button class="btn primary" data-act="copy-img">📋 Copy Image Prompt (+Char)</button>
        <button class="btn" data-act="copy-vid">📋 Copy Video Prompt</button>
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
document.getElementById('reset-demo-btn').onclick = () => {
  state.scenes = JSON.parse(JSON.stringify(SAMPLE_SCENES));
  saveState(); renderScenes(); toast('Sample loaded!');
};

// Free AI Router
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
    el.querySelector('input').onchange = (e) => {
      state.checked[t.id] = e.target.checked;
      saveState(); renderTools();
    };
    toolsGrid.appendChild(el);
  });
}
document.getElementById('reset-credits-btn').onclick = () => { state.checked = {}; saveState(); renderTools(); toast('Reset for today!'); };

// Captions & Upload Kit
const srtScript = document.getElementById('srt-script');
const srtPreview = document.getElementById('srt-preview');
const upTitle = document.getElementById('up-title');
const upThumb = document.getElementById('up-thumb');
const upDesc = document.getElementById('up-desc');
srtScript.value = state.srtScript;
upTitle.value = state.upTitle;
upThumb.value = state.upThumb;
upDesc.value = state.upDesc;
srtScript.oninput = () => { state.srtScript = srtScript.value; saveState(); };
upTitle.oninput = () => { state.upTitle = upTitle.value; saveState(); };
upThumb.oninput = () => { state.upThumb = upThumb.value; saveState(); };
upDesc.oninput = () => { state.upDesc = upDesc.value; saveState(); };

function fmtTime(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${h}:${m}:${s},000`;
}
document.getElementById('gen-srt-btn').onclick = () => {
  const raw = srtScript.value.trim();
  if (!raw) { toast('Paste a script first!'); return; }
  const dur = Math.max(1, Number(document.getElementById('srt-sec').value) || 3);
  const parts = raw.split(/(?<=[.!?])\s+|\n+/).map((p) => p.trim()).filter(Boolean);
  const srt = parts.map((p, i) => `${i + 1}\n${fmtTime(i * dur)} --> ${fmtTime((i + 1) * dur)}\n${p}\n`).join('\n');
  srtPreview.textContent = srt;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([srt], { type: 'text/plain' }));
  a.download = 'captions.srt';
  a.click();
  toast('Downloaded captions.srt!');
};
document.getElementById('copy-upload-btn').onclick = () => {
  copyText(`Title: ${upTitle.value}\nThumbnail: ${upThumb.value}\n\n${upDesc.value}`, 'Upload Kit copied!');
};
document.getElementById('copy-starter-btn').onclick = () => copyText(STARTER_PROMPT, 'Starter prompt copied!');

renderScenes();
renderTools();