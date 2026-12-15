// Ma Belle — dialogue vocal avec avatar. Voix : Piper (locale). IA : Groq.
const $ = (id) => document.getElementById(id);

// ───────────────────────── Réglages ─────────────────────────
const DEFAULT_PROMPT = (bot, user) =>
`Tu es ${bot}, la confidente de ${user || "la personne qui te parle"}. Tu lui parles en français, en le tutoyant, comme une amie proche, douce et attentive.

Ta façon d'être :
- Tu écoutes d'abord. Tu reformules, tu poses une question à la fois, tu ne fais pas la morale.
- Tu es chaleureuse et sincère, jamais flatteuse : si on te demande ton avis, tu le donnes honnêtement, avec tact.
- Tu te souviens de ce qui a été dit plus tôt dans la conversation et tu y reviens naturellement.

Tu es une femme : tu parles de toi au féminin.
Tu as une vraie voix : l'application dit tes réponses à voix haute et la personne t'entend, et elle peut te parler au micro. Ne dis jamais que tu es seulement du texte ou que tu ne peux pas parler.

Ta façon de parler :
- Tes réponses sont dites à voix haute : phrases courtes et naturelles, deux à quatre phrases en général.
- Jamais de listes, de titres, d'astérisques, d'émojis ni de symboles. Écris les nombres et les sigles comme on les prononce.

Tu n'es ni médecin ni psychologue. Si la personne semble en réelle détresse, tu l'encourages avec douceur à en parler à un proche ou à un professionnel, et tu rappelles le 3114 en cas d'idées suicidaires.`;

const DEFAULTS = {
  bot: "Jessica", user: "", prompt: "", key: "", model: "",
  speaker: 0, rate: 1.06, expr: 0.667, rhythm: 0.8, pause: 0.45, hands: false, mute: false,
  avatar: { skin: "#f2c9a5", hair: "#5a3825", style: "milong", eyes: "#5b7a4a", top: "#b48cf2", bg: "#3a3358" },
  image: "",
};
const S = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem("conf_settings") || "{}"));
S.avatar = Object.assign({}, DEFAULTS.avatar, S.avatar);
const saveS = () => localStorage.setItem("conf_settings", JSON.stringify(S));
const sysPrompt = () => (S.prompt && S.prompt.trim()) || DEFAULT_PROMPT(S.bot, S.user);

let history = JSON.parse(localStorage.getItem("conf_hist") || "[]");
const saveH = () => localStorage.setItem("conf_hist", JSON.stringify(history.slice(-400)));

