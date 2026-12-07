/* Case par Case — reconnaissance vocale Whisper, dans un worker pour ne pas ralentir l'appli.
   Le modèle est téléchargé une seule fois puis gardé par le navigateur. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
env.allowLocalModels = false;
const MODELS = { tiny: 'onnx-community/whisper-tiny', base: 'onnx-community/whisper-base', small: 'onnx-community/whisper-small' };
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
    { device, dtype: device === 'webgpu' ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8', progress_callback });
  loading = (async () => {
    let dev = 'wasm';
    if (self.navigator && navigator.gpu) { try { const ad = await navigator.gpu.requestAdapter(); if (ad) dev = 'webgpu'; } catch (e) {} }
    try { asr = await tryLoad(dev); } catch (e) { if (dev === 'webgpu') { dev = 'wasm'; asr = await tryLoad('wasm'); } else throw e; }
    postMessage({ type: 'ready', device: dev });
  })();
  try { await loading; } finally { loading = null; }
}
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'load') { await ensure(m.model); return; }
    if (m.type === 'run') {
      await ensure(m.model);
      const out = await asr(m.pcm, { language: 'french', task: 'transcribe', return_timestamps: true, max_new_tokens: 240 });
      const dur = m.pcm.length / 16000;
      const chunks = (out.chunks && out.chunks.length ? out.chunks : [{ timestamp: [0, dur], text: out.text || '' }])
        .map((c) => ({ s: c.timestamp[0] || 0, e: c.timestamp[1] == null ? dur : c.timestamp[1], text: (c.text || '').trim() }));
      postMessage({ type: 'done', id: m.id, chunks, dur });
    }
  } catch (err) { postMessage({ type: 'error', id: m.id, msg: String(err && err.message || err) }); }
};
