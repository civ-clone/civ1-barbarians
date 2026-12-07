import { Attack, Defence } from '@civ-clone/core-unit/Yields';
import { CITY_ATTACK_ROLLS_RULE, STRENGTH_RULE } from '../../RuleIds';
import AttackRolls from '@civ-clone/base-unit-action-attack/Rules/AttackRolls';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { Game } from '@civ-clone/core-game';
import { Palace } from '@civ-clone/library-city/CityImprovements';
import Strength from '@civ-clone/core-unit/Rules/Strength';
import Unit from '@civ-clone/core-unit/Unit';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ1-difficulty/level';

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
export const attackMultipliers = (
  game: CombatGame,
  defender: Unit
): [string, number][] => {
  const level = levelOf(game.difficulty),
    multipliers: [string, number][] = [
      isHuman(defender.player(), game.clients)
        ? ['Difficulty', (level + 1) / 4]
        : ['ComputerPlayer', 1 / 2],
    ],
    city = game.cities.getByTile(defender.tile());

  if (city === null) {
    return multipliers;
  }

  if (game.cities.getByPlayer(city.player()).length === 1) {
    multipliers.push(['LastCity', 0]);
  }

  if (
    game.cityImprovements
      .getByCity(city)
      .some(
        (improvement: CityImprovement): boolean => improvement instanceof Palace
      )
  ) {
    multipliers.push([Palace.name, 1 / 2]);
  }

  return multipliers;
};

/** How many rolls a barbarian must win against a city's defender: v474.05 rolls again when it wins the first. */
export const CITY_ATTACK_ROLLS = 2;

export const getRules = (game: CombatGame): (Strength | AttackRolls)[] => [
  new Strength(
    STRENGTH_RULE,
    new Criterion((attacker: Unit): boolean => isBarbarian(attacker.player())),
    new Effect(
      (
        attacker: Unit,
        defender: Unit,
        attack: Attack,
        defence: Defence
      ): void => {
        let current = attack.value();

        attackMultipliers(game, defender).forEach(
          ([name, multiplier]): void => {
            attack.add(current * (multiplier - 1), name);

            current *= multiplier;
          }
        );
      }
    )
  ),
  // As v474.05: a barbarian that wins against a unit in a city must win a second roll, or the defender holds.
  //
  //    if (barbarian_reroll_o && attacker_wins) {
  //        if (rand_scaled(attack_power_i) < rand_scaled(def))
  //            attacker_wins = 0;
  //    }
  new AttackRolls(
    CITY_ATTACK_ROLLS_RULE,
    new Criterion((attacker: Unit): boolean => isBarbarian(attacker.player())),
    new Criterion(
      (attacker: Unit, defender: Unit): boolean =>
        game.cities.getByTile(defender.tile()) !== null
    ),
    new Effect((): number => CITY_ATTACK_ROLLS)
  ),
];

export default getRules;
