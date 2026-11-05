import { Arcade } from "./Arcade.ts";
import { Ghost } from "./Ghost.ts";
import { Pacman } from "./Pacman.ts";
import { createSimulationConfig } from "./SimulationConfig.ts";
import type {
  SimulationConfig,
  SimulationConfigOverrides,
} from "./SimulationConfig.ts";

export function getInitialPopulation(
  width: number,
  height: number,
  config: SimulationConfig,
) {
  const spriteSize = Math.sqrt(
    (width * height) / config.arcade.spriteAreaDivisor,
  );
  const pacs = Math.ceil(config.arcade.initialPacmanScale / spriteSize);
  const ghosts = Math.ceil(pacs * config.arcade.ghostsPerPacman);
  return { spriteSize, pacs, ghosts };
}

/** Shared browser/headless initialization; no canvas is needed. */
export function createPopulatedArcade(
  width: number,
  height: number,
  overrides: SimulationConfigOverrides = {},
  maxPopulation = Infinity,
): Arcade {
  const config = createSimulationConfig(overrides);
  const { spriteSize, pacs, ghosts } = getInitialPopulation(
    width,
    height,
    config,
  );
  if (!Number.isFinite(pacs + ghosts) || pacs + ghosts > maxPopulation) {
    throw new RangeError("Initial population exceeds the population limit");
  }
  const arcade = new Arcade(width, height, spriteSize, config);
  for (let i = 0; i < pacs; i++) {
    arcade.addPacman(
      new Pacman(
        arcade,
        Math.random() * width,
        Math.random() * height,
        spriteSize,
      ),
    );
  }
  for (let i = 0; i < ghosts; i++) {
    arcade.addGhost(
      new Ghost(
        arcade,
        Math.random() * width,
        Math.random() * height,
        spriteSize,
      ),
    );
  }
  return arcade;
}
