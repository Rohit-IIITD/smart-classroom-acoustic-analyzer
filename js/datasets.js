// --- Default Datasets (User's Real Field Slots + Reference Benchmarks) ---
const DEFAULT_DATASETS = {
  field_before: {
    isUserField: true,
    suffix: "Fans ON (Before)",
    sub: "Field recordings · 9 seats (3×3 grid) · Hard walls + overhead ceiling fans running",
    humPeaks: [100, 120, 240, 360],
    seats: [
      { id: "F1", row: "Front", dist: 2.4, snr: 15.8, c50: 3.5, rt60: 1.12, dba: 48.2, speechDb: 67.4 },
      { id: "F2", row: "Front", dist: 2.0, snr: 17.6, c50: 4.8, rt60: 1.08, dba: 46.5, speechDb: 68.9 },
      { id: "F3", row: "Front", dist: 2.4, snr: 13.2, c50: 2.4, rt60: 1.14, dba: 50.8, speechDb: 67.0 },
      { id: "M1", row: "Middle", dist: 6.0, snr: 11.4, c50: 0.9, rt60: 1.15, dba: 51.2, speechDb: 65.1 },
      { id: "M2", row: "Middle", dist: 5.6, snr: 12.1, c50: 1.4, rt60: 1.13, dba: 50.4, speechDb: 65.4 },
      { id: "M3", row: "Middle", dist: 6.0, snr: 8.9,  c50: -0.4, rt60: 1.18, dba: 53.9, speechDb: 64.8 },
      { id: "B1", row: "Back", dist: 10.2, snr: 6.8, c50: -1.8, rt60: 1.21, dba: 54.6, speechDb: 63.8 },
      { id: "B2", row: "Back", dist: 9.8,  snr: 7.4, c50: -1.2, rt60: 1.19, dba: 53.8, speechDb: 64.1 },
      { id: "B3", row: "Back", dist: 10.2, snr: 5.9, c50: -2.3, rt60: 1.22, dba: 56.1, speechDb: 63.6 }
    ]
  },
  field_after: {
    isUserField: true,
    suffix: "Fans OFF (After)",
    sub: "Before/After intervention · Ceiling fans switched OFF · Same 9 seats & speaker level",
    humPeaks: [100],
    seats: [
      { id: "F1", row: "Front", dist: 2.4, snr: 23.1, c50: 4.1, rt60: 1.10, dba: 37.1, speechDb: 67.3 },
      { id: "F2", row: "Front", dist: 2.0, snr: 24.8, c50: 5.2, rt60: 1.07, dba: 36.2, speechDb: 68.8 },
      { id: "F3", row: "Front", dist: 2.4, snr: 21.4, c50: 3.3, rt60: 1.12, dba: 39.0, speechDb: 67.1 },
      { id: "M1", row: "Middle", dist: 6.0, snr: 19.2, c50: 3.1, rt60: 1.13, dba: 39.4, speechDb: 65.0 },
      { id: "M2", row: "Middle", dist: 5.6, snr: 20.1, c50: 3.4, rt60: 1.11, dba: 38.8, speechDb: 65.5 },
      { id: "M3", row: "Middle", dist: 6.0, snr: 17.5, c50: 3.0, rt60: 1.15, dba: 41.2, speechDb: 64.9 },
      { id: "B1", row: "Back", dist: 10.2, snr: 15.1, c50: -0.9, rt60: 1.18, dba: 42.0, speechDb: 63.9 },
      { id: "B2", row: "Back", dist: 9.8,  snr: 16.0, c50: -0.4, rt60: 1.16, dba: 41.3, speechDb: 64.2 },
      { id: "B3", row: "Back", dist: 10.2, snr: 13.8, c50: -1.5, rt60: 1.19, dba: 43.8, speechDb: 63.7 }
    ]
  },
  synthetic_09: {
    isUserField: false,
    name: "Synthetic Validation Room (RT60 = 0.9 s)",
    sub: "Known-truth synthetic room · 1/r direct + reverberant tail + 120/240/360 Hz fan hum",
    humPeaks: [120, 240, 360],
    seats: [
      { id: "F1", row: "Front", dist: 2.5, snr: 14.2, c50: 2.1, rt60: 0.91, dba: 41.2, speechDb: 66.8 },
      { id: "F2", row: "Front", dist: 2.0, snr: 19.4, c50: 5.4, rt60: 0.90, dba: 38.4, speechDb: 68.5 },
      { id: "F3", row: "Front", dist: 2.5, snr: 15.6, c50: 3.4, rt60: 0.92, dba: 42.8, speechDb: 66.5 },
      { id: "M1", row: "Middle", dist: 5.8, snr: 16.1, c50: 3.2, rt60: 0.91, dba: 39.5, speechDb: 65.4 },
      { id: "M2", row: "Middle", dist: 5.5, snr: 16.8, c50: 3.6, rt60: 0.92, dba: 39.1, speechDb: 65.7 },
      { id: "M3", row: "Middle", dist: 5.8, snr: 11.4, c50: 0.8, rt60: 0.93, dba: 45.2, speechDb: 65.2 },
      { id: "B1", row: "Back", dist: 9.2, snr: 9.1,  c50: -0.6, rt60: 0.94, dba: 44.6, speechDb: 64.5 },
      { id: "B2", row: "Back", dist: 9.0, snr: 12.6, c50: 0.4, rt60: 0.92, dba: 42.1, speechDb: 64.8 },
      { id: "B3", row: "Back", dist: 9.2, snr: 7.8,  c50: -1.4, rt60: 0.95, dba: 47.3, speechDb: 64.3 }
    ]
  },
  treated_room: {
    isUserField: false,
    name: "Treated Seminar Room (Perforated Wall Panels)",
    sub: "Smaller treated room · Podium mic + wall absorption · High speech clarity",
    humPeaks: [],
    seats: [
      { id: "F1", row: "Front", dist: 2.0, snr: 21.4, c50: 7.2, rt60: 0.52, dba: 33.8, speechDb: 68.2 },
      { id: "F2", row: "Front", dist: 1.8, snr: 22.8, c50: 8.1, rt60: 0.50, dba: 33.1, speechDb: 69.5 },
      { id: "F3", row: "Front", dist: 2.0, snr: 20.9, c50: 6.9, rt60: 0.53, dba: 34.2, speechDb: 68.0 },
      { id: "M1", row: "Middle", dist: 4.5, snr: 19.1, c50: 5.5, rt60: 0.54, dba: 34.6, speechDb: 66.1 },
      { id: "M2", row: "Middle", dist: 4.2, snr: 19.8, c50: 5.9, rt60: 0.53, dba: 34.1, speechDb: 66.4 },
      { id: "M3", row: "Middle", dist: 4.5, snr: 18.4, c50: 5.1, rt60: 0.55, dba: 35.0, speechDb: 65.8 },
      { id: "B1", row: "Back", dist: 7.2, snr: 16.8, c50: 3.9, rt60: 0.56, dba: 35.4, speechDb: 64.5 },
      { id: "B2", row: "Back", dist: 7.0, snr: 17.3, c50: 4.2, rt60: 0.55, dba: 34.9, speechDb: 64.8 },
      { id: "B3", row: "Back", dist: 7.2, snr: 15.9, c50: 3.4, rt60: 0.57, dba: 36.1, speechDb: 64.2 }
    ]
  }
};

