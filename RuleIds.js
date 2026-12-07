"use strict";
// The ids of this package's rules that another package is expected to name (civ-clone/web-renderer#954), as a rule
//  set that supersedes one does: imported, a rename breaks the other package's build rather than leaving both rules
//  running.
Object.defineProperty(exports, "__esModule", { value: true });
exports.CITY_ATTACK_ROLLS_RULE = exports.STRENGTH_RULE = exports.LAND_UPRISING_RULE = exports.RAIDERS_ONLY_RULE = exports.RANSOM_RULE = void 0;
/** A barbarian leader who defends and loses pays the civilization that beat him his ransom, as v474.05. */
exports.RANSOM_RULE = 'civ1-barbarians:unit/defeated/ransom';
/** A barbarian city builds a Warrior, a Swordman or a Knight, as v474.05 chooses. */
exports.RAIDERS_ONLY_RULE = 'civ1-barbarians:city/build/raiders-only';
/** Each turn one of the human's cities may see an uprising of barbarians nearby, as v474.05. */
exports.LAND_UPRISING_RULE = 'civ1-barbarians:turn/start/land-uprising';
/** A barbarian attacks at v474.05's strengths: by level against the human, halved against a computer player, and in a
 *  city not at all against a civilization's last, halved against a Palace. */
exports.STRENGTH_RULE = 'civ1-barbarians:unit/strength/barbarian-attack';
/** A barbarian must win twice to beat a city's defender, as v474.05. */
exports.CITY_ATTACK_ROLLS_RULE = 'civ1-barbarians:unit/attack-rolls/city';
//# sourceMappingURL=RuleIds.js.map