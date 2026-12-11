export type SimulationId = 'gd' | 'orb' | 'sort' | 'wav';
export type SimSubject = 'Math' | 'AI' | 'CS' | 'Physics';

export const SIM_SUBJECT_COLORS: Record<SimSubject, string> = {
  Math: '#7aa2ff',
  AI: '#ff8fb1',
  CS: '#9ee6b8',
  Physics: '#ffc86b',
};

export interface SimulationMeta {
  id: SimulationId;
  name: string;
  subtitle: string;
  description: string;
  conceptId: string;
  subject: SimSubject;
  paramLabel: string;
  paramMin: number;
  paramMax: number;
  paramStep: number;
  paramDefault: number;
  presets: { label: string; value: number }[];
}

export const SIMULATIONS: Record<SimulationId, SimulationMeta> = {
  gd: {
    id: 'gd',
    name: 'Gradient descent',
    subtitle: 'Roll a ball down the loss surface',
    description:
      'Watch how step size (learning rate) guides a point down a 3D non-convex loss surface toward a local minimum—or causes oscillation when too large.',
    conceptId: 'gd',
    subject: 'AI',
    paramLabel: 'Learning rate (α)',
    paramMin: 0.02,
    paramMax: 0.45,
    paramStep: 0.01,
    paramDefault: 0.1,
    presets: [
      { label: 'Slow (0.04)', value: 0.04 },
      { label: 'Balanced (0.10)', value: 0.1 },
      { label: 'Fast (0.25)', value: 0.25 },
      { label: 'Unstable (0.42)', value: 0.42 },
    ],
  },
  orb: {
    id: 'orb',
    name: 'Orbits',
    subtitle: 'Gravity bends the path',
    description:
      'Observe Keplerian orbital motion in 3D: as a body sweeps closer to the central star, its speed increases to conserve angular momentum.',
    conceptId: 'orb',
    subject: 'Physics',
    paramLabel: 'Eccentricity',
    paramMin: 0.0,
    paramMax: 0.78,
    paramStep: 0.02,
    paramDefault: 0.55,
    presets: [
      { label: 'Circle (0.0)', value: 0.0 },
      { label: 'Earth-like (0.2)', value: 0.2 },
      { label: 'Elliptical (0.55)', value: 0.55 },
      { label: 'Comet (0.76)', value: 0.76 },
    ],
  },
  sort: {
    id: 'sort',
    name: 'Sorting race',
    subtitle: 'Watch bubble sort work',
    description:
      'Step through bubble sort in 3D as adjacent bars compare and swap until the array reaches sorted order.',
    conceptId: 'sort',
    subject: 'CS',
    paramLabel: 'Step speed',
    paramMin: 1,
    paramMax: 10,
    paramStep: 1,
    paramDefault: 4,
    presets: [
      { label: 'Slow (2)', value: 2 },
      { label: 'Normal (4)', value: 4 },
      { label: 'Fast (8)', value: 8 },
      { label: 'Turbo (10)', value: 10 },
    ],
  },
  wav: {
    id: 'wav',
    name: 'Wave interference',
    subtitle: 'Two sources, one pattern',
    description:
      'Two point sources emit circular ripples that superpose into constructive crests and destructive nodal lines.',
    conceptId: 'wav',
    subject: 'Physics',
    paramLabel: 'Wave frequency',
    paramMin: 2,
    paramMax: 10,
    paramStep: 0.5,
    paramDefault: 5,
    presets: [
      { label: 'Long (2.5)', value: 2.5 },
      { label: 'Medium (5.0)', value: 5.0 },
      { label: 'Dense (8.0)', value: 8.0 },
    ],
  },
};

export const SIMULATION_IDS = Object.keys(SIMULATIONS) as SimulationId[];
