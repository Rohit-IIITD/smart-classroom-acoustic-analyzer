// --- Live Browser Web Audio DSP & Audio Preview Helpers ---
function bindAudioUploadPreview(inputId, key) {
  const inputEl = document.getElementById(inputId);
  const wrapEl = document.getElementById(`preview${key}Wrap`);
  const nameEl = document.getElementById(`preview${key}Name`);
  const audioEl = document.getElementById(`audio${key}Player`);

  inputEl.addEventListener("change", () => {
    const file = inputEl.files[0];
    if (!file) {
      wrapEl.classList.remove("visible");
      return;
    }
    if (uploadedAudioUrls[key]) URL.revokeObjectURL(uploadedAudioUrls[key]);
    const url = URL.createObjectURL(file);
    uploadedAudioUrls[key] = url;
    nameEl.textContent = `▶ ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    audioEl.src = url;
    wrapEl.classList.add("visible");
  });
}

function float32ToWavBlob(samples, sr) {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  view.setUint32(8, "WAVE");
  view.setUint32(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);
  let offset = 44;
  for (let i = 0; i < numSamples; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function setSyntheticPreview(key, label, samples, sr) {
  if (uploadedAudioUrls[key]) URL.revokeObjectURL(uploadedAudioUrls[key]);
  const blob = float32ToWavBlob(samples, sr);
  const url = URL.createObjectURL(blob);
  uploadedAudioUrls[key] = url;
  document.getElementById(`preview${key}Name`).textContent = `▶ ${label}`;
  document.getElementById(`audio${key}Player`).src = url;
  document.getElementById(`preview${key}Wrap`).classList.add("visible");
}

async function decodeFile(file, audioCtx) {
  const buf = await file.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(buf);
  return { data: decoded.getChannelData(0), sr: decoded.sampleRate, duration: decoded.duration };
}

// --- Digital Biquad Filter Bank (Butterworth & IEC 61672 A-Weighting) ---
function applyBiquad(samples, b0, b1, b2, a1, a2) {
  const out = new Float32Array(samples.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    out[i] = y0;
    x2 = x1; x1 = x0;
    y2 = y1; y1 = y0;
  }
  return out;
}

function designLowpass(fc, sr, Q = Math.SQRT1_2) {
  const w0 = (2 * Math.PI * fc) / sr;
  const cosw = Math.cos(w0), sinw = Math.sin(w0);
  const alpha = sinw / (2 * Q);
  const a0 = 1 + alpha;
  return [(1 - cosw) / (2 * a0), (1 - cosw) / a0, (1 - cosw) / (2 * a0), (-2 * cosw) / a0, (1 - alpha) / a0];
}

function designHighpass(fc, sr, Q = Math.SQRT1_2) {
  const w0 = (2 * Math.PI * fc) / sr;
  const cosw = Math.cos(w0), sinw = Math.sin(w0);
  const alpha = sinw / (2 * Q);
  const a0 = 1 + alpha;
  return [(1 + cosw) / (2 * a0), -(1 + cosw) / a0, (1 + cosw) / (2 * a0), (-2 * cosw) / a0, (1 - alpha) / a0];
}

function filterSpeechBand(samples, sr) {
  // 4th-order Butterworth bandpass (300 Hz - 3400 Hz)
  let x = applyBiquad(samples, ...designHighpass(300, sr, 0.5412));
  x = applyBiquad(x, ...designHighpass(300, sr, 1.3066));
  x = applyBiquad(x, ...designLowpass(3400, sr, 0.5412));
  x = applyBiquad(x, ...designLowpass(3400, sr, 1.3066));
  return x;
}

function filterOctave1kHz(samples, sr) {
  // ISO 3382-1 1 kHz octave band (707.1 Hz - 1414.2 Hz)
  let x = applyBiquad(samples, ...designHighpass(707.1, sr, 0.5412));
  x = applyBiquad(x, ...designHighpass(707.1, sr, 1.3066));
  x = applyBiquad(x, ...designLowpass(1414.2, sr, 0.5412));
  x = applyBiquad(x, ...designLowpass(1414.2, sr, 1.3066));
  return x;
}

function filterAWeighting(samples, sr) {
  // IEC 61672-1 A-weighting cascaded biquads via bilinear transform (normalized to 0 dB at 1 kHz)
  const f1 = 20.598997, f2 = 107.65265, f3 = 737.86223, f4 = 12194.217;
  const w1 = 2 * sr * Math.tan(Math.PI * f1 / sr);
  const w2 = 2 * sr * Math.tan(Math.PI * f2 / sr);
  const w3 = 2 * sr * Math.tan(Math.PI * f3 / sr);
  const w4 = 2 * sr * Math.tan(Math.PI * f4 / sr);
  const k = 2 * sr;

  // Stage 1: two highpass poles at f1 (s^2 / (s + w1)^2)
  const a0_1 = (k + w1) * (k + w1);
  const s1 = applyBiquad(samples, (k * k) / a0_1, (-2 * k * k) / a0_1, (k * k) / a0_1, (2 * (w1 * w1 - k * k)) / a0_1, ((w1 - k) * (w1 - k)) / a0_1);

  // Stage 2: two highpass poles at f2 and f3 (s^2 / ((s + w2)(s + w3)))
  const a0_2 = (k + w2) * (k + w3);
  const s2 = applyBiquad(s1, (k * k) / a0_2, (-2 * k * k) / a0_2, (k * k) / a0_2, (2 * w2 * w3 - 2 * k * k) / a0_2, ((w2 - k) * (w3 - k)) / a0_2);

  // Stage 3: two lowpass poles at f4 (w4^2 / (s + w4)^2) with 1 kHz normalization (+2.0 dB = 1.2589)
  const a0_3 = (k + w4) * (k + w4);
  const g = 1.2589254 * (w4 * w4);
  return applyBiquad(s2, g / a0_3, (2 * g) / a0_3, g / a0_3, (2 * (w4 * w4 - k * k)) / a0_3, ((w4 - k) * (w4 - k)) / a0_3);
}

function rmsPower(arr) {
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i] * arr[i];
  return sum / Math.max(1, arr.length);
}

function peakAmplitude(arr) {
  let peak = 0;
  for (let i = 0; i < arr.length; i++) {
    const a = Math.abs(arr[i]);
    if (a > peak) peak = a;
  }
  return peak;
}

function computeC50AndRt60(irRaw, sr) {
  // Filter IR into 1 kHz octave band per ISO 3382-1
  const ir = filterOctave1kHz(irRaw, sr);
  let peak = 0;
  for (let i = 0; i < ir.length; i++) {
    const a = Math.abs(ir[i]);
    if (a > peak) peak = a;
  }
  // ISO 3382-1 onset: first sample within -20 dB (0.1x amplitude) of peak
  const thresh = peak * 0.1;
  let onset = 0;
  for (let i = 0; i < ir.length; i++) {
    if (Math.abs(ir[i]) >= thresh) { onset = i; break; }
  }

  // Estimate stationary noise floor power from pre-onset or final 15% tail
  let noiseFloorPow = 0;
  const preSamples = Math.max(0, onset - Math.floor(0.01 * sr));
  if (preSamples > Math.floor(0.05 * sr)) {
    for (let i = 0; i < preSamples; i++) noiseFloorPow += ir[i] * ir[i];
    noiseFloorPow /= preSamples;
  } else {
    const tailStart = Math.floor(ir.length * 0.85);
    const tailCount = Math.max(1, ir.length - tailStart);
    for (let i = tailStart; i < ir.length; i++) noiseFloorPow += ir[i] * ir[i];
    noiseFloorPow /= tailCount;
  }

  // Peak-to-noise-floor Impulse Dynamic Range (INR)
  const peakPow = peak * peak;
  const dynamicRange = 10 * Math.log10((peakPow + 1e-12) / (noiseFloorPow + 1e-12));

  // Noise-compensated C50 (early 0-50 ms vs late 50 ms - truncation)
  const n50 = Math.floor(0.05 * sr);
  const maxLen = Math.min(ir.length, onset + Math.floor(2.0 * sr));
  let eEarly = 0, eLate = 0;
  for (let i = onset; i < maxLen; i++) {
    const eComp = Math.max(0, ir[i] * ir[i] - noiseFloorPow);
    if (i - onset < n50) eEarly += eComp; else eLate += eComp;
  }
  const c50 = 10 * Math.log10((eEarly + 1e-12) / (eLate + 1e-12));
  const totalE = eEarly + eLate + 1e-12;
  const earlyPct = (eEarly / totalE) * 100;
  const latePct = (eLate / totalE) * 100;

  // Noise-compensated Schroeder Backward Integration (truncated at noise knee)
  const len = maxLen - onset;
  const edc = new Float64Array(len);
  let acc = 0;
  for (let i = len - 1; i >= 0; i--) {
    const eComp = Math.max(0, ir[onset + i] * ir[onset + i] - noiseFloorPow);
    acc += eComp;
    edc[i] = acc;
  }
  const e0 = edc[0] || 1e-12;
  const edcDb = [];
  let t5 = -1, t25 = -1;
  const step = Math.max(1, Math.floor(len / 200));
  for (let i = 0; i < len; i++) {
    const db = 10 * Math.log10((edc[i] + 1e-12) / e0);
    if (t5 < 0 && db <= -5) t5 = i / sr;
    if (t25 < 0 && db <= -25) t25 = i / sr;
    if (i % step === 0) edcDb.push({ t: i / sr, db: Math.max(-65, db) });
  }
  // Refuse to guess RT60 if dynamic range < 15 dB or T20 slope invalid
  const hasValidT20 = (dynamicRange >= 15 && t5 >= 0 && t25 > t5);
  const rt60 = hasValidT20 ? 3.0 * (t25 - t5) : null;
  const tailLenSec = len / sr;
  return { c50, rt60, edcDb, dynamicRange, earlyPct, latePct, t5, t25, hasValidT20, tailLenSec, clapPeak: peak };
}

function fftRadix2(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
      tmp = im[i]; im[i] = im[j]; im[j] = tmp;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (-2 * Math.PI) / len;
    const wLenRe = Math.cos(ang);
    const wLenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1, wIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j], uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nextWRe;
      }
    }
  }
}

function computeNoiseSpectrum(noiseSamples, sr) {
  // Fast Radix-2 FFT Welch's averaged periodogram (50% overlapping Hann-windowed 2048-pt frames)
  const N = 2048;
  const hop = N / 2;
  const maxBin = Math.min(Math.floor((4000 * N) / sr), N / 2 - 1);
  const minBin = Math.max(1, Math.floor((40 * N) / sr));
  const psdAccum = new Float64Array(maxBin + 1);
  let numFrames = 0;

  const win = new Float64Array(N);
  let winPow = 0;
  for (let i = 0; i < N; i++) {
    win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
    winPow += win[i] * win[i];
  }

  // Cap analysis to first 15 seconds so long recordings finish in < 5 ms
  const usableLen = Math.min(noiseSamples.length, Math.floor(sr * 15));
  const re = new Float64Array(N);
  const im = new Float64Array(N);

  for (let start = 0; start + N <= Math.max(N, usableLen); start += hop) {
    for (let i = 0; i < N; i++) {
      const s = (start + i < usableLen) ? noiseSamples[start + i] : 0;
      re[i] = s * win[i];
      im[i] = 0;
    }
    fftRadix2(re, im);
    for (let k = minBin; k <= maxBin; k++) {
      psdAccum[k] += (re[k] * re[k] + im[k] * im[k]) / (N * winPow);
    }
    numFrames++;
    if (usableLen <= N) break;
  }

  const spectrum = [];
  for (let k = minBin; k <= maxBin; k++) {
    const avgPow = psdAccum[k] / Math.max(1, numFrames);
    const db = 10 * Math.log10(avgPow + 1e-12);
    spectrum.push({ f: (k * sr) / N, db });
  }
  const tonalPeaks = [];
  for (let i = 5; i < spectrum.length - 5; i++) {
    const neighborhood = [];
    for (let j = i - 5; j <= i + 5; j++) neighborhood.push(spectrum[j].db);
    neighborhood.sort((a, b) => a - b);
    const median = neighborhood[5];
    const cur = spectrum[i].db;
    if (cur - median > 6 && cur > spectrum[i - 1].db && cur >= spectrum[i + 1].db) {
      if (tonalPeaks.length === 0 || spectrum[i].f - tonalPeaks[tonalPeaks.length - 1].f > 35) {
        tonalPeaks.push({ f: Math.round(spectrum[i].f), db: cur, prominence: +(cur - median).toFixed(1) });
      }
    }
  }
  return { spectrum, tonalPeaks: tonalPeaks.slice(0, 5) };
}