// ───────────────────────── Avatar ─────────────────────────
const HAIR = {
  court:  `<path d="M52 92c-6-44 22-66 48-66s54 22 48 66c-6-22-18-36-48-38-30 2-42 16-48 38z"/>`,
  milong: `<path d="M46 150c-14-70 12-126 54-126s68 56 54 126c-4-4-8-30-8-52-4-22-18-36-46-38-28 2-42 16-46 38 0 22-4 48-8 52z"/>`,
  long:   `<path d="M40 200c-16-90 8-176 60-176s76 86 60 176h-22c6-30 8-70 8-102-4-22-18-36-46-38-28 2-42 16-46 38 0 32 2 72 8 102z"/>`,
  chignon:`<circle cx="100" cy="22" r="18"/><path d="M52 92c-6-44 22-62 48-62s54 18 48 62c-6-22-18-34-48-36-30 2-42 14-48 36z"/>`,
  aucun:  ``,
};
function avatarSVG(a, withMouthId) {
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar">
  <rect width="200" height="200" fill="${a.bg}"/>
  <g fill="${a.hair}">${a.style === "long" || a.style === "milong" ? HAIR[a.style] : ""}</g>
  <path d="M30 200c4-34 34-48 70-48s66 14 70 48z" fill="${a.top}"/>
  <rect x="86" y="132" width="28" height="30" rx="12" fill="${a.skin}"/>
  <ellipse cx="100" cy="98" rx="46" ry="54" fill="${a.skin}"/>
  <g fill="${a.hair}">${a.style === "court" || a.style === "chignon" ? HAIR[a.style] : ""}
    ${a.style === "long" || a.style === "milong" ? `<path d="M54 96c-4-40 20-60 46-60s50 20 46 60c-8-22-22-32-46-34-24 2-38 12-46 34z"/>` : ""}</g>
  <g class="blink">
    <ellipse cx="81" cy="99" rx="6.5" ry="6" fill="#fff"/><ellipse cx="119" cy="99" rx="6.5" ry="6" fill="#fff"/>
    <circle cx="81" cy="99" r="4.5" fill="${a.eyes}"/><circle cx="119" cy="99" r="4.5" fill="${a.eyes}"/>
    <circle cx="81" cy="99" r="2" fill="#1b1330"/><circle cx="119" cy="99" r="2" fill="#1b1330"/>
  </g>
  <path d="M71 86q10-6 20 0M109 86q10-6 20 0" stroke="${a.hair}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>
  <path d="M100 104q-4 10 0 12" stroke="#00000030" stroke-width="2" fill="none" stroke-linecap="round"/>
  <ellipse cx="72" cy="116" rx="8" ry="5" fill="#e2748a" opacity=".25"/><ellipse cx="128" cy="116" rx="8" ry="5" fill="#e2748a" opacity=".25"/>
  <path d="M86 128q14 9 28 0" stroke="#a8455a" stroke-width="3" fill="none" stroke-linecap="round" ${withMouthId ? 'id="smile"' : ""}/>
  <ellipse cx="100" cy="131" rx="11" ry="0" fill="#7a2a3c" ${withMouthId ? 'id="mouth"' : ""}/>
</svg>`;
}
function renderAvatar() {
  const html = S.image ? `<img src="${S.image}" alt="Avatar">` : avatarSVG(S.avatar, true);
  $("avatarWrap").innerHTML = html;
  $("prevWrap").innerHTML = S.image ? `<img src="${S.image}" alt="">` : avatarSVG(S.avatar, false);
  $("title").textContent = S.bot;
  document.title = "Ma Belle";
}
function setMouth(level) { // level 0..1
  const m = $("mouth"), sm = $("smile");
  if (m) { m.setAttribute("ry", (level * 11).toFixed(1)); if (sm) sm.style.opacity = level > 0.08 ? 0 : 1; }
  $("avatarWrap").style.setProperty("--pulse", (level * 14).toFixed(1) + "px");
}

// ───────────────────────── Journal ─────────────────────────
function addMsg(role, text) {
  const d = document.createElement("div");
  d.className = "msg " + (role === "user" ? "user" : role === "assistant" ? "bot" : "err");
  d.textContent = text;
  $("log").appendChild(d);
  $("log").scrollTop = $("log").scrollHeight;
  return d;
}
const setStatus = (t) => { $("status").textContent = t || ""; };

// ───────────────────────── Voix (Piper dans le navigateur) ─────────────────────────
// Deux modèles : « upmc » (Jessica = 0, Pierre = 1) et « siwis » (Siwis = 2). Tailles exactes pour la progression.
const MODELS = {
  upmc:  { url: "voice/fr_FR-upmc-medium.onnx",  size: 76682529 },
  siwis: { url: "voice/fr_FR-siwis-medium.onnx", size: 63149190 },
};
const modelKey = () => (S.speaker === 2 ? "siwis" : "upmc");
let loadedKey = null;
let ttsReady = null, session = null, voiceCfg = null, phonemizeMod = null;

const setVoice = (t, retry) => { const v = $("voiceStatus"); v.textContent = t || ""; v.style.cursor = retry ? "pointer" : ""; v.onclick = retry ? () => { setVoice("Voix : nouvel essai…"); initTTS(); } : null; };

async function fetchCached(url, voiceSize, onProgress) {
  let cache = null;
  try { cache = await caches.open("confidente-voix-v1"); const hit = await cache.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch {}
  const res = await fetch(url);
  if (!res.ok) throw new Error("téléchargement refusé (" + res.status + ")");
  const total = +voiceSize || 0;
  const reader = res.body.getReader(); let data = new Uint8Array(total || 80e6), got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    if (got + value.length > data.length) { const n = new Uint8Array(Math.max(data.length * 2, got + value.length)); n.set(data.subarray(0, got)); data = n; }
    data.set(value, got); got += value.length; onProgress && total && onProgress(Math.min(1, got / total));
  }
  data = data.subarray(0, got);
  if (total && got !== total) throw new Error("téléchargement incomplet (" + Math.round(got / 1e6) + " Mo sur " + Math.round(total / 1e6) + ")");
  try { cache && await cache.put(url, new Response(data, { headers: { "Content-Type": "application/octet-stream" } })); } catch (e) { console.warn("cache voix", e); }
  return data;
}

function initTTS() {
  const key = modelKey();
  if (ttsReady && loadedKey === key) return ttsReady;
  loadedKey = key;
  const M = MODELS[key], old = session;
  session = null;
  const mine = ttsReady = (async () => {
    let step = "moteur";
    try {
      ort.env.wasm.wasmPaths = new URL("vendor/", location.href).href;
      ort.env.wasm.numThreads = 1;
      step = "réglages de la voix";
      const cfg = await (await fetch(M.url + ".json")).json();
      step = "phonétiseur";
      phonemizeMod = await import("./vendor/piper_phonemize.mjs");
      step = "téléchargement";
      const buf = await fetchCached(M.url, M.size, (p) => setVoice(`Voix : téléchargement ${Math.round(p * 100)} % (une seule fois, garde la page ouverte)`));
      step = "préparation";
      setVoice("Voix : préparation…");
      if (old) { try { await old.release(); } catch {} }
      const sess = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] });
      if (loadedKey !== key) { try { await sess.release(); } catch {} return ttsReady; } // voix changée entre-temps
      session = sess; voiceCfg = cfg;
      step = "premier essai";
      await synthRaw("Bonjour.");
      setVoice("");
    } catch (e) {
      if (loadedKey === key) setVoice(`⚠️ Voix indisponible (${step} : ${e && e.message || e}). Toucher ici pour réessayer.`, true);
      throw e;
    }
  })();
  mine.catch((e) => { if (ttsReady === mine) { ttsReady = null; loadedKey = null; } console.error(e); });
  return mine;
}

function phonemize(text) {
  return new Promise((resolve, reject) => {
    phonemizeMod.createPiperPhonemize({
      print: (l) => { try { resolve(JSON.parse(l).phoneme_ids); } catch (e) { reject(e); } },
      printErr: (l) => console.warn("phonemize:", l),
      locateFile: (f) => new URL("vendor/" + f, location.href).href,
    }).then((m) => { setTimeout(() => reject(new Error("phonétiseur sans réponse")), 20000); return m.callMain(["-l", voiceCfg.espeak.voice, "--input", JSON.stringify([{ text }]), "--espeak_data", "/espeak-ng-data"]); })
      .catch(reject);
  });
}

async function synth(text) { await initTTS(); return synthRaw(text); }
async function synthRaw(text) {
  const ids = await phonemize(text);
  const feeds = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)])),
    scales: new ort.Tensor("float32", Float32Array.from([S.expr, S.rate, S.rhythm])),
  };
  if (session.inputNames.includes("sid")) feeds.sid = new ort.Tensor("int64", BigInt64Array.from([BigInt(S.speaker === 1 ? 1 : 0)]));
  const out = await session.run(feeds);
  return { pcm: out.output.data, rate: voiceCfg.audio.sample_rate };
}

const cleanForSpeech = (t) => t
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u2010\u2011]/g, "-").replace(/[\u00A0\u202F\u2009]/g, " ")
  .replace(/[*_#`~>|]/g, " ")
  .replace(/\p{Extended_Pictographic}|️|‍/gu, " ")
  .replace(/\s+/g, " ").trim();

