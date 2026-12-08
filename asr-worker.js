/* Case par Case — reconnaissance vocale Whisper, dans un worker pour ne pas ralentir l'appli.
   Le modèle est téléchargé une seule fois puis gardé par le navigateur. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
env.allowLocalModels = false;
const MODELS = { tiny: 'onnx-community/whisper-tiny', base: 'onnx-community/whisper-base', small: 'onnx-community/whisper-small', turbo: 'onnx-community/whisper-large-v3-turbo_timestamped' }; // « _timestamped » : donne aussi l'heure de chaque mot
let asr = null, cur = '', loading = null;
const files = new Map();
async function ensure(model) {
  if (asr && cur === model) return;
  if (loading && cur === model) return loading;
  cur = model; asr = null; files.clear();
  const progress_callback = (p) => {
    if (p.status === 'progress' && p.total) { files.set(p.file, [p.loaded, p.total]); let a = 0, b = 0; for (const [x, y] of files.values()) { a += x; b += y; } postMessage({ type: 'progress', pct: Math.round(100 * a / b), mb: Math.round(b / 1e6) }); }
  };
  const tryLoad = async (device) => pipeline('automatic-speech-recognition', MODELS[model] || MODELS.base,
    { device, dtype: device === 'webgpu' ? { encoder_model: model === 'turbo' ? 'fp16' : 'fp32', decoder_model_merged: 'q4' } : 'q8', progress_callback });
  loading = (async () => {
    let dev = 'wasm';
    if (self.navigator && navigator.gpu) { try { const ad = await navigator.gpu.requestAdapter(); if (ad) dev = 'webgpu'; } catch (e) {} }
    try { asr = await tryLoad(dev); } catch (e) { if (dev === 'webgpu') { dev = 'wasm'; asr = await tryLoad('wasm'); } else throw e; }
    postMessage({ type: 'ready', device: dev });
  })();
  try { await loading; } finally { loading = null; }
}
// Préparation précise : on pilote le modèle nous-mêmes pour lui donner une invite (noms propres du livre + les phrases
// qui précèdent, comme le fait Whisper d'origine) et récupérer l'heure de chaque mot (alignement par attention croisée).
async function gen(m) {
  const tok = asr.tokenizer, idOf = (x) => tok.convert_tokens_to_ids([x])[0];
  const SOT = idOf('<|startoftranscript|>'), FR = idOf('<|fr|>'), TRN = idOf('<|transcribe|>'), NOTS = idOf('<|notimestamps|>'), PREV = idOf('<|startofprev|>'), EOT = idOf('<|endoftext|>');
  const feats = (await asr.processor(m.pcm)).input_features;
  let pids = m.prompt ? tok.encode(' ' + m.prompt.trim(), { add_special_tokens: false }) : [];
  if (pids.length > 200) pids = pids.slice(-200);
  const dec = (pids.length ? [PREV, ...pids] : []).concat([SOT, FR, TRN, NOTS]);
  const opts = { inputs: feats, decoder_input_ids: [dec], max_new_tokens: Math.max(64, 444 - dec.length), return_token_timestamps: true, num_frames: Math.min(3000, Math.ceil(m.pcm.length / 160)) };
  if (m.temperature) Object.assign(opts, { do_sample: true, temperature: m.temperature, top_k: 0 });
  const out = await asr.model.generate(opts);
  const seq = Array.from(out.sequences.tolist()[0], Number), ts = Array.from(out.token_timestamps.tolist()[0], Number);
  // Mots : un jeton qui commence par une espace ouvre un mot ; la ponctuation et l'apostrophe se collent au mot précédent
  const words = []; let cur = null;
  for (let i = dec.length; i < seq.length; i++) {
    const id = seq[i]; if (id >= EOT) continue;
    const piece = tok.decode([id]);
    const opens = /^\s/.test(piece) && !/^\s*[,.;:!?…)»]/.test(piece);
    if (!cur || opens) { if (cur) words.push(cur); cur = { ids: [id], s: ts[i] }; } else cur.ids.push(id);
  }
  if (cur) words.push(cur);
  return { words: words.map((w) => ({ w: tok.decode(w.ids).trim(), s: w.s })).filter((w) => w.w), dur: m.pcm.length / 16000 };
}
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'load') { await ensure(m.model); return; }
    if (m.type === 'gen') { await ensure(m.model); postMessage({ type: 'done', id: m.id, ...(await gen(m)) }); return; }
    if (m.type === 'run') {
      await ensure(m.model);
      const dur = m.pcm.length / 16000;
      const opts = { language: 'french', task: 'transcribe', return_timestamps: m.words ? 'word' : true, max_new_tokens: 240 };
      const toChunks = (out) => (out.chunks && out.chunks.length ? out.chunks : [{ timestamp: [0, dur], text: out.text || '' }])
        .map((c) => ({ s: c.timestamp[0] || 0, e: c.timestamp[1] == null ? dur : c.timestamp[1], text: m.words ? (c.text || '') : (c.text || '').trim() }));
      // Boucle de répétition (« Il l'utilisait. » ×30) : un même bout de phrase revient 3 fois de suite, ou une même phrase plusieurs fois
      const reps = (ch) => {
        const all = ch.map((c) => c.text).join(' ').toLowerCase().replace(/\s+/g, ' ');
        let r = /(\S.{3,80}?)(?:\s+\1){2,}/.test(all) ? 3 : 0;
        if (!m.words) { const seen = new Map(); for (const c of ch) { const k = c.text.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g, ' ').trim(); if (!k) continue; const n = (seen.get(k) || 0) + 1; seen.set(k, n); if (n > 1) r++; } }
        return r;
      };
      let chunks = toChunks(await asr(m.pcm, opts));
      // On recommence alors en laissant un peu de hasard au modèle (comme le fait Whisper d'origine)
      for (const temperature of [0.3, 0.6]) {
        if (reps(chunks) < 2) break;
        try { const alt = toChunks(await asr(m.pcm, { ...opts, do_sample: true, temperature })); if (reps(alt) < reps(chunks)) chunks = alt; } catch (e) { break; }
      }
      postMessage({ type: 'done', id: m.id, chunks, dur });
    }
  } catch (err) { postMessage({ type: 'error', id: m.id, msg: String(err && err.message || err) }); }
};
