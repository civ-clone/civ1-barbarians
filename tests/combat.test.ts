import { Attack, Defence } from '@civ-clone/core-unit/Yields';
import {
  Chieftain,
  Emperor,
  King,
} from '@civ-clone/civ1-difficulty/Difficulties';
import combat, {
  CITY_ATTACK_ROLLS,
  CombatGame,
  attackMultipliers,
} from '../Rules/Unit/combat';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import AttackRolls from '@civ-clone/base-unit-action-attack/Rules/AttackRolls';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Client from '@civ-clone/core-client/Client';
import ClientRegistry from '@civ-clone/core-client/ClientRegistry';
import GameDifficultyRegistry from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { Palace } from '@civ-clone/library-city/CityImprovements';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Strength from '@civ-clone/core-unit/Rules/Strength';
import Unit from '@civ-clone/core-unit/Unit';
import { expect } from 'chai';

// Stand-ins: the rules read a unit's player and square, a city's player and improvements, and the players' clients.
type Setup = {
  game: CombatGame;
  barbarians: Player;
  human: Player;
  computer: Player;
  unit: (player: Player, tile: object) => Unit;
  city: (player: Player, tile: object, ...improvements: object[]) => City;
};

const setUp = (): Setup => {
  const barbarians = new Player(),
    human = new Player(),
    computer = new Player(),
    clients = new ClientRegistry(),
    difficulty = new GameDifficultyRegistry(),
    cities: City[] = [],
    improvements = new Map<City, object[]>();

  (barbarians as any).civilization = () => new Barbarian();
  human.civilization = (): never => {
    throw new Error('No civilization');
  };
  computer.civilization = human.civilization;

  clients.register(new Client(human), new AIClient(computer));

  const game = {
    cities: {
      getByTile: (tile: object) =>
        cities.find((city) => city.tile() === tile) ?? null,
      getByPlayer: (player: Player) =>
        cities.filter((city) => city.player() === player),
    },
    cityImprovements: {
      getByCity: (city: City) => improvements.get(city) ?? [],
    },
    clients,
    difficulty,
  } as unknown as CombatGame;

  return {
    game,
    barbarians,
    human,
    computer,
    unit: (player, tile) =>
      ({ player: () => player, tile: () => tile } as unknown as Unit),
    city: (player, tile, ...cityImprovements) => {
      const city = {
        player: () => player,
        tile: () => tile,
      } as unknown as City;

      cities.push(city);
      improvements.set(city, cityImprovements);

      return city;
    },
  };
};

const palace = (): CityImprovement =>
  Object.create(Palace.prototype) as CityImprovement;

// The attack a barbarian of attack `base` fights `defender` at, through the registered rules.
const fight = (
  { game, barbarians }: Setup,
  defender: Unit,
  base: number = 4,
  attacker: Unit = {
    player: () => barbarians,
    tile: () => ({}),
  } as unknown as Unit
): [number, number[]] => {
  const rules = new RuleRegistry(),
    attack = new Attack(base),
    defence = new Defence(1);

  rules.register(...combat(game));
  rules.process(Strength, attacker, defender, attack, defence);

  return [
    attack.value(),
    rules.process(AttackRolls, attacker, defender, attack, defence),
  ];
};

describe('barbarian combat', (): void => {
  describe('against the human', (): void => {
    [
      [Chieftain, 1],
      [King, 4],
      [Emperor, 5],
    ].forEach(([Level, expected]: any): void => {
      it(`should attack at (level + 1) / 4 on ${Level.name}`, (): void => {
        const setup = setUp();

        setup.game.difficulty.set(Level);

        expect(fight(setup, setup.unit(setup.human, {}))).to.deep.equal([
          expected,
          [],
        ]);
      });
    });

    it('should play at King with no level set', (): void => {
      const setup = setUp();

      // King's multiplier is 1, so look at the multiplier, not only the attack it leaves.
      expect(
        attackMultipliers(setup.game, setup.unit(setup.human, {}))
      ).to.deep.equal([['Difficulty', 1]]);
      expect(fight(setup, setup.unit(setup.human, {}))[0]).to.equal(4);
    });
  });

  it('should attack a computer player at half strength, whatever the level', (): void => {
    const setup = setUp();

    setup.game.difficulty.set(Emperor);

    expect(fight(setup, setup.unit(setup.computer, {}))[0]).to.equal(2);
  });

  describe('in a city', (): void => {
    it('should not change the attack against a city that is neither the last nor has a Palace, and roll twice', (): void => {
      const setup = setUp(),
        tile = {};

      setup.game.difficulty.set(Emperor);
      setup.city(setup.computer, tile);
      setup.city(setup.computer, {});

      expect(fight(setup, setup.unit(setup.computer, tile))).to.deep.equal([
        2,
        [CITY_ATTACK_ROLLS],
      ]);
    });

    it('should halve the attack again against a city with a Palace', (): void => {
      const setup = setUp(),
        tile = {};

      setup.game.difficulty.set(Emperor);
      setup.city(setup.human, tile, palace());
      setup.city(setup.human, {});

      expect(fight(setup, setup.unit(setup.human, tile))[0]).to.equal(2.5);
    });

    it("should not attack at all against a civilization's last city", (): void => {
      const setup = setUp(),
        tile = {};

      setup.game.difficulty.set(Emperor);
      setup.city(setup.human, tile, palace());

      expect(fight(setup, setup.unit(setup.human, tile))).to.deep.equal([
        0,
        [CITY_ATTACK_ROLLS],
      ]);
    });

    it('should name each multiplier', (): void => {
      const setup = setUp(),
        tile = {};

      setup.game.difficulty.set(Chieftain);
      setup.city(setup.human, tile, palace());

      expect(
        attackMultipliers(setup.game, setup.unit(setup.human, tile))
      ).to.deep.equal([
        ['Difficulty', 1 / 4],
        ['LastCity', 0],
        ['Palace', 1 / 2],
      ]);
    });
  });

  it('should leave an attack by anyone else alone', (): void => {
    const setup = setUp(),
      tile = {};

    setup.city(setup.human, tile, palace());

    expect(
      fight(
        setup,
        setup.unit(setup.human, tile),
        4,
        setup.unit(setup.computer, {})
      )
    ).to.deep.equal([4, []]);
  });
});