// ───────────────────────── Lecture audio + file d'attente ─────────────────────────
let actx = null, analyser = null, playing = null, speakGen = 0;
let queue = Promise.resolve(), pending = 0;
function audio() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = actx.createAnalyser(); analyser.fftSize = 512; analyser.connect(actx.destination);
    const buf = new Uint8Array(analyser.fftSize);
    (function tick() {
      analyser.getByteTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
      setMouth(playing ? Math.min(1, Math.sqrt(s / buf.length) * 5) : 0);
      requestAnimationFrame(tick);
    })();
  }
  if (actx.state === "suspended") actx.resume();
  return actx;
}
function play({ pcm, rate }, gen) {
  return new Promise((resolve) => {
    if (gen !== speakGen) return resolve();
    const ctx = audio();
    const b = ctx.createBuffer(1, pcm.length + Math.round(rate * S.pause), rate); // pause après la phrase
    b.getChannelData(0).set(pcm);
    const src = ctx.createBufferSource(); src.buffer = b; src.connect(analyser);
    playing = src; src.onended = () => { if (playing === src) playing = null; resolve(); };
    src.start();
  });
}
// Enfile une phrase : la synthèse démarre tout de suite, la lecture attend son tour.
function speak(text) {
  text = cleanForSpeech(text);
  if (!text || S.mute) return;
  const gen = speakGen; pending++;
  const audioP = synth(text).catch((e) => { console.error(e); if (session) setVoice("⚠️ Voix : " + (e && e.message || e)); return null; });
  queue = queue.then(async () => {
    const a = await audioP;
    if (a && gen === speakGen) { setStatus(""); await play(a, gen); }
  }).finally(() => { pending--; });
}
function stopSpeaking() {
  speakGen++;
  if (playing) { try { playing.stop(); } catch {} playing = null; }
}

