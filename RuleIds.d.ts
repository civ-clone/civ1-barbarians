/** A barbarian leader who defends and loses pays the civilization that beat him his ransom, as v474.05. */
export declare const RANSOM_RULE = 'civ1-barbarians:unit/defeated/ransom';
/** A barbarian city builds a Warrior, a Swordman or a Knight, as v474.05 chooses. */
export declare const RAIDERS_ONLY_RULE =
  'civ1-barbarians:city/build/raiders-only';
/** Each turn one of the human's cities may see an uprising of barbarians nearby, as v474.05. */
export declare const LAND_UPRISING_RULE =
  'civ1-barbarians:turn/start/land-uprising';
/** A barbarian attacks at v474.05's strengths: by level against the human, halved against a computer player, and in a
 *  city not at all against a civilization's last, halved against a Palace. */
export declare const STRENGTH_RULE =
  'civ1-barbarians:unit/strength/barbarian-attack';
/** A barbarian must win twice to beat a city's defender, as v474.05. */
export declare const CITY_ATTACK_ROLLS_RULE =
  'civ1-barbarians:unit/attack-rolls/city';
