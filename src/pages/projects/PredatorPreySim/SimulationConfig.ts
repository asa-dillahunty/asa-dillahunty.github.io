export interface SimulationConfig {
  readonly arcade: {
    /** Sprite size is sqrt(canvas area / spriteAreaDivisor). */
    readonly spriteAreaDivisor: number;
    /** Initial predators = ceil(initialPacmanScale / sprite size). */
    readonly initialPacmanScale: number;
    readonly ghostsPerPacman: number;
  };
  readonly pacman: {
    readonly startingEnergy: number;
    readonly energyCostPerStep: number;
    readonly energyPerMeal: number;
    /** Reproduction occurs when energy is strictly above this threshold. */
    readonly reproductionEnergyThreshold: number;
    readonly reproductionEnergyCost: number;
    /** Speed is floor(sprite size * speedMultiplier), in pixels per step. */
    readonly speedMultiplier: number;
    readonly eatingRadiusMultiplier: number;
    readonly huntingRadiusMultiplier: number;
    /** Extra pixels added to sprite size for predator avoidance. */
    readonly separationPadding: number;
  };
  readonly ghost: {
    /** Initial reproduction progress is a random integer in [0, this value). */
    readonly initialReproductionProgressRange: number;
    /** Reproduction occurs when progress is strictly above this threshold. */
    readonly reproductionThreshold: number;
    /** Speed in sprite sizes per step (without rounding). */
    readonly speedMultiplier: number;
    readonly fleeingRadiusMultiplier: number;
    readonly separationRadiusMultiplier: number;
    /** Retains the existing last-ghost protection rule; disable for experiments. */
    readonly protectLastGhost: boolean;
    readonly inkDurationSteps: number;
    readonly inkedReproductionRate: number;
  };
}

export type SimulationConfigOverrides = {
  [Section in keyof SimulationConfig]?: Partial<SimulationConfig[Section]>;
};

/** Each arcade gets its own configuration copy, shared with its offspring. */
export function createSimulationConfig(
  overrides: SimulationConfigOverrides = {},
): SimulationConfig {
  return {
    arcade: {
      spriteAreaDivisor: 4000,
      initialPacmanScale: 350,
      ghostsPerPacman: 12,
      ...overrides.arcade,
    },
    pacman: {
      startingEnergy: 100,
      energyCostPerStep: 1,
      energyPerMeal: 40,
      reproductionEnergyThreshold: 1500,
      reproductionEnergyCost: 1100,
      speedMultiplier: 1 / 5,
      eatingRadiusMultiplier: 1,
      huntingRadiusMultiplier: 3,
      separationPadding: 5,
      ...overrides.pacman,
    },
    ghost: {
      initialReproductionProgressRange: 35,
      reproductionThreshold: 80,
      speedMultiplier: 1 / 8,
      fleeingRadiusMultiplier: 4,
      separationRadiusMultiplier: 1,
      protectLastGhost: true,
      inkDurationSteps: 100,
      inkedReproductionRate: 2,
      ...overrides.ghost,
    },
  };
}
