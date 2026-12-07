import { Attack as AttackYield, Defence } from '@civ-clone/core-unit/Yields';
import Attack from '@civ-clone/base-unit-action-attack/Attack';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import Client from '@civ-clone/core-client/Client';
import ClientRegistry from '@civ-clone/core-client/ClientRegistry';
import { CombatGame } from '../Rules/Unit/combat';
import Criterion from '@civ-clone/core-rule/Criterion';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Effect from '@civ-clone/core-rule/Effect';
import { Emperor } from '@civ-clone/civ1-difficulty/Difficulties';
import GameDifficultyRegistry from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import Generator from '@civ-clone/core-world-generator/Generator';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import World from '@civ-clone/core-world/World';
import { Yield as YieldRule } from '@civ-clone/core-unit/Rules/Yield';
import YieldValue from '@civ-clone/core-yield/Yield';
import combat from '../Rules/Unit/combat';
import { expect } from 'chai';

// A barbarian attacking a unit in a city, through base-unit-action-attack's `Attack` and this package's rules: at
//  Emperor against the human, in one of two cities, so the attack is the barbarian's own × 5/4.
const setUp = (draws: number[]) => {
  const rules = new RuleRegistry(),
    units = new UnitRegistry(),
    world = new World(new Generator(2, 1)),
    from = new Tile(0, 0, new Terrain(), world),
    to = new Tile(1, 0, new Terrain(), world),
    barbarians = new Player(),
    human = new Player(),
    clients = new ClientRegistry(),
    difficulty = new GameDifficultyRegistry(),
    cities = [
      { player: () => human, tile: () => to },
      { player: () => human, tile: () => new Tile(0, 0, new Terrain(), world) },
    ] as unknown as City[],
    game = {
      cities: {
        getByTile: (tile: Tile) =>
          cities.find((city) => city.tile() === tile) ?? null,
        getByPlayer: (player: Player) =>
          cities.filter((city) => city.player() === player),
      },
      cityImprovements: { getByCity: () => [] },
      clients,
      difficulty,
    } as unknown as CombatGame,
    strengths = new Map<Unit, [number, number]>(),
    lost: Unit[] = [],
    drawn: number[] = [],
    unit = (player: Player, tile: Tile, attack: number, defence: number) => {
      const created = new Unit(null, player, tile, rules);

      strengths.set(created, [attack, defence]);
      created.moves().set(1);
      units.register(created);

      return created;
    };

  (barbarians as any).civilization = () => new Barbarian();
  human.civilization = (): never => {
    throw new Error('No civilization');
  };
  clients.register(new Client(human));
  difficulty.set(Emperor);

  rules.register(
    ...combat(game),
    new YieldRule(
      new Criterion((unit: Unit): boolean => strengths.has(unit)),
      new Effect((unit: Unit, unitYield: YieldValue): void => {
        const [attack, defence] = strengths.get(unit)!;

        if (unitYield instanceof AttackYield) {
          unitYield.set(attack);
        }

        if (unitYield instanceof Defence) {
          unitYield.set(defence);
        }
      })
    ),
    new Defeated(new Effect((loser: Unit): void => void lost.push(loser)))
  );

  const raider = unit(barbarians, from, 4, 1),
    defender = unit(human, to, 1, 5);

  return {
    raider,
    defender,
    lost,
    drawn,
    attack: () =>
      new Attack(from, to, raider, rules, units, (): number => {
        if (drawn.length >= draws.length) {
          throw new Error('Drew more numbers than were scripted.');
        }

        drawn.push(draws[drawn.length]);

        return drawn[drawn.length - 1];
      }).perform(),
  };
};

describe('a barbarian attacking a city', (): void => {
  // 4 × 5/4 = 5 against 5: each roll is won when the attacker's draw is at least the defender's.
  it('should lose when it wins the first roll and loses the second', (): void => {
    const { attack, defender, drawn, lost, raider } = setUp([
      0.6, 0.5, 0.4, 0.5,
    ]);

    attack();

    expect(drawn).to.deep.equal([0.6, 0.5, 0.4, 0.5]);
    expect(lost).to.deep.equal([raider]);
    expect(lost).not.to.include(defender);
  });

  it('should win when it wins both rolls', (): void => {
    const { attack, defender, drawn, lost } = setUp([0.6, 0.5, 0.5, 0.5]);

    attack();

    expect(drawn).to.have.length(4);
    expect(lost).to.deep.equal([defender]);
  });

  it('should roll once and lose when it loses the first', (): void => {
    const { attack, drawn, lost, raider } = setUp([0.4, 0.5]);

    attack();

    expect(drawn).to.have.length(2);
    expect(lost).to.deep.equal([raider]);
  });
});
