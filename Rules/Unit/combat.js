"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.CITY_ATTACK_ROLLS = exports.attackMultipliers = void 0;
const RuleIds_1 = require("../../RuleIds");
const AttackRolls_1 = require("@civ-clone/base-unit-action-attack/Rules/AttackRolls");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const CityImprovements_1 = require("@civ-clone/library-city/CityImprovements");
const Strength_1 = require("@civ-clone/core-unit/Rules/Strength");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const level_1 = require("@civ-clone/civ1-difficulty/level");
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
const attackMultipliers = (game, defender) => {
    const level = (0, level_1.levelOf)(game.difficulty), multipliers = [
        (0, isHuman_1.default)(defender.player(), game.clients)
            ? ['Difficulty', (level + 1) / 4]
            : ['ComputerPlayer', 1 / 2],
    ], city = game.cities.getByTile(defender.tile());
    if (city === null) {
        return multipliers;
    }
    if (game.cities.getByPlayer(city.player()).length === 1) {
        multipliers.push(['LastCity', 0]);
    }
    if (game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof CityImprovements_1.Palace)) {
        multipliers.push([CityImprovements_1.Palace.name, 1 / 2]);
    }
    return multipliers;
};
exports.attackMultipliers = attackMultipliers;
/** How many rolls a barbarian must win against a city's defender: v474.05 rolls again when it wins the first. */
exports.CITY_ATTACK_ROLLS = 2;
const getRules = (game) => [
    new Strength_1.default(RuleIds_1.STRENGTH_RULE, new Criterion_1.default((attacker) => (0, isBarbarian_1.default)(attacker.player())), new Effect_1.default((attacker, defender, attack, defence) => {
        let current = attack.value();
        (0, exports.attackMultipliers)(game, defender).forEach(([name, multiplier]) => {
            attack.add(current * (multiplier - 1), name);
            current *= multiplier;
        });
    })),
    // As v474.05: a barbarian that wins against a unit in a city must win a second roll, or the defender holds.
    //
    //    if (barbarian_reroll_o && attacker_wins) {
    //        if (rand_scaled(attack_power_i) < rand_scaled(def))
    //            attacker_wins = 0;
    //    }
    new AttackRolls_1.default(RuleIds_1.CITY_ATTACK_ROLLS_RULE, new Criterion_1.default((attacker) => (0, isBarbarian_1.default)(attacker.player())), new Criterion_1.default((attacker, defender) => game.cities.getByTile(defender.tile()) !== null), new Effect_1.default(() => exports.CITY_ATTACK_ROLLS)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=combat.js.map