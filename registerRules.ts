import { Game, defaultGame } from '@civ-clone/core-game';
import cityBuild from './Rules/City/build';
import cityCaptured from './Rules/City/captured';
import combat from './Rules/Unit/combat';
import goodyHutBarbarians from './Rules/GoodyHut/barbarians';
import turnSpawning from './Rules/Turn/spawning';
import turnStart from './Rules/Turn/start';
import unitDefeated from './Rules/Unit/defeated';
import unitMoved from './Rules/Unit/moved';

export const register = (game: Game): void =>
  game.rules.register(
    ...cityBuild(game.playerResearch, game.units),
    ...cityCaptured(game),
    ...combat(game),
    ...goodyHutBarbarians(game),
    ...turnSpawning(game.difficulty, game.rules),
    ...turnStart(game),
    ...unitDefeated(game),
    ...unitMoved(game)
  );

// The plugin loader imports each package for this side effect, as it does `registerRules` elsewhere.
register(defaultGame);

export default register;
