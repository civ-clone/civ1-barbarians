import AttackRolls from '@civ-clone/base-unit-action-attack/Rules/AttackRolls';
import { Game } from '@civ-clone/core-game';
import Strength from '@civ-clone/core-unit/Rules/Strength';
import Unit from '@civ-clone/core-unit/Unit';
export type CombatGame = Pick<
  Game,
  'cities' | 'cityImprovements' | 'clients' | 'difficulty'
>;
/**
 * What a barbarian's attack is multiplied by against `defender`, each named after what gives it (civ-clone/web-renderer
 *  #170). As v474.05's `battle()` (civd `BATTLE.C`):
 *
 *  ```c
 *  if (attacker_civ == 0) {
 *      if (defender_civ == civnow)
 *          attack_power_i = attack_power_i * (cur_tier + 1) / 4;
 *      else
 *          attack_power_i /= 2;
 *  }
 *  ...
 *      if (attacker_civ == 0) {           // the defender is in a city
 *          if (city_count[defender_civ] == 1)
 *              attack_power_i = 0;
 *          if (townbuf[city].buildings & HAS_PALACE)
 *              attack_power_i /= 2;
 *  ```
 *
 * Against the human, (level + 1) / 4: a quarter on Chieftain up to 1¼ on Emperor. Against a computer player, a half.
 *  In a city, 0 when it is its civilization's last, and a half more when it has a Palace. v474.05 works these out
 *  before it returns its estimate for the computer players, so they are `Strength` rules, which the estimate sees.
 */
export declare const attackMultipliers: (
  game: CombatGame,
  defender: Unit
) => [string, number][];
/** How many rolls a barbarian must win against a city's defender: v474.05 rolls again when it wins the first. */
export declare const CITY_ATTACK_ROLLS = 2;
export declare const getRules: (game: CombatGame) => (Strength | AttackRolls)[];
export default getRules;
