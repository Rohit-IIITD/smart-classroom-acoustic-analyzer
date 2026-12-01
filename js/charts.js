function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  return { ctx, w: rect.width, h: rect.height };
}

// --- Chart 1: Inverse Square Law + Critical Distance ---
function drawIslChart(seats, dc) {
  const canvas = document.getElementById("islChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 44, r: 16, t: 16, b: 30 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const xMin = 1.0, xMax = 11.0;
  const yMin = 52, yMax = 72;
  const tx = x => pad.l + ((x - xMin) / (xMax - xMin)) * pw;
  const ty = y => pad.t + ph - ((y - yMin) / (yMax - yMin)) * ph;

  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  for (let y = 55; y <= 70; y += 5) {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(y)); ctx.lineTo(w - pad.r, ty(y)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${y} dB`, 4, ty(y) + 4);
  }
  for (let x = 2; x <= 10; x += 2) {
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${x}m`, tx(x) - 8, h - 8);
  }

  if (dc >= xMin && dc <= xMax) {
    ctx.strokeStyle = "#7c3aed";
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tx(dc), pad.t); ctx.lineTo(tx(dc), h - pad.b); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#7c3aed"; ctx.font = "10px JetBrains Mono";
    ctx.fillText(`Dc=${dc.toFixed(2)}m`, tx(dc) + 4, h - pad.b - 6);
  }

  const ref = seats[1];
  ctx.strokeStyle = "#94a3b8";
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let d = 1.4; d <= 10.5; d += 0.3) {
    const y = ref.speechDb - 20 * Math.log10(d / ref.dist);
    if (d === 1.4) ctx.moveTo(tx(d), ty(y)); else ctx.lineTo(tx(d), ty(y));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#2563eb";
  seats.forEach(s => {
    ctx.beginPath();
    ctx.arc(tx(s.dist), ty(s.speechDb), 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.font = "11px Inter";
  ctx.fillStyle = "#2563eb"; ctx.fillText("● Measured Speech (Reverberant)", pad.l + 8, pad.t + 12);
  ctx.fillStyle = "#64748b"; ctx.fillText("--- Free-Field 1/r² (-6 dB/doubling)", pad.l + 8, pad.t + 26);
}

// --- Chart 2: Schroeder EDC ---
function drawEdcChart(seat) {
  const canvas = document.getElementById("edcChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 48, r: 20, t: 20, b: 36 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const tMax = Math.max(1.2, seat.rt60 * 1.4);
  const tx = t => pad.l + (t / tMax) * pw;
  const ty = db => pad.t + ((-db) / 65) * ph;

  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  for (let db = 0; db >= -60; db -= 10) {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(db)); ctx.lineTo(w - pad.r, ty(db)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${db} dB`, 4, ty(db) + 4);
  }
  for (let t = 0; t <= tMax; t += 0.25) {
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${t.toFixed(2)}s`, tx(t) - 12, h - 10);
  }

  ctx.strokeStyle = "#16a34a"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(tx(0.05), pad.t); ctx.lineTo(tx(0.05), h - pad.b); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#16a34a"; ctx.font = "11px Inter";
  ctx.fillText("50 ms (C50)", tx(0.05) + 5, pad.t + 14);

  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * tMax;
    const decay = Math.pow(10, (-6 * t) / seat.rt60);
    const floor = Math.pow(10, -4.4);
    const db = 10 * Math.log10(decay + floor);
    if (i === 0) ctx.moveTo(tx(t), ty(db)); else ctx.lineTo(tx(t), ty(db));
  }
  ctx.stroke();

  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
  const t5 = (5 / 60) * seat.rt60;
  const t25 = (25 / 60) * seat.rt60;
  ctx.beginPath();
  ctx.moveTo(tx(t5), ty(-5));
  ctx.lineTo(tx(t25), ty(-25));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#dc2626"; ctx.font = "11px Inter";
  ctx.fillText(`T20 Slope → RT60 = ${seat.rt60.toFixed(2)} s`, tx(t25) + 8, ty(-25));
}

// --- Chart 3: Welch Noise PSD ---
function drawPsdChart(humPeaks, avgDba) {
  const canvas = document.getElementById("psdChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 48, r: 20, t: 20, b: 36 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const fMin = 40, fMax = 4000;
  const tx = f => pad.l + ((Math.log10(f) - Math.log10(fMin)) / (Math.log10(fMax) - Math.log10(fMin))) * pw;
  const ty = db => pad.t + ph - ((db - (-85)) / 55) * ph;

  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  [-80, -70, -60, -50, -40, -30].forEach(db => {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(db)); ctx.lineTo(w - pad.r, ty(db)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${db}`, 12, ty(db) + 4);
  });
  [50, 100, 200, 500, 1000, 2000, 4000].forEach(f => {
    ctx.beginPath(); ctx.moveTo(tx(f), pad.t); ctx.lineTo(tx(f), h - pad.b); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(f >= 1000 ? `${f/1000}k` : `${f}`, tx(f) - 10, h - 10);
  });

  const baseShift = (avgDba - 40) * 0.6;
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2;
  ctx.beginPath();
  const pts = 180;
  for (let i = 0; i <= pts; i++) {
    const f = fMin * Math.pow(fMax / fMin, i / pts);
    let db = -52 - 9 * Math.log10(f / 100) + baseShift + Math.sin(i * 1.7) * 1.3;
    humPeaks.forEach(pk => {
      const dist = Math.abs(f - pk) / (pk * 0.045);
      if (dist < 3) db += 14 * Math.exp(-dist * dist);
    });
    if (i === 0) ctx.moveTo(tx(f), ty(db)); else ctx.lineTo(tx(f), ty(db));
  }
  ctx.stroke();

  humPeaks.forEach(pk => {
    const dbPeak = -52 - 9 * Math.log10(pk / 100) + baseShift + 14;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(tx(pk), ty(dbPeak), 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${pk}Hz`, tx(pk) - 14, ty(dbPeak) - 9);
  });

  document.getElementById("psdNote").textContent = humPeaks.length > 0
    ? `Detected narrowband tonal peaks at ${humPeaks.join(" Hz, ")} Hz (fan blade-pass / AC harmonics).`
    : `Clean broadband noise floor — no tonal fan/AC hum peaks detected above +6 dB threshold.`;
}

// --- Chart 4: Before/After Bar Chart ---
function drawBeforeAfterChart() {
  const onSeats = DATASETS.field_before.seats;
  const offSeats = DATASETS.field_after.seats;

  const avgOnSnr = onSeats.reduce((a, b) => a + b.snr, 0) / onSeats.length;
  const avgOffSnr = offSeats.reduce((a, b) => a + b.snr, 0) / offSeats.length;
  const avgOnDba = onSeats.reduce((a, b) => a + b.dba, 0) / onSeats.length;
  const avgOffDba = offSeats.reduce((a, b) => a + b.dba, 0) / offSeats.length;
  const goodOn = onSeats.filter(s => rateSeat(s.snr, s.c50) === "GOOD").length;
  const goodOff = offSeats.filter(s => rateSeat(s.snr, s.c50) === "GOOD").length;
  const room = "IIIT-Delhi Lecture Hall (C-101)";

  document.getElementById("baSub").textContent = `${room} · 9-Seat Speech SNR Comparison`;
  document.getElementById("baSummaryText").innerHTML =
    `Turning off ceiling fans reduced mean ambient noise by <strong>${(avgOnDba - avgOffDba).toFixed(1)} dB(A)</strong>, raising mean SNR from <strong>+${avgOnSnr.toFixed(1)} dB → +${avgOffSnr.toFixed(1)} dB</strong> and increasing GOOD seats from <strong>${goodOn}/9 → ${goodOff}/9</strong>.`;

  const canvas = document.getElementById("beforeAfterChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 44, r: 16, t: 24, b: 32 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const maxVal = Math.max(28, ...offSeats.map(s => s.snr + 3));
  const ty = v => pad.t + ph - (v / maxVal) * ph;

  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  for (let v = 0; v <= maxVal; v += 5) {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(v)); ctx.lineTo(w - pad.r, ty(v)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${v}dB`, 4, ty(v) + 4);
  }

  const groupW = pw / onSeats.length;
  const barW = Math.min(18, groupW * 0.34);
  onSeats.forEach((s, i) => {
    const cx = pad.l + i * groupW + groupW / 2;
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(cx - barW - 2, ty(s.snr), barW, h - pad.b - ty(s.snr));
    const sOff = offSeats[i];
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(cx + 2, ty(sOff.snr), barW, h - pad.b - ty(sOff.snr));
    ctx.fillStyle = "#334155"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(s.id, cx - 8, h - 10);
  });

  ctx.strokeStyle = "#2563eb"; ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pad.l, ty(15)); ctx.lineTo(w - pad.r, ty(15)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#2563eb"; ctx.font = "11px Inter";
  ctx.fillText("ASHA +15 dB Target", w - 130, ty(15) - 6);
}

// --- Chart 5: Sabine vs Measured ---
function drawSabineChart(measured, sabine) {
  const canvas = document.getElementById("sabineChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 48, r: 24, t: 24, b: 36 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const maxVal = Math.max(1.6, measured * 1.25, sabine * 1.25);
  const ty = v => pad.t + ph - (v / maxVal) * ph;

  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  for (let v = 0; v <= maxVal; v += 0.3) {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(v)); ctx.lineTo(w - pad.r, ty(v)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${v.toFixed(1)}s`, 8, ty(v) + 4);
  }

  const items = [
    { label: "ANSI Target", val: 0.60, color: "#16a34a" },
    { label: "Sabine Model", val: sabine, color: "#2563eb" },
    { label: "Measured RT60", val: measured, color: "#f59e0b" }
  ];
  const step = pw / items.length;
  items.forEach((it, idx) => {
    const x = pad.l + idx * step + step * 0.25;
    const bw = step * 0.5;
    ctx.fillStyle = it.color;
    ctx.fillRect(x, ty(it.val), bw, h - pad.b - ty(it.val));
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 12px JetBrains Mono";
    ctx.fillText(`${it.val.toFixed(2)} s`, x + bw / 2 - 20, ty(it.val) - 8);
    ctx.fillStyle = "#334155"; ctx.font = "12px Inter";
    ctx.fillText(it.label, x + bw / 2 - 36, h - 10);
  });
}

// --- Live Audio Charts ---
function drawLiveEdcChart(analysis) {
  const canvas = document.getElementById("liveEdcChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 48, r: 20, t: 18, b: 32 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const maxPtT = analysis.edcDb.length ? analysis.edcDb[analysis.edcDb.length - 1].t : 1.2;
  const tMax = Math.max(0.6, Math.min(2.0, maxPtT));
  const tx = t => pad.l + (t / tMax) * pw;
  const ty = db => pad.t + ((-db) / 65) * ph;

  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  for (let db = 0; db >= -60; db -= 15) {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(db)); ctx.lineTo(w - pad.r, ty(db)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${db} dB`, 4, ty(db) + 4);
  }
  for (let t = 0; t <= tMax; t += tMax / 4) {
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${t.toFixed(2)}s`, tx(t) - 12, h - 10);
  }

  if (0.05 <= tMax) {
    ctx.strokeStyle = "#16a34a"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tx(0.05), pad.t); ctx.lineTo(tx(0.05), h - pad.b); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#16a34a"; ctx.font = "11px Inter";
    ctx.fillText("50 ms", tx(0.05) + 4, pad.t + 12);
  }

  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  analysis.edcDb.forEach((pt, idx) => {
    if (pt.t > tMax) return;
    if (idx === 0) ctx.moveTo(tx(pt.t), ty(pt.db)); else ctx.lineTo(tx(pt.t), ty(pt.db));
  });
  ctx.stroke();

  if (analysis.rt60 !== null && analysis.t5 >= 0 && analysis.t25 > analysis.t5 && analysis.t25 <= tMax) {
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(tx(analysis.t5), ty(-5));
    ctx.lineTo(tx(analysis.t25), ty(-25));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#dc2626"; ctx.font = "11px Inter";
    ctx.fillText(`T20 → RT60 = ${analysis.rt60.toFixed(2)}s`, tx(analysis.t25) + 6, ty(-25));
  }
}

function drawLivePsdChart(analysis) {
  const canvas = document.getElementById("livePsdChart");
  if (!canvas.offsetParent) return;
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 48, r: 20, t: 18, b: 32 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  const fMin = 40, fMax = 4000;
  const dbs = analysis.spectrum.map(p => p.db);
  const yMax = Math.ceil((Math.max(...dbs, -30) + 6) / 10) * 10;
  const yMin = yMax - 60;

  const tx = f => pad.l + ((Math.log10(Math.max(fMin, f)) - Math.log10(fMin)) / (Math.log10(fMax) - Math.log10(fMin))) * pw;
  const ty = db => pad.t + ph - ((Math.max(yMin, Math.min(yMax, db)) - yMin) / (yMax - yMin)) * ph;

  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  for (let db = yMin; db <= yMax; db += 15) {
    ctx.beginPath(); ctx.moveTo(pad.l, ty(db)); ctx.lineTo(w - pad.r, ty(db)); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(`${db}`, 10, ty(db) + 4);
  }
  [50, 100, 200, 500, 1000, 2000, 4000].forEach(f => {
    ctx.beginPath(); ctx.moveTo(tx(f), pad.t); ctx.lineTo(tx(f), h - pad.b); ctx.stroke();
    ctx.fillStyle = "#64748b"; ctx.font = "11px JetBrains Mono";
    ctx.fillText(f >= 1000 ? `${f/1000}k` : `${f}`, tx(f) - 10, h - 10);
  });

  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.75;
  ctx.beginPath();
  analysis.spectrum.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(tx(pt.f), ty(pt.db)); else ctx.lineTo(tx(pt.f), ty(pt.db));
  });
  ctx.stroke();

  analysis.tonalPeaks.forEach((pk, idx) => {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(tx(pk.f), ty(pk.db), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = "10px JetBrains Mono";
    const yOffset = (idx % 2 === 1) ? -18 : -8;
    ctx.fillText(`${pk.f}Hz`, tx(pk.f) - 14, ty(pk.db) + yOffset);
  });
}
