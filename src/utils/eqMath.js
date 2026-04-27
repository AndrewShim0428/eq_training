const MIN_FREQ = 20;
const MAX_FREQ = 20000;
const LOG_MIN = Math.log10(MIN_FREQ);
const LOG_MAX = Math.log10(MAX_FREQ);

export const freqToX = (freq, width) => {
  return ((Math.log10(freq) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * width;
};

export const xToFreq = (x, width) => {
  const logFreq = LOG_MIN + (x / width) * (LOG_MAX - LOG_MIN);
  return Math.pow(10, logFreq);
};

export const gainToY = (gain, height, maxGain = 18) => {
  return height / 2 - (gain / maxGain) * (height / 2);
};

export const yToGain = (y, height, maxGain = 18) => {
  return ((height / 2 - y) / (height / 2)) * maxGain;
};

export const clampFreq = (freq) => Math.max(MIN_FREQ, Math.min(MAX_FREQ, freq));
export const clampGain = (gain, max = 18) => Math.max(-max, Math.min(max, gain));
export const clampQ = (q) => Math.max(0.1, Math.min(10, q));

export const formatFreq = (freq) => {
  if (freq >= 1000) {
    const k = freq / 1000;
    return k === Math.floor(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return `${Math.round(freq)}`;
};

export const formatFreqFull = (freq) => {
  if (freq >= 1000) {
    const k = freq / 1000;
    return k === Math.floor(k) ? `${k}kHz` : `${k.toFixed(1)}kHz`;
  }
  return `${Math.round(freq)}Hz`;
};

export const GRID_FREQUENCIES = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
export const GRID_GAINS = [-18, -12, -6, 0, 6, 12, 18];

export const FREQ_CURVE_POINTS = 512;

export const buildFrequencyArray = () => {
  const arr = new Float32Array(FREQ_CURVE_POINTS);
  for (let i = 0; i < FREQ_CURVE_POINTS; i++) {
    arr[i] = MIN_FREQ * Math.pow(MAX_FREQ / MIN_FREQ, i / (FREQ_CURVE_POINTS - 1));
  }
  return arr;
};

export const combineResponses = (responses) => {
  if (!responses || responses.length === 0) {
    return new Float32Array(FREQ_CURVE_POINTS).fill(1.0);
  }
  const combined = new Float32Array(FREQ_CURVE_POINTS).fill(1.0);
  for (const mag of responses) {
    for (let i = 0; i < FREQ_CURVE_POINTS; i++) {
      combined[i] *= mag[i];
    }
  }
  return combined;
};

export const magToDb = (mag) => 20 * Math.log10(Math.max(mag, 1e-10));
