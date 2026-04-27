const DURATION = 20; // seconds, will loop

export function generatePinkNoise(audioCtx) {
  const sampleRate = audioCtx.sampleRate;
  const numSamples = sampleRate * DURATION;
  const buffer = audioCtx.createBuffer(2, numSamples, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < numSamples; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) / 7.0 * 0.2;
      b6 = white * 0.115926;
    }
  }
  return buffer;
}

export function generateBassTestTone(audioCtx) {
  const sampleRate = audioCtx.sampleRate;
  const numSamples = sampleRate * DURATION;
  const buffer = audioCtx.createBuffer(2, numSamples, sampleRate);

  // Synthesize a bass-like sound: 80Hz fundamental + harmonics + pink noise floor
  const frequencies = [80, 160, 240, 320, 40];
  const amplitudes = [0.35, 0.18, 0.08, 0.04, 0.15];

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    // Pink noise vars
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < numSamples; i++) {
      let sample = 0;
      // Sine harmonics
      for (let f = 0; f < frequencies.length; f++) {
        sample += amplitudes[f] * Math.sin(2 * Math.PI * frequencies[f] * i / sampleRate);
      }
      // Add very light pink noise floor
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) / 7.0;
      b6 = white * 0.115926;
      data[i] = sample + pink * 0.04;
    }
  }
  return buffer;
}

export function generateVocalTestTone(audioCtx) {
  const sampleRate = audioCtx.sampleRate;
  const numSamples = sampleRate * DURATION;
  const buffer = audioCtx.createBuffer(2, numSamples, sampleRate);

  // Simulate a vocal-like signal: pink noise shaped through formant filters
  // We'll create a rich midrange-heavy noise signal
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    // Add a fundamental "hum" around 200Hz and harmonics
    const f0 = 200;
    const harmonics = [1, 2, 3, 4, 5, 6, 7, 8];
    const harmonicAmps = [0.12, 0.09, 0.07, 0.05, 0.04, 0.03, 0.02, 0.015];

    for (let i = 0; i < numSamples; i++) {
      let sample = 0;
      for (let h = 0; h < harmonics.length; h++) {
        sample += harmonicAmps[h] * Math.sin(2 * Math.PI * f0 * harmonics[h] * i / sampleRate);
      }
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) / 7.0;
      b6 = white * 0.115926;
      data[i] = sample + pink * 0.06;
    }
  }
  return buffer;
}

export function generateFullMixTest(audioCtx) {
  const sampleRate = audioCtx.sampleRate;
  const numSamples = sampleRate * DURATION;
  const buffer = audioCtx.createBuffer(2, numSamples, sampleRate);

  // A "full mix" simulation: bass fundamental + midrange harmonics + presence + air (pink noise shaped)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    // Multiple synthetic "instruments"
    const tones = [
      { freq: 80, amp: 0.20 },   // bass
      { freq: 120, amp: 0.12 },
      { freq: 250, amp: 0.08 },  // low-mids
      { freq: 500, amp: 0.06 },
      { freq: 1000, amp: 0.05 }, // mids
      { freq: 2000, amp: 0.04 },
      { freq: 4000, amp: 0.03 }, // presence
      { freq: 8000, amp: 0.025 },
    ];

    for (let i = 0; i < numSamples; i++) {
      let sample = 0;
      for (const t of tones) {
        sample += t.amp * Math.sin(2 * Math.PI * t.freq * i / sampleRate);
      }
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) / 7.0;
      b6 = white * 0.115926;
      data[i] = sample + pink * 0.08;
    }
  }
  return buffer;
}

export const DEMO_TRACKS = [
  {
    id: 'pink-noise',
    label: 'Pink Noise',
    description: 'Spectrally flat — ideal for EQ testing. Every frequency equally represented.',
    generator: generatePinkNoise,
    highlightBand: null,
  },
  {
    id: 'bass-test',
    label: 'Bass Test',
    description: 'Bass-heavy tone. Best for exploring sub-bass and bass frequencies (40–300Hz).',
    generator: generateBassTestTone,
    highlightBand: 'bass',
  },
  {
    id: 'vocal-test',
    label: 'Vocal Test',
    description: 'Midrange-focused signal. Best for presence, mud, and sibilance exploration.',
    generator: generateVocalTestTone,
    highlightBand: 'upper-mids',
  },
  {
    id: 'full-mix',
    label: 'Full Mix',
    description: 'Broadband signal across all frequencies. Great for general EQ exploration.',
    generator: generateFullMixTest,
    highlightBand: null,
  },
];
