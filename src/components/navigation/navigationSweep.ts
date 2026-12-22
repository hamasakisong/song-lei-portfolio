import type { SWEEP } from "../liquid-glass/glass-sweep";

// Navigation needs a brief transition, without the kit's long action ceremony.
export const navigationSweep: Partial<typeof SWEEP> = {
  gather: 60,
  snap: 80,
  beat: 0,
  hold: 0.1,
  strike: 0.15,
  letGo: 100,
  run: 480,
  release: 180,
  wave: {
    anticipation: 0,
    travel: 0.8,
    launchGap: 0,
    linger: 0,
    rimFade: 0.4,
    hairlineLinger: 0.08,
    hairlineFade: 0.4,
    particleLife: 0.48,
    particleCount: 12,
    amplitude: 10,
    blur: 3,
  },
};