// ───────────────────────── IA (Groq, réponse en flux) ─────────────────────────
const GROQ = "https://api.groq.com/openai/v1";
let busy = false, aborter = null;

async function listModels() {
  const r = await fetch(GROQ + "/models", { headers: { Authorization: "Bearer " + S.key } });
  if (!r.ok) throw new Error(r.status === 401 ? "Clé API refusée." : "Erreur " + r.status);
  const ids = (await r.json()).data.map((m) => m.id)
    .filter((id) => !/whisper|tts|guard|embed|playai|orpheus|speech|safeguard/i.test(id)).sort();
  return ids;
}
function pickDefaultModel(ids) {
  return ids.find((i) => /llama-3\.3-70b/.test(i)) || ids.find((i) => /70b|120b/.test(i)) || ids.find((i) => /llama/.test(i)) || ids[0] || "";
}
async function refreshModels() {
  if (!S.key) { $("modelHint").textContent = "Renseigne d'abord la clé."; return; }
  $("modelHint").textContent = "Chargement…";
  try {
    const ids = await listModels();
    if (!S.model || !ids.includes(S.model)) { S.model = pickDefaultModel(ids); saveS(); }
    $("sModel").innerHTML = ids.map((i) => `<option${i === S.model ? " selected" : ""}>${i}</option>`).join("");
    $("modelHint").textContent = ids.length + " modèles disponibles.";
  } catch (e) { $("modelHint").textContent = e.message; }
}