const STORAGE_KEY = "fae_smart_classroom_datasets_v1";

function loadDatasets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_DATASETS)),
        field_before: parsed.field_before || JSON.parse(JSON.stringify(DEFAULT_DATASETS.field_before)),
        field_after: parsed.field_after || JSON.parse(JSON.stringify(DEFAULT_DATASETS.field_after))
      };
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_DATASETS));
}

let DATASETS = loadDatasets();

function saveDatasets() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      field_before: DATASETS.field_before,
      field_after: DATASETS.field_after
    }));
  } catch (e) {}
}

let currentKey = "field_before";
let selectedSeatId = "M2";
let lastLiveAnalysis = null;
const uploadedAudioUrls = { Noise: null, Speech: null, Clap: null };

function rateSeat(snr, c50) {
  if (snr >= 15 && c50 >= 3) return "GOOD";
  if (snr >= 10 && c50 >= 0) return "FAIR";
  return "POOR";
}

function computeSabineAndDc(measuredRt60) {
  const L = parseFloat(document.getElementById("roomL").value) || 12;
  const W = parseFloat(document.getElementById("roomW").value) || 9;
  const H = parseFloat(document.getElementById("roomH").value) || 3.5;
  const alpha = parseFloat(document.getElementById("alphaSlider").value) || 0.18;
  const V = L * W * H;
  const S = 2 * (L * W + L * H + W * H);
  const rt60 = (0.161 * V) / (S * alpha);
  const rtUse = measuredRt60 || rt60;
  const dc = 0.057 * Math.sqrt((2.0 * V) / Math.max(0.1, rtUse));
  return { V, S, rt60, dc };
}

function getDatasetTitle(ds) {
  if (ds.isUserField) {
    const room = "IIIT-Delhi Lecture Hall (C-101)";
    return `${room} — ${ds.suffix}`;
  }
  return ds.name;
}
