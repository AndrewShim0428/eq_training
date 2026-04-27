export const EQ_PRESETS = [
  {
    id: 'flat',
    label: 'Flat',
    icon: 'minus',
    description: 'Reset all EQ — completely flat frequency response.',
    nodes: [],
  },
  {
    id: 'add-air',
    label: 'Add Air',
    icon: 'wind',
    description: 'Gentle high-shelf boost adds openness and sparkle to vocals and mixes.',
    nodes: [
      { id: '1', frequency: 14000, gain: 3.5, Q: 0.7, type: 'highshelf' },
    ],
  },
  {
    id: 'vocal-forward',
    label: 'Vocal Forward',
    icon: 'mic',
    description: 'Presence boost brings vocals forward and improves intelligibility.',
    nodes: [
      { id: '1', frequency: 3000, gain: 2.5, Q: 1.4, type: 'peaking' },
    ],
  },
  {
    id: 'reduce-mud',
    label: 'Reduce Mud',
    icon: 'filter',
    description: 'Tame muddiness and boxy coloration in the low-mid range.',
    nodes: [
      { id: '1', frequency: 300, gain: -4, Q: 1.0, type: 'peaking' },
    ],
  },
  {
    id: 'add-bass',
    label: 'Add Bass',
    icon: 'activity',
    description: 'Low-shelf boost adds weight and fullness to the low end.',
    nodes: [
      { id: '1', frequency: 80, gain: 3, Q: 0.7, type: 'lowshelf' },
    ],
  },
  {
    id: 'de-harsh',
    label: 'De-Harsh',
    icon: 'volume-x',
    description: 'Smooth out harsh upper-mids to reduce ear fatigue on long listening sessions.',
    nodes: [
      { id: '1', frequency: 3500, gain: -3, Q: 1.2, type: 'peaking' },
    ],
  },
  {
    id: 'hi-fi-presence',
    label: 'Hi-Fi Presence',
    icon: 'zap',
    description: 'Classic audiophile "presence + air" boost for an open, detailed sound.',
    nodes: [
      { id: '1', frequency: 3500, gain: 2, Q: 1.0, type: 'peaking' },
      { id: '2', frequency: 12000, gain: 3, Q: 0.7, type: 'highshelf' },
    ],
  },
  {
    id: 'vocal-treatment',
    label: 'Vocal Treatment',
    icon: 'mic-2',
    description: 'A three-band treatment: reduce mud, add presence, control sibilance.',
    nodes: [
      { id: '1', frequency: 300, gain: -2.5, Q: 0.9, type: 'peaking' },
      { id: '2', frequency: 2800, gain: 2, Q: 1.2, type: 'peaking' },
      { id: '3', frequency: 7000, gain: -2, Q: 2.0, type: 'peaking' },
    ],
  },
];

export const DEFAULT_NODES = [
  { id: '1', frequency: 80, gain: 2, Q: 0.7, type: 'lowshelf' },
  { id: '2', frequency: 1000, gain: 0, Q: 1.0, type: 'peaking' },
  { id: '3', frequency: 12000, gain: 3, Q: 0.7, type: 'highshelf' },
];