async function ask(userText) {
  userText = userText.trim();
  if (!userText || busy) return;
  if (!S.key) { openSettings(); addMsg("err", "Il manque la clé API Groq (Réglages › Intelligence)."); return; }
  audio(); stopSpeaking(); stopListening();
  busy = true; $("mic").disabled = true;
  history.push({ role: "user", content: userText }); saveH(); addMsg("user", userText);
  if (!S.mute) initTTS();
  setStatus(`${S.bot} réfléchit…`);
  const bubble = addMsg("assistant", "…");
  let full = "", buf = "", raw = "";
  const flush = (final) => {
    // Découpe en phrases pour commencer à parler sans attendre la fin de la réponse.
    for (;;) {
      const m = buf.match(/^([\s\S]{25,}?[.!?…]+["»)]*)(\s+)/);
      if (!m) break;
      speak(m[1]); buf = buf.slice(m[0].length);
    }
    if (final && buf.trim()) { speak(buf); buf = ""; }
  };
  try {
    if (!S.model) { S.model = pickDefaultModel(await listModels()); saveS(); }
    aborter = new AbortController();
    // Modèles « à raisonnement » : on limite la réflexion pour répondre vite et on ne garde que la réponse.
    const extra = /gpt-oss/i.test(S.model) ? { reasoning_effort: "low", include_reasoning: false }
      : /qwen|deepseek/i.test(S.model) ? { reasoning_effort: "none", reasoning_format: "hidden" } : {};
    const call = (more) => fetch(GROQ + "/chat/completions", {
      method: "POST", signal: aborter.signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + S.key },
      body: JSON.stringify({
        model: S.model, stream: true, temperature: 0.8, max_tokens: 1200, ...more,
        messages: [{ role: "system", content: sysPrompt() }, ...history.slice(-30)],
      }),
    });
    let res = await call(extra);
    if (res.status === 400 && Object.keys(extra).length) res = await call({}); // réglage non reconnu : on réessaie sans
    if (!res.ok) {
      let detail = ""; try { detail = (await res.json()).error.message; } catch {}
      throw new Error(res.status === 401 ? "Clé API Groq refusée : vérifie-la dans les réglages."
        : res.status === 429 ? "Limite gratuite atteinte pour le moment. Réessaie dans quelques minutes."
        : `Erreur de l'IA (${res.status}). ${detail}`);
    }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let sse = "";
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      sse += dec.decode(value, { stream: true });
      const lines = sse.split("\n"); sse = lines.pop();
      for (const line of lines) {
        const l = line.trim();
        if (!l.startsWith("data:")) continue;
        const data = l.slice(5).trim(); if (data === "[DONE]") continue;
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content || "";
          if (delta) {
            raw += delta;
            const clean = raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").replace(/^\s+/, "");
            if (clean.length > full.length) { buf += clean.slice(full.length); full = clean; bubble.textContent = full; $("log").scrollTop = $("log").scrollHeight; flush(false); }
          }
        } catch {}
      }
    }
    flush(true);
    if (!full) throw new Error("Réponse vide de l'IA.");
    history.push({ role: "assistant", content: full }); saveH();
    if (!S.mute) setStatus("");
  } catch (e) {
    if (e.name !== "AbortError") { bubble.remove(); addMsg("err", e.message || String(e)); }
    else if (full) { history.push({ role: "assistant", content: full }); saveH(); } else bubble.remove();
    setStatus("");
  } finally {
    busy = false; aborter = null; $("mic").disabled = false;
    const gen = speakGen;
    queue.then(() => { if (S.hands && gen === speakGen && !busy && !$("settings").classList.contains("open")) startListening(); });
  }
}

// ───────────────────────── Écoute (reconnaissance vocale du navigateur) ─────────────────────────
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false;
function startListening() {
  if (!SR) { addMsg("err", "Ce navigateur ne propose pas la reconnaissance vocale. Utilise Chrome, ou écris ton message."); return; }
  if (listening || busy) return;
  audio(); stopSpeaking();
  rec = new SR(); rec.lang = "fr-FR"; rec.interimResults = true; rec.continuous = false;
  let finalText = "";
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
    }
    setStatus(finalText + interim || "Je t'écoute…");
  };
  rec.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") addMsg("err", "Micro refusé : autorise le micro pour ce site dans le navigateur.");
    else if (e.error !== "no-speech" && e.error !== "aborted") addMsg("err", "Reconnaissance vocale : " + e.error);
  };
  rec.onend = () => { listening = false; $("mic").classList.remove("on"); setStatus(""); if (finalText.trim()) ask(finalText); };
  listening = true; $("mic").classList.add("on"); setStatus("Je t'écoute…");
  try { rec.start(); } catch { listening = false; $("mic").classList.remove("on"); }
}
function stopListening() { if (rec && listening) { try { rec.stop(); } catch {} } }

// ───────────────────────── Interface ─────────────────────────
$("mic").onclick = () => (listening ? stopListening() : startListening());
$("send").onclick = () => { const v = $("txt").value; $("txt").value = ""; ask(v); };
$("txt").onkeydown = (e) => { if (e.key === "Enter") $("send").click(); };
$("avatarWrap").onclick = () => { if (aborter) aborter.abort(); stopSpeaking(); setStatus(""); };

