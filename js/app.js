function renderAll() {
  const ds = DATASETS[currentKey];
  const calOffset = parseFloat(document.getElementById("calSlider").value) - 94.0;

  const seats = ds.seats.map(s => ({
    ...s,
    dbaCal: +(s.dba + calOffset).toFixed(1),
    rating: rateSeat(s.snr, s.c50)
  }));

  // KPIs
  const avgSnr = seats.reduce((a, b) => a + b.snr, 0) / seats.length;
  const avgC50 = seats.reduce((a, b) => a + b.c50, 0) / seats.length;
  const avgRt60 = seats.reduce((a, b) => a + b.rt60, 0) / seats.length;
  const avgDba = seats.reduce((a, b) => a + b.dbaCal, 0) / seats.length;
  const sab = computeSabineAndDc(avgRt60);

  document.getElementById("datasetHeading").textContent = getDatasetTitle(ds);
  document.getElementById("datasetSub").textContent = ds.sub;
  document.getElementById("sabVol").textContent = `${sab.V.toFixed(0)} m³ · Dc ${sab.dc.toFixed(2)} m`;
  document.getElementById("sabRt60").textContent = `${sab.rt60.toFixed(2)} s`;
  document.getElementById("dcBoundaryLabel").textContent = `Critical Distance Dc ≈ ${sab.dc.toFixed(2)} m (Reverberant Field Dominates Beyond Front Row)`;

  document.getElementById("kpiSnr").textContent = `+${avgSnr.toFixed(1)} dB`;
  document.getElementById("kpiSnrMeta").className = "kpi-meta " + (avgSnr >= 15 ? "good" : avgSnr >= 10 ? "fair" : "poor");
  document.getElementById("kpiSnrMeta").textContent = avgSnr >= 15 ? "✓ Meets ASHA ≥ +15 dB" : "✕ Below ASHA +15 dB target";

  document.getElementById("kpiC50").textContent = `${avgC50 >= 0 ? "+" : ""}${avgC50.toFixed(1)} dB`;
  document.getElementById("kpiC50Meta").className = "kpi-meta " + (avgC50 >= 3 ? "good" : avgC50 >= 0 ? "fair" : "poor");
  document.getElementById("kpiC50Meta").textContent = avgC50 >= 3 ? "✓ Clear speech (≥ +3 dB)" : "✕ Reverberant smearing";

  document.getElementById("kpiRt60").textContent = `${avgRt60.toFixed(2)} s`;
  document.getElementById("kpiRt60Meta").className = "kpi-meta " + (avgRt60 <= 0.6 ? "good" : "poor");
  document.getElementById("kpiRt60Meta").textContent = `ANSI ≤ 0.60 s · Sabine: ${sab.rt60.toFixed(2)} s`;

  document.getElementById("kpiDba").textContent = `${avgDba.toFixed(1)} dB(A)`;
  document.getElementById("kpiDbaMeta").className = "kpi-meta " + (avgDba <= 35 ? "good" : avgDba <= 42 ? "fair" : "poor");
  document.getElementById("kpiDbaMeta").textContent = `WHO ≤ 35 dB(A) · Dc = ${sab.dc.toFixed(2)} m`;

  // Seat Map
  const counts = { GOOD: 0, FAIR: 0, POOR: 0 };
  const gridFront = document.getElementById("seatGridFront");
  const gridBack = document.getElementById("seatGridBack");
  gridFront.innerHTML = "";
  gridBack.innerHTML = "";

  seats.forEach((s, idx) => {
    counts[s.rating]++;
    const tile = document.createElement("div");
    tile.className = `seat-tile ${s.rating} ${s.id === selectedSeatId ? "selected" : ""}`;
    tile.innerHTML = `
      <div class="seat-top">
        <span class="seat-id">${s.id}</span>
        <span class="badge ${s.rating}">${s.rating}</span>
      </div>
      <div class="seat-metrics">
        <span>SNR: ${s.snr >= 0 ? "+" : ""}${s.snr.toFixed(1)} dB</span>
        <span>C50: ${s.c50 >= 0 ? "+" : ""}${s.c50.toFixed(1)} dB</span>
        <span>Noise: ${s.dbaCal.toFixed(1)} dB(A)</span>
      </div>
    `;
    tile.onclick = () => {
      selectedSeatId = s.id;
      renderAll();
    };
    if (idx < 3) gridFront.appendChild(tile);
    else gridBack.appendChild(tile);
  });

  document.getElementById("seatCountSummary").textContent = `${counts.GOOD} Good · ${counts.FAIR} Fair · ${counts.POOR} Poor`;
  document.getElementById("seatCountSummary").className = "badge " + (counts.POOR >= 3 ? "POOR" : counts.FAIR >= 3 ? "FAIR" : "GOOD");

  // Selected Seat Detail
  const sel = seats.find(s => s.id === selectedSeatId) || seats[4];
  document.getElementById("selectedSeatTitle").textContent = `Seat ${sel.id} (${sel.row} Row) — Metrics`;
  document.getElementById("selectedSeatDist").textContent = `Distance from podium: ${sel.dist.toFixed(1)} m (Dc = ${sab.dc.toFixed(2)} m)`;
  const b = document.getElementById("selectedSeatBadge");
  b.textContent = sel.rating;
  b.className = `badge ${sel.rating}`;
  document.getElementById("detSnr").textContent = `+${sel.snr.toFixed(1)} dB`;
  document.getElementById("detC50").textContent = `${sel.c50 >= 0 ? "+" : ""}${sel.c50.toFixed(1)} dB`;
  document.getElementById("detRt60").textContent = `${sel.rt60.toFixed(2)} s`;
  document.getElementById("detDba").textContent = `${sel.dbaCal.toFixed(1)} dB(A)`;
  document.getElementById("edcSub").textContent = `Selected Seat: ${sel.id} · RT60 = ${sel.rt60.toFixed(2)} s · ISO 3382-1 (-20 dB onset)`;

  // Table
  const tbody = document.getElementById("seatTableBody");
  tbody.innerHTML = "";
  seats.forEach(s => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="mono"><strong>${s.id}</strong></td>
      <td class="mono">${s.dist.toFixed(1)}</td>
      <td class="mono">${s.snr.toFixed(1)}</td>
      <td class="mono">${s.c50 >= 0 ? "+" : ""}${s.c50.toFixed(1)}</td>
      <td class="mono">${s.rt60.toFixed(2)}</td>
      <td class="mono">${s.dbaCal.toFixed(1)}</td>
      <td><span class="badge ${s.rating}">${s.rating}</span></td>
    `;
    tbody.appendChild(tr);
  });

  // Recommendations (Tab 4)
  const recList = document.getElementById("recList");
  recList.innerHTML = "";
  const poorSeats = seats.filter(s => s.rating === "POOR").map(s => s.id);
  const recs = [];
  if (avgRt60 > 0.6) {
    recs.push({
      cls: "crit",
      title: `Absorption Required (RT60 = ${avgRt60.toFixed(2)} s > 0.60 s · Dc = ${sab.dc.toFixed(2)} m)`,
      body: `Room reverberation exceeds ANSI S12.60 classroom target, putting Middle & Back rows past the ${sab.dc.toFixed(2)} m critical distance. Add soft absorption (curtains, fabric notice boards, ceiling baffles) to improve C50.`
    });
  } else {
    recs.push({
      cls: "ok",
      title: `Reverberation Within Target (RT60 = ${avgRt60.toFixed(2)} s)`,
      body: `Room decay time meets ANSI S12.60 (≤ 0.60 s), keeping early-to-late speech clarity (C50) high across all rows.`
    });
  }
  if (poorSeats.length > 0) {
    recs.push({
      cls: "warn",
      title: `Seating Optimization & Amplification (${poorSeats.join(", ")})`,
      body: `Seats ${poorSeats.join(", ")} fall below the clarity/SNR threshold. Seat students with hearing or language difficulties in the Good zone and deploy a podium mic + distributed speaker.`
    });
  } else {
    recs.push({
      cls: "ok",
      title: `All 9 Seats Meet Clarity Threshold`,
      body: `No Poor seats detected. Front, middle, and rear rows provide balanced intelligibility.`
    });
  }
  if (ds.humPeaks.length > 0) {
    recs.push({
      cls: "warn",
      title: `Tonal Noise Detected (${ds.humPeaks.map(f => f + " Hz").join(", ")})`,
      body: `Welch PSD identified narrowband tonal peaks linked to ceiling fan blade-pass / AC hum. Servicing fans, lowering speed, or turning off rear fans recovers +6 to +11 dB of SNR.`
    });
  }
  recs.forEach(r => {
    const div = document.createElement("div");
    div.className = `rec-item ${r.cls}`;
    div.innerHTML = `<div class="rec-title">${r.title}</div><div class="rec-body">${r.body}</div>`;
    recList.appendChild(div);
  });

  // Render Tab 5 Seat Chips
  renderSeatChips();

  // Draw Charts
  drawIslChart(seats, sab.dc);
  drawEdcChart(sel);
  drawPsdChart(ds.humPeaks, avgDba);
  drawBeforeAfterChart();
  drawSabineChart(avgRt60, sab.rt60);
  if (lastLiveAnalysis) renderLiveDetailedAnalysis(lastLiveAnalysis);
}

// --- Tab 5 Seat Chips ---
function renderSeatChips() {
  const condKey = document.getElementById("targetConditionSelect").value;
  const targetSeat = document.getElementById("targetSeatSelect").value;
  const ds = DATASETS[condKey];

  document.getElementById("saveLiveToSeatBtn").textContent = `✓ Save Result to Seat ${targetSeat}`;
  document.getElementById("saveLiveToSeatBtn").disabled = !lastLiveAnalysis;

  const chipGrid = document.getElementById("batchStatusGrid");
  chipGrid.innerHTML = "";
  ds.seats.forEach(s => {
    const r = rateSeat(s.snr, s.c50);
    const chip = document.createElement("div");
    chip.className = `seat-chip ${r} ${s.id === targetSeat ? "active" : ""}`;
    chip.innerHTML = `${s.id}<br><span style="font-size:10px;">${r}</span>`;
    chip.onclick = () => {
      document.getElementById("targetSeatSelect").value = s.id;
      renderSeatChips();
    };
    chipGrid.appendChild(chip);
  });
}

function renderLiveDetailedAnalysis(analysis) {
  const section = document.getElementById("liveDetailSection");
  section.classList.add("visible");

  const calOffset = parseFloat(document.getElementById("calSlider").value);
  const estDba = Math.max(25, Math.min(95, 10 * Math.log10(analysis.pNoiseA + 1e-12) + calOffset));
  const estSpeechDb = Math.max(40, Math.min(105, 10 * Math.log10(analysis.pTotal + 1e-12) + calOffset));
  analysis.estDba = +estDba.toFixed(1);
  analysis.estSpeechDb = +estSpeechDb.toFixed(1);

  document.getElementById("liveSignalMeta").textContent =
    `Source: ${analysis.sourceLabel} · Sample Rate: ${analysis.sr} Hz · Clips: Noise ${analysis.noiseDur.toFixed(1)}s, Speech ${analysis.speechDur.toFixed(1)}s, Clap ${analysis.clapDur.toFixed(1)}s`;

  const badge = document.getElementById("liveDetailBadge");
  badge.textContent = analysis.rating;
  badge.className = `badge ${analysis.rating}`;

  document.getElementById("liveDba").textContent = `${estDba.toFixed(1)} dB(A)`;
  document.getElementById("liveDynRange").textContent = `${analysis.dynamicRange.toFixed(1)} dB`;
  document.getElementById("liveEnergyRatio").textContent = `${analysis.earlyPct.toFixed(0)}% / ${analysis.latePct.toFixed(0)}%`;
  document.getElementById("liveTonalCount").textContent =
    analysis.tonalPeaks.length > 0 ? analysis.tonalPeaks.map(p => `${p.f} Hz`).join(", ") : "None detected";

  const valGrid = document.getElementById("liveValidationGrid");
  valGrid.innerHTML = "";
  const checks = [];
  let failCount = 0, warnCount = 0;

  const maxPeak = Math.max(analysis.noisePeak, analysis.speechPeak, analysis.clapPeak);
  if (maxPeak >= 0.99) {
    failCount++;
    checks.push({
      status: "fail", icon: "✕",
      title: `Audio Clipping Detected (Peak = ${(maxPeak * 100).toFixed(1)}% FS)`,
      desc: "One or more clips hit digital full-scale saturation, distorting RMS energy and C50. Step back 1–2 m during the clap or lower mic input gain and re-record."
    });
  } else if (analysis.clapPeak < 0.08) {
    warnCount++;
    checks.push({
      status: "warn", icon: "!",
      title: `Low Clap Peak Amplitude (${(analysis.clapPeak * 100).toFixed(1)}% FS)`,
      desc: "The clap impulse is weak relative to full scale, which lowers the signal-to-noise floor margin. Clap louder or closer to the podium source for cleaner T20 decay."
    });
  } else {
    checks.push({
      status: "pass", icon: "✓",
      title: `Clean Signal Headroom (Clap Peak = ${(analysis.clapPeak * 100).toFixed(1)}% FS)`,
      desc: "No digital clipping detected across Noise, Speech, or Clap recordings; dynamic headroom is well within linear capture range."
    });
  }

  if (analysis.pTotal <= analysis.pNoise * 1.15) {
    failCount++;
    checks.push({
      status: "fail", icon: "✕",
      title: "Speech Clip Too Quiet / Indistinguishable from Noise",
      desc: "Speech RMS power is nearly equal to the ambient noise clip (SNR < 1 dB). Verify you did not swap the Noise and Speech files, or re-record with the speaker talking clearly at normal lecture volume."
    });
  } else {
    checks.push({
      status: "pass", icon: "✓",
      title: `Valid Speech-to-Noise Separation (+${analysis.snr.toFixed(1)} dB SNR)`,
      desc: "Speech recording shows clear acoustic energy above the background noise baseline, confirming valid file ordering and active speech capture."
    });
  }

  if (!analysis.hasValidT20 || analysis.dynamicRange < 15) {
    failCount++;
    checks.push({
      status: "fail", icon: "✕",
      title: `Insufficient Impulse Decay Range (${analysis.dynamicRange.toFixed(1)} dB < 15 dB)`,
      desc: "The clap decayed into the noise floor before reaching -25 dB, forcing fallback RT60 estimation. Record the clap during a quiet moment (fans off if needed) with at least 1.5 s of silence after the clap."
    });
  } else if (analysis.dynamicRange < 25) {
    warnCount++;
    checks.push({
      status: "warn", icon: "!",
      title: `Marginal T20 Decay Margin (${analysis.dynamicRange.toFixed(1)} dB)`,
      desc: "Valid T20 slope found (-5 to -25 dB), though noise floor sits close to -25 dB. A sharper impulse (wooden clapper or balloon pop) will improve RT60 precision."
    });
  } else {
    checks.push({
      status: "pass", icon: "✓",
      title: `Valid ISO 3382-1 T20 Decay (${analysis.dynamicRange.toFixed(1)} dB Range)`,
      desc: `Clean -20 dB onset detection and linear regression between -5 dB (${analysis.t5.toFixed(3)}s) and -25 dB (${analysis.t25.toFixed(3)}s).`
    });
  }

  if (analysis.noiseDur < 2.0 || analysis.speechDur < 3.0 || analysis.tailLenSec < 0.5) {
    warnCount++;
    checks.push({
      status: "warn", icon: "!",
      title: `Short Clip Duration (Noise ${analysis.noiseDur.toFixed(1)}s · Speech ${analysis.speechDur.toFixed(1)}s · Tail ${analysis.tailLenSec.toFixed(2)}s)`,
      desc: "For stable Welch PSD and syllable-averaged SNR, record at least 5 s of ambient noise, 8–10 s of continuous speech, and leave 1.5 s of silence after the hand clap."
    });
  } else {
    checks.push({
      status: "pass", icon: "✓",
      title: `Valid Capture Windows & Sample Rate (${analysis.sr} Hz)`,
      desc: `Clip durations (Noise ${analysis.noiseDur.toFixed(1)}s, Speech ${analysis.speechDur.toFixed(1)}s, Decay tail ${analysis.tailLenSec.toFixed(2)}s) meet window requirements for stationary PSD and EDC integration.`
    });
  }

  checks.forEach(c => {
    const card = document.createElement("div");
    card.className = `val-card ${c.status}`;
    card.innerHTML = `
      <div class="val-icon">${c.icon}</div>
      <div>
        <div class="val-title">${c.title}</div>
        <div class="val-desc">${c.desc}</div>
      </div>
    `;
    valGrid.appendChild(card);
  });

  const auditBadge = document.getElementById("liveAuditBadge");
  if (failCount > 0) {
    auditBadge.textContent = `${failCount} CAPTURE ISSUE${failCount > 1 ? "S" : ""} — RE-RECORD RECOMMENDED`;
    auditBadge.className = "badge POOR";
  } else if (warnCount > 0) {
    auditBadge.textContent = `VALID WITH ${warnCount} MINOR WARNING${warnCount > 1 ? "S" : ""}`;
    auditBadge.className = "badge FAIR";
  } else {
    auditBadge.textContent = "✓ ALL DSP & CAPTURE CHECKS PASSED";
    auditBadge.className = "badge GOOD";
  }

  // Actionable Recommendations & Acoustic Fixes for Recorded Sound
  const targetSeat = document.getElementById("targetSeatSelect").value;
  document.getElementById("liveRecSub").textContent =
    `Tailored interventions for Seat ${targetSeat} based on measured SNR (+${analysis.snr.toFixed(1)} dB), C50 (${analysis.c50 >= 0 ? "+" : ""}${analysis.c50.toFixed(1)} dB), and RT60 (${analysis.rt60 !== null ? analysis.rt60.toFixed(2) + ' s' : 'Refused (<15 dB DR)'})`;

  const recList = document.getElementById("liveRecList");
  recList.innerHTML = "";
  const items = [];

  if (failCount > 0) {
    items.push({
      cls: "crit",
      title: `Priority 0 — Fix Capture Quality Before Finalizing Seat ${targetSeat}`,
      body: `The audit flagged ${failCount} capture issue(s) above (such as full-scale clipping or low decay range). Re-recording the affected clip 1–2 m further from the clap source will ensure your C50 and RT60 values in the final report are artifact-free.`
    });
  }

  if (analysis.rating === "GOOD") {
    items.push({
      cls: "ok",
      title: `Overall Seat Verdict: GOOD — Optimal Listening Zone (Seat ${targetSeat})`,
      body: `This recording meets both ASHA SNR (≥ +15 dB) and ISO 3382 speech clarity (C50 ≥ +3.0 dB). Keep current room settings and prioritize this row for students who benefit most from clear speech intelligibility.`
    });
  } else if (analysis.rating === "FAIR") {
    items.push({
      cls: "warn",
      title: `Overall Seat Verdict: FAIR — Moderate Reverberation / Noise Load (Seat ${targetSeat})`,
      body: `Speech is intelligible in quiet pauses, but rapid lecturing or background chatter will cause listener fatigue. Applying the targeted fixes below will promote Seat ${targetSeat} into the GOOD zone.`
    });
  } else {
    items.push({
      cls: "crit",
      title: `Overall Seat Verdict: POOR — Severe Reverberant Smearing / Noise Masking (Seat ${targetSeat})`,
      body: `High ambient noise and/or excessive late reflections (${analysis.latePct.toFixed(0)}% late energy after 50 ms) degrade consonant recognition at Seat ${targetSeat}. Immediate acoustic or seating intervention is recommended.`
    });
  }

  items.push({
    cls: analysis.snr >= 15 && estDba <= 35 ? "ok" : analysis.snr >= 15 ? "warn" : "crit",
    title: `Noise Floor & SNR Action (+${analysis.snr.toFixed(1)} dB SNR · ${estDba.toFixed(1)} dB(A) Ambient)`,
    body: analysis.snr >= 15 && estDba <= 35
      ? `Both SNR (≥ +15 dB ASHA) and ambient noise (≤ 35 dB(A) WHO) meet classroom standards. Maintain current ventilation and door/window closure.`
      : analysis.snr >= 15
        ? `Speech-to-noise ratio (+${analysis.snr.toFixed(1)} dB) exceeds the +15 dB ASHA minimum, but ambient background level (${estDba.toFixed(1)} dB(A)) exceeds the 35 dB(A) WHO limit—meaning the speaker is raising their voice to overcome background noise. Lowering fan/AC noise will prevent instructor vocal fatigue.`
        : `SNR is ${(15 - analysis.snr).toFixed(1)} dB below the +15 dB ASHA target (${estDba.toFixed(1)} dB(A) calibrated noise). Action: (1) Switch off overhead ceiling fans directly above this row, (2) close corridor doors/windows, or (3) deploy a podium lapel mic to boost direct speech by +6 to +10 dB.`
  });

  items.push({
    cls: analysis.c50 >= 3 && (analysis.rt60 !== null && analysis.rt60 <= 0.60) ? "ok" : analysis.c50 >= 0 ? "warn" : "crit",
    title: `Reverberation & Speech Clarity Action (C50 = ${analysis.c50 >= 0 ? "+" : ""}${analysis.c50.toFixed(1)} dB · RT60 = ${analysis.rt60 !== null ? analysis.rt60.toFixed(2) + ' s' : 'N/A (DR < 15 dB)'})`,
    body: `Early-to-late energy split is ${analysis.earlyPct.toFixed(0)}% early (< 50 ms) vs. ${analysis.latePct.toFixed(0)}% late reflections. ` +
      ((analysis.rt60 !== null && analysis.rt60 <= 0.60) && analysis.c50 >= 3
        ? `Reverberation meets ANSI S12.60 (≤ 0.60 s) and early reflections reinforce syllable clarity—no passive absorption panels needed.`
        : `Late reflections (${analysis.latePct.toFixed(0)}% energy after 50 ms, RT60 = ${analysis.rt60 !== null ? analysis.rt60.toFixed(2) + ' s' : 'unmeasurable (<15 dB DR)'} vs 0.60 s ANSI limit) are smearing speech consonants. Action: Install porous absorption on the rear wall and upper side walls (acoustic fabric panels, heavy curtains, or pin-up boards) and aim directional speakers toward the seating area rather than bare concrete/glass surfaces.`)
  });

  if (analysis.tonalPeaks.length > 0) {
    const peakDesc = analysis.tonalPeaks.map(p => `${p.f} Hz (+${p.prominence} dB)`).join(", ");
    items.push({
      cls: "warn",
      title: `Equipment & Tonal Hum Action (${analysis.tonalPeaks.length} Spectral Peaks Detected)`,
      body: `FFT PSD detected narrowband peaks at ${peakDesc} (> +6 dB above local floor), caused by rotating fan blades, HVAC ducts, or electrical transformer harmonics. Action: Run a Before/After test with the nearest fan/AC unit switched OFF—this typically eliminates low-frequency masking and recovers +6 to +11 dB of SNR.`
    });
  } else {
    items.push({
      cls: "ok",
      title: `Equipment & Spectral Check: No Tonal Hum Peaks`,
      body: `Ambient spectrum between 40 Hz and 4000 Hz is smooth with no narrowband fan or electrical harmonics exceeding +6 dB above the local median.`
    });
  }

  items.forEach(r => {
    const div = document.createElement("div");
    div.className = `rec-item ${r.cls}`;
    div.innerHTML = `<div class="rec-title">${r.title}</div><div class="rec-body">${r.body}</div>`;
    recList.appendChild(div);
  });

  drawLiveEdcChart(analysis);
  drawLivePsdChart(analysis);
}

// --- Bind File Upload Previews ---
bindAudioUploadPreview("fileNoise", "Noise");
bindAudioUploadPreview("fileSpeech", "Speech");
bindAudioUploadPreview("fileClap", "Clap");

let sharedAudioCtx = null;
document.getElementById("runLiveDspBtn").onclick = async () => {
  const fNoise = document.getElementById("fileNoise").files[0];
  const fSpeech = document.getElementById("fileSpeech").files[0];
  const fClap = document.getElementById("fileClap").files[0];
  const status = document.getElementById("liveStatus");
  const runBtn = document.getElementById("runLiveDspBtn");

  runBtn.disabled = true;
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const audioCtx = sharedAudioCtx;
    let snr, c50, rt60, irRes, specRes, pNoise, pTotal, pNoiseA, noisePeak, speechPeak, sr, noiseDur, speechDur, clapDur, sourceLabel;

    if (fNoise && fSpeech && fClap) {
      status.textContent = "Decoding audio files & running speech-band / A-weighted / 1 kHz octave DSP...";
      await new Promise(r => setTimeout(r, 20));
      const [nBuf, sBuf, cBuf] = await Promise.all([
        decodeFile(fNoise, audioCtx),
        decodeFile(fSpeech, audioCtx),
        decodeFile(fClap, audioCtx)
      ]);
      // Trim to max 20 s per clip to keep browser memory & CPU instant
      const nData = nBuf.data.subarray(0, Math.min(nBuf.data.length, nBuf.sr * 20));
      const sData = sBuf.data.subarray(0, Math.min(sBuf.data.length, sBuf.sr * 20));
      const cData = cBuf.data.subarray(0, Math.min(cBuf.data.length, cBuf.sr * 10));
      // Speech-band (300-3400 Hz) power subtraction for SNR
      pNoise = rmsPower(filterSpeechBand(nData, nBuf.sr));
      pTotal = rmsPower(filterSpeechBand(sData, sBuf.sr));
      // IEC 61672 A-weighted noise power for dB(A)
      pNoiseA = rmsPower(filterAWeighting(nData, nBuf.sr));
      noisePeak = peakAmplitude(nData);
      speechPeak = peakAmplitude(sData);
      const pSpeech = Math.max(1e-12, pTotal - pNoise);
      snr = 10 * Math.log10(pSpeech / Math.max(1e-12, pNoise));
      irRes = computeC50AndRt60(cData, cBuf.sr);
      specRes = computeNoiseSpectrum(nData, nBuf.sr);
      c50 = irRes.c50;
      rt60 = irRes.rt60;
      sr = cBuf.sr;
      noiseDur = nBuf.duration;
      speechDur = sBuf.duration;
      clapDur = cBuf.duration;
      sourceLabel = `${fNoise.name}, ${fSpeech.name}, ${fClap.name}`;
      status.textContent = "✓ Live DSP complete (300–3400 Hz SNR, IEC 61672 dB(A), 1 kHz octave C50/RT60). Review diagnostics below.";
    } else {
      status.textContent = "No files selected — running live JS DSP on generated synthetic test buffers...";
      sr = 48000;
      noiseDur = 2.0; speechDur = 2.0; clapDur = 1.5;
      const noiseArr = new Float32Array(sr * noiseDur);
      const speechArr = new Float32Array(sr * speechDur);
      const ir = new Float32Array(sr * clapDur);
      for (let i = 0; i < noiseArr.length; i++) {
        const t = i / sr;
        const hum = 0.012 * Math.sin(2 * Math.PI * 120 * t) + 0.007 * Math.sin(2 * Math.PI * 240 * t);
        noiseArr[i] = (Math.random() * 2 - 1) * 0.015 + hum;
      }
      for (let i = 0; i < speechArr.length; i++) {
        const t = i / sr;
        const mod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 3.5 * t);
        speechArr[i] = noiseArr[i] + mod * 0.14 * Math.sin(2 * Math.PI * 800 * t);
      }
      for (let i = 0; i < ir.length; i++) {
        const t = i / sr;
        const env = Math.exp((-6.907 * t) / 0.88);
        ir[i] = (i === 400 ? 1.0 : 0) + (Math.random() * 2 - 1) * 0.28 * env;
      }
      if (!fNoise) setSyntheticPreview("Noise", "synthetic_ambient_120Hz_hum.wav", noiseArr, sr);
      if (!fSpeech) setSyntheticPreview("Speech", "synthetic_podium_speech.wav", speechArr, sr);
      if (!fClap) setSyntheticPreview("Clap", "synthetic_clap_rt60_0.9s.wav", ir, sr);

      pNoise = rmsPower(filterSpeechBand(noiseArr, sr));
      pTotal = rmsPower(filterSpeechBand(speechArr, sr));
      pNoiseA = rmsPower(filterAWeighting(noiseArr, sr));
      noisePeak = peakAmplitude(noiseArr);
      speechPeak = peakAmplitude(speechArr);
      const pSpeech = Math.max(1e-12, pTotal - pNoise);
      snr = 10 * Math.log10(pSpeech / Math.max(1e-12, pNoise));
      irRes = computeC50AndRt60(ir, sr);
      specRes = computeNoiseSpectrum(noiseArr, sr);
      c50 = irRes.c50;
      rt60 = irRes.rt60;
      sourceLabel = "Synthetic 48 kHz Validation Buffers";
      status.textContent = "✓ Live JS DSP verified on synthetic 48 kHz buffer (upload your own .wav/.mp3 anytime).";
    }

    const rating = rateSeat(snr, c50);
    document.getElementById("liveSnr").textContent = `+${snr.toFixed(1)} dB`;
    document.getElementById("liveC50").textContent = `${c50 >= 0 ? "+" : ""}${c50.toFixed(1)} dB`;
    document.getElementById("liveRt60").textContent = rt60 !== null ? `${rt60.toFixed(2)} s` : "N/A (<15 dB)";
    document.getElementById("liveRating").textContent = rating;

    lastLiveAnalysis = {
      snr, c50, rt60, rating, pNoise, pTotal, pNoiseA, noisePeak, speechPeak, sr,
      noiseDur, speechDur, clapDur, sourceLabel,
      ...irRes, ...specRes
    };
    document.getElementById("saveLiveToSeatBtn").disabled = false;
    renderLiveDetailedAnalysis(lastLiveAnalysis);
  } catch (err) {
    status.textContent = "Error decoding audio: " + err.message;
  } finally {
    runBtn.disabled = false;
  }
};

// Save Live DSP result directly into selected seat
document.getElementById("saveLiveToSeatBtn").onclick = () => {
  if (!lastLiveAnalysis) return;
  const condKey = document.getElementById("targetConditionSelect").value;
  const seatId = document.getElementById("targetSeatSelect").value;
  const seatObj = DATASETS[condKey].seats.find(s => s.id === seatId);
  if (!seatObj) return;

  seatObj.snr = +lastLiveAnalysis.snr.toFixed(1);
  seatObj.c50 = +lastLiveAnalysis.c50.toFixed(1);
  if (lastLiveAnalysis.rt60 !== null) seatObj.rt60 = +lastLiveAnalysis.rt60.toFixed(2);
  seatObj.dba = lastLiveAnalysis.estDba;
  seatObj.speechDb = lastLiveAnalysis.estSpeechDb;
  if (lastLiveAnalysis.tonalPeaks && lastLiveAnalysis.tonalPeaks.length > 0) {
    DATASETS[condKey].humPeaks = lastLiveAnalysis.tonalPeaks.map(p => p.f);
  }

  saveDatasets();
  currentKey = condKey;
  selectedSeatId = seatId;
  document.getElementById("datasetSelect").value = condKey;
  document.getElementById("liveStatus").textContent = `✓ Saved Seat ${seatId} into ${DATASETS[condKey].suffix}! Advance to the next seat or switch to Tabs 1–4 for screenshots.`;

  const ids = ["F1", "F2", "F3", "M1", "M2", "M3", "B1", "B2", "B3"];
  const nextIdx = (ids.indexOf(seatId) + 1) % ids.length;
  document.getElementById("targetSeatSelect").value = ids[nextIdx];

  renderAll();
};

// Reset button
document.getElementById("resetFieldBtn").onclick = () => {
  DATASETS = JSON.parse(JSON.stringify(DEFAULT_DATASETS));
  saveDatasets();
  renderAll();
};

// --- CSV Export ---
document.getElementById("exportCsvBtn").onclick = () => {
  const ds = DATASETS[currentKey];
  const calOffset = parseFloat(document.getElementById("calSlider").value) - 94.0;
  const rows = [["seat_id", "row", "distance_m", "snr_db", "c50_db", "rt60_s", "noise_dba", "speech_db", "rating"]];
  ds.seats.forEach(s => {
    const dba = (s.dba + calOffset).toFixed(1);
    rows.push([s.id, s.row, s.dist, s.snr, s.c50, s.rt60, dba, s.speechDb, rateSeat(s.snr, s.c50)]);
  });
  const csv = rows.map(r => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `seats_report_${currentKey}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

// --- Event Listeners ---
document.getElementById("datasetSelect").onchange = e => {
  currentKey = e.target.value;
  renderAll();
};
document.getElementById("targetConditionSelect").onchange = renderSeatChips;
document.getElementById("targetSeatSelect").onchange = () => {
  renderSeatChips();
  if (lastLiveAnalysis) renderLiveDetailedAnalysis(lastLiveAnalysis);
};
document.getElementById("calSlider").oninput = e => {
  document.getElementById("calVal").textContent = `+${parseFloat(e.target.value).toFixed(1)} dB SPL`;
  renderAll();
};
document.getElementById("alphaSlider").oninput = e => {
  document.getElementById("alphaVal").textContent = parseFloat(e.target.value).toFixed(2);
  renderAll();
};
["roomL", "roomW", "roomH"].forEach(id => {
  document.getElementById(id).oninput = renderAll;
});

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    renderAll();
  };
});

window.addEventListener("resize", renderAll);
renderAll();