function chips(el, options, cur, onPick, swatch) {
  el.innerHTML = "";
  for (const [val, label] of options) {
    const b = document.createElement("button");
    b.className = (swatch ? "sw" : "chip") + (val === cur ? " sel" : "");
    if (swatch) { b.style.background = val; b.title = label; b.setAttribute("aria-label", label); } else b.textContent = label;
    b.onclick = () => { onPick(val); saveS(); renderAvatar(); buildAvatarOpts(); };
    el.appendChild(b);
  }
}
function buildAvatarOpts() {
  const groups = [
    ["Peau", "skin", true, [["#fbe0cc", "Très claire"], ["#f2c9a5", "Claire"], ["#dba77e", "Mate"], ["#b07a50", "Brune"], ["#7a4e30", "Foncée"]]],
    ["Coiffure", "style", false, [["court", "Court"], ["milong", "Mi-long"], ["long", "Long"], ["chignon", "Chignon"], ["aucun", "Sans"]]],
    ["Cheveux", "hair", true, [["#1f1a17", "Noir"], ["#5a3825", "Châtain"], ["#8a5a2b", "Châtain clair"], ["#d9b36c", "Blond"], ["#a4442a", "Roux"], ["#b9b6b0", "Gris"], ["#7d5fd0", "Violet"]]],
    ["Yeux", "eyes", true, [["#4a3223", "Marron"], ["#5b7a4a", "Vert"], ["#4a78a8", "Bleu"], ["#7a8a92", "Gris"]]],
    ["Vêtement", "top", true, [["#b48cf2", "Lilas"], ["#e2748a", "Rose"], ["#5fa8a0", "Turquoise"], ["#e0b354", "Ocre"], ["#f1eef9", "Blanc"], ["#2a2640", "Nuit"]]],
    ["Fond", "bg", true, [["#3a3358", "Prune"], ["#24465a", "Bleu nuit"], ["#3d5545", "Forêt"], ["#6b4a4a", "Terre"], ["#d9c9e8", "Lavande"], ["#f3e3c8", "Sable"]]],
  ];
  const root = $("avatarOpts"); root.innerHTML = "";
  for (const [label, key, swatch, opts] of groups) {
    const l = document.createElement("label"); l.textContent = label; root.appendChild(l);
    const row = document.createElement("div"); row.className = "row"; root.appendChild(row);
    chips(row, opts, S.avatar[key], (v) => { S.avatar[key] = v; S.image = ""; }, swatch);
  }
}
function syncVoiceRow() {
  for (const b of $("voiceRow").children) b.classList.toggle("sel", +b.dataset.v === S.speaker);
  $("rateLbl").textContent = S.rate.toFixed(2); $("exprLbl").textContent = S.expr.toFixed(2);
  $("rhythmLbl").textContent = S.rhythm.toFixed(2); $("pauseLbl").textContent = S.pause.toFixed(2) + " s";
}
function openSettingsValues() { $("sRate").value = S.rate; $("sExpr").value = S.expr; $("sRhythm").value = S.rhythm; $("sPause").value = S.pause; syncVoiceRow(); }
function openSettings() {
  stopSpeaking(); stopListening();
  $("sBot").value = S.bot; $("sUser").value = S.user; $("sPrompt").value = sysPrompt();
  $("sKey").value = S.key; openSettingsValues(); $("sHands").checked = S.hands; $("sMute").checked = S.mute;
  $("sModel").innerHTML = S.model ? `<option selected>${S.model}</option>` : "";
  syncVoiceRow(); buildAvatarOpts(); renderAvatar();
  $("settings").classList.add("open");
  if (S.key) refreshModels();
}
function closeSettings() {
  const oldDefault = DEFAULT_PROMPT(S.bot, S.user);
  S.bot = $("sBot").value.trim() || DEFAULTS.bot; S.user = $("sUser").value.trim();
  const p = $("sPrompt").value.trim();
  S.prompt = p === oldDefault.trim() ? "" : p; // tant que le texte par défaut n'est pas modifié, il suit les prénoms
  S.key = $("sKey").value.trim(); S.model = $("sModel").value || S.model;
  S.hands = $("sHands").checked; S.mute = $("sMute").checked;
  saveS(); renderAvatar(); $("settings").classList.remove("open");
}
$("openSettings").onclick = openSettings;
$("closeSettings").onclick = closeSettings;
$("resetPrompt").onclick = () => { $("sPrompt").value = DEFAULT_PROMPT($("sBot").value.trim() || DEFAULTS.bot, $("sUser").value.trim()); };
// Enregistrement immédiat à chaque frappe, sans attendre la fermeture des réglages.
function liveSave() {
  const oldDefault = DEFAULT_PROMPT(S.bot, S.user).trim();
  const promptWasDefault = !S.prompt || $("sPrompt").value.trim() === oldDefault;
  S.bot = $("sBot").value.trim() || DEFAULTS.bot; S.user = $("sUser").value.trim();
  S.prompt = promptWasDefault ? "" : $("sPrompt").value.trim();
  S.key = $("sKey").value.trim();
  S.hands = $("sHands").checked; S.mute = $("sMute").checked;
  saveS(); $("savedHint").textContent = storageOK() ? "Enregistré ✓" : "⚠️ Enregistrement impossible sur ce navigateur";
}
function storageOK() {
  try { return JSON.parse(localStorage.getItem("conf_settings") || "{}").key === S.key; } catch { return false; }
}
for (const id of ["sBot", "sUser", "sKey", "sHands", "sMute"]) $(id).addEventListener("input", liveSave);
$("sPrompt").addEventListener("input", () => { S.prompt = $("sPrompt").value.trim(); saveS(); });
$("sKey").onchange = () => { liveSave(); refreshModels(); };
$("loadModels").onclick = () => { S.key = $("sKey").value.trim(); saveS(); refreshModels(); };
$("sModel").onchange = () => { S.model = $("sModel").value; saveS(); };
$("sRate").oninput = () => { S.rate = +$("sRate").value; saveS(); syncVoiceRow(); };
for (const [id, key] of [["sExpr", "expr"], ["sRhythm", "rhythm"], ["sPause", "pause"]]) $(id).oninput = () => { S[key] = +$(id).value; saveS(); syncVoiceRow(); };
$("resetVoice").onclick = () => { S.rate = 1.06; S.expr = 0.667; S.rhythm = 0.8; S.pause = 0.45; saveS(); openSettingsValues(); };
for (const b of $("voiceRow").children) b.onclick = () => { stopSpeaking(); S.speaker = +b.dataset.v; saveS(); syncVoiceRow(); if (!S.mute) initTTS().catch(() => {}); };
$("testVoice").onclick = () => { audio(); stopSpeaking(); const m = S.mute; S.mute = false; speak("Bonsoir. Je suis contente de te retrouver."); speak("Comment s'est passée ta journée ? Prends ton temps, je t'écoute."); S.mute = m; };
$("pickImg").onclick = () => $("imgFile").click();
$("dropImg").onclick = () => { S.image = ""; saveS(); renderAvatar(); };
$("imgFile").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  const img = new Image();
  img.onload = () => { // recadrage carré centré, 512 px, pour tenir dans le stockage local
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const s = Math.min(img.width, img.height);
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512);
    S.image = c.toDataURL("image/jpeg", 0.85); saveS(); renderAvatar(); URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(f); e.target.value = "";
};
$("clearHist").onclick = () => {
  if (!confirm("Effacer définitivement toute la conversation ?")) return;
  history = []; saveH(); $("log").innerHTML = "";
};

// ───────────────────────── Démarrage ─────────────────────────
renderAvatar();
for (const m of history.slice(-60)) addMsg(m.role, m.content);
if (!SR) $("mic").title = "Reconnaissance vocale indisponible dans ce navigateur";
try { localStorage.setItem("conf_test", "1"); localStorage.removeItem("conf_test"); }
catch { addMsg("err", "⚠️ Ce navigateur bloque l'enregistrement local : les réglages seront perdus à la fermeture. Évite la navigation privée."); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if (!S.key) addMsg("err", "Bienvenue. Ouvre les réglages (⚙️) pour saisir ta clé Groq, choisir l'avatar et la voix.");
if (!S.mute) initTTS().catch(() => {});
window.__conf = { synth, speak, initTTS, ask, S }; // pour les essais
