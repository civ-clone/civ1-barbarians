import {
  Battleship,
  Cannon,
  Chariot,
  Diplomat,
  Frigate,
  Horseman,
  Knight,
  Musketman,
  Sail,
  Settlers,
  Swordman,
  Warrior,
} from '@civ-clone/civ1-unit/Units';
import { Chieftain, Emperor } from '@civ-clone/civ1-difficulty/Difficulties';
import { Grassland, Mountains, Ocean } from '@civ-clone/civ1-world/Terrains';
import { Irrigation, Mine } from '@civ-clone/civ1-world/TileImprovements';
import { hordeSquares, hordeUnit } from '../Rules/GoodyHut/barbarians';
import BarbariansRule from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/Barbarians';
import Captured from '@civ-clone/core-city/Rules/Captured';
import CityDestroyed from '@civ-clone/core-city/Rules/Destroyed';
import Destroyed from '@civ-clone/core-unit/Rules/Destroyed';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import TileImprovementRegistry from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import barbarianPlayer from '../lib/barbarianPlayer';
import { RANSOM } from '../lib/ransom';
import Action from '@civ-clone/core-unit/Action';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import UnitLossRegistry from '@civ-clone/core-unit/UnitLossRegistry';
import unitDefeated from '@civ-clone/civ1-unit/Rules/Unit/defeated';
import unitDestroyed from '@civ-clone/civ1-unit/Rules/Unit/destroyed';
import { unleashesBarbarians } from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/action';
import tileImprovementPillaged from '@civ-clone/civ1-world/Rules/TileImprovement/pillaged';
import {
  landingDue,
  raidersAtSea,
  raidersAtSeaAt,
  uprisingSize,
  uprisingUnits,
} from '../Rules/Turn/start';
import { instance as advanceRegistryInstance } from '@civ-clone/core-science/AdvanceRegistry';
import { instance as attributeRegistryInstance } from '@civ-clone/core-civilization/AttributeRegistry';
import { instance as availableGovernmentRegistryInstance } from '@civ-clone/core-government/AvailableGovernmentRegistry';
import { instance as cityNameRegistryInstance } from '@civ-clone/core-civilization/CityNameRegistry';
import { instance as terrainRegistryInstance } from '@civ-clone/core-terrain/TerrainRegistry';
import { instance as traitRegistryInstance } from '@civ-clone/core-civilization/TraitRegistry';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Added from '@civ-clone/core-player/Rules/Added';
import { Anarchy } from '@civ-clone/civ1-government/Governments';
import Automobile from '@civ-clone/base-science-advance-automobile/Automobile';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import Chivalry from '@civ-clone/base-science-advance-chivalry/Chivalry';
import { BarbariansGame } from '../Rules/Turn/start';
import City from '@civ-clone/core-city/City';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Client from '@civ-clone/core-client/Client';
import ClientRegistry from '@civ-clone/core-client/ClientRegistry';
import CurrentPlayerRegistry from '@civ-clone/core-player/CurrentPlayerRegistry';
import Build from '@civ-clone/core-city-build/Rules/Build';
import CivilizationRegistry from '@civ-clone/core-civilization/CivilizationRegistry';
import Created from '@civ-clone/core-unit/Rules/Created';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import Explosives from '@civ-clone/base-science-advance-explosives/Explosives';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GameDifficultyRegistry from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import Generator from '@civ-clone/civ1-player/tests/lib/Generator';
import Industrialization from '@civ-clone/base-science-advance-industrialization/Industrialization';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import LeaderRegistry from '@civ-clone/core-civilization/LeaderRegistry';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import PlayerGovernmentRegistry from '@civ-clone/core-government/PlayerGovernmentRegistry';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import landUprising, { near } from '../lib/landUprising';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import Unit from '@civ-clone/core-unit/Unit';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import WorkedTileRegistry from '@civ-clone/core-city/WorkedTileRegistry';
import World from '@civ-clone/core-world/World';
import cityBuild, { barbarianUnit as builds } from '../Rules/City/build';
import cityGold from '../lib/cityGold';
import { expect } from 'chai';
import { firstSpawnTurn, firstSpawnTurnAt } from '../Rules/Turn/spawning';
import activityOf, {
  BarbarianActivity,
  CLASSIC_ACTIVITY,
} from '../lib/activity';
import Activity from '../Rules/Activity';
import { generateWorld } from '@civ-clone/core-world/tests/lib/buildWorld';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import { nearPole, polarRows } from '../lib/polar';
import registerRules from '../registerRules';
import unitYields from '@civ-clone/civ1-unit/Rules/Unit/yield';
import waterBodyHasAtLeast from '../lib/waterBody';

// A 30 × 30 world: land in the top half, sea in the bottom. A cheap stand-in for a game: real registries and rules
//  enough to add a player and create units, and the rest faked where a formula reads it.
type TestGame = BarbariansGame & {
  rolls: number[];
  sizes: Map<City, number>;
  gold: Map<Player, number>;
  world: World;
  spawnedEvents: unknown[][];
};

// `edges` are the generator's `wrapX` and `wrapY`: `false` for a world with edges on that axis.
const createGame = async (
  topologyId: 'square' | 'hex-odd-r' | 'staggered-iso' = 'square',
  edges: { wrapX?: boolean; wrapY?: boolean } = {}
): Promise<TestGame> => {
  const rules = new RuleRegistry(),
    landMasses = new LandMassRegistry(),
    width = 30,
    height = 30,
    world = await generateWorld(
      new Generator(
        height,
        width,
        (i: number): Terrain =>
          new ((Math.floor(i / width) < 15
            ? Grassland
            : Ocean) as unknown as new () => Terrain)(),
        { topologyId, ...edges },
        rules,
        terrainRegistryInstance
      ),
      rules,
      landMasses
    ),
    engine = new Engine(),
    sizes = new Map<City, number>(),
    gold = new Map<Player, number>(),
    spawnedEvents: unknown[][] = [],
    rolls: number[] = [],
    treasury = (player: Player) => ({
      add: (value: number): void => {
        gold.set(player, (gold.get(player) ?? 0) + value);
      },
      value: () => gold.get(player) ?? 0,
      yield: () => Gold,
    }),
    game = {
      attributes: attributeRegistryInstance,
      cities: new CityRegistry(),
      clients: new ClientRegistry(),
      cityGrowth: {
        getByCity: (city: City) => ({ size: () => sizes.get(city) ?? 1 }),
      },
      cityNames: cityNameRegistryInstance,
      civilizations: new CivilizationRegistry(),
      currentPlayers: new CurrentPlayerRegistry(),
      difficulty: new GameDifficultyRegistry(),
      engine,
      landMasses,
      leaders: new LeaderRegistry(),
      playerGovernments: new PlayerGovernmentRegistry(),
      playerResearch: new PlayerResearchRegistry(),
      playerTreasuries: {
        getByPlayerAndType: (player: Player) => treasury(player),
        // base-barbarians' `payRansom` pays into the player's Gold treasury from 0.1.1 (civ-clone/web-renderer#963).
        getByPlayer: (player: Player) => [treasury(player)],
      },
      playerWorlds: new PlayerWorldRegistry(),
      players: new PlayerRegistry(),
      rng: (): number => (rolls.length > 0 ? rolls.shift()! : 0.5),
      rules,
      tileImprovements: new TileImprovementRegistry(),
      traits: traitRegistryInstance,
      turn: new Turn(),
      units: new UnitRegistry(),
      rolls,
      sizes,
      gold,
      world,
      spawnedEvents,
    } as unknown as TestGame;

  rules.register(
    new Added(
      new Effect((player: Player): void => {
        game.playerGovernments.register(
          new PlayerGovernment(
            player,
            availableGovernmentRegistryInstance,
            rules
          )
        );
        game.playerResearch.register(
          new PlayerResearch(player, advanceRegistryInstance, rules)
        );
      })
    ),
    new Created(new Effect((unit: Unit): void => game.units.register(unit)))
  );

  registerRules(game as any);

  // A ship's capacity, and so whether it takes its raiders aboard, comes from civ1-unit's yield rules.
  rules.register(...unitYields(undefined, rules));

  rules.register(...tileImprovementPillaged(game.tileImprovements, engine));

  [
    'player:spawned',
    'barbarians:raiders-at-sea',
    'barbarians:ransom',
    'barbarians:uprising',
  ].forEach((event: string): void => {
    engine.on(event, (...args: unknown[]): void => {
      spawnedEvents.push([event, ...args]);
    });
  });

  return game;
};

// A civilization: the human's unless told otherwise.
const addCivilization = (
  game: TestGame,
  cityAt: [number, number] | null = null,
  {
    size = 4,
    treasury = 100,
    client = 'human',
  }: {
    size?: number;
    treasury?: number;
    client?: 'human' | 'computer' | 'nobody';
  } = {}
): { player: Player; city: City | null } => {
  const player = new Player(game.rules);

  game.players.register(player);
  game.gold.set(player, treasury);

  if (client === 'human') {
    game.clients.register(new Client(player));
  }

  if (client === 'computer') {
    game.clients.register(new AIClient(player));
  }

  if (cityAt === null) {
    return { player, city: null };
  }

  const city = new City(
    player,
    game.world.get(...cityAt),
    'Test',
    game.rules,
    new WorkedTileRegistry()
  );

  game.cities.register(city);
  game.sizes.set(city, size);

  return { player, city };
};

const startTurn = (game: TestGame, turn: number): void => {
  game.turn.set(turn);
  game.rules.process(Start, game.turn);
};

const barbariansOf = (game: TestGame): Player | undefined =>
  game.players.entries().find((player: Player) => isBarbarian(player));

const events = (game: TestGame, name: string): unknown[][] =>
  game.spawnedEvents.filter(([event]) => event === name);

describe('the gate', (): void => {
  it('opens on turn (5 - level) × 30', (): void => {
    expect([0, 1, 2, 3, 4].map(firstSpawnTurn)).to.eql([150, 120, 90, 60, 30]);
  });

  it('lets nothing land before turn 150 on Chieftain, nor before 30 on Emperor', async (): Promise<void> => {
    for (const [Level, before, after] of [
      [Chieftain, 151, 153],
      [Emperor, 31, 33],
    ] as [typeof Chieftain, number, number][]) {
      const game = await createGame();

      game.difficulty.set(Level);
      addCivilization(game, [5, 5]);

      startTurn(game, before);

      expect(barbariansOf(game), `${Level.name} turn ${before}`).to.be
        .undefined;

      game.rolls.push(0, 0.999);
      startTurn(game, after);

      expect(barbariansOf(game), `${Level.name} turn ${after}`).not.to.be
        .undefined;
      expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(1);
    }
  });

  it('is a rule a variant can take away', async (): Promise<void> => {
    const game = await createGame();

    game.difficulty.set(Chieftain);
    addCivilization(game, [5, 5]);
    game.rules.getById('civ1-barbarians:spawning/from-turn')!.disable();

    game.rolls.push(0, 0.999);
    startTurn(game, 9);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(1);
  });
});

describe('sea landings', (): void => {
  it('come every 8th turn, not between', async (): Promise<void> => {
    const game = await createGame();

    game.difficulty.set(Emperor);
    addCivilization(game, [5, 5]);

    for (const turn of [34, 35, 36, 37, 38, 39, 40]) {
      game.rolls.push(0.999);
      startTurn(game, turn);
    }

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(0);

    game.rolls.push(0, 0.999);
    startTurn(game, 41);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(1);
  });

  it('stop once anyone has Automobile', async (): Promise<void> => {
    const game = await createGame(),
      { player } = addCivilization(game, [5, 5]);

    game.difficulty.set(Emperor);
    game.playerResearch.getByPlayer(player).addAdvance(Automobile);

    game.rolls.push(0, 0.999);
    startTurn(game, 41);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(0);
    expect(barbariansOf(game)).to.be.undefined;
  });

  it('bring a Sail with Swordmen and a Diplomat aboard, clear of the poles, on a real sea', async (): Promise<void> => {
    const game = await createGame();

    game.difficulty.set(Emperor);
    addCivilization(game, [5, 5]);

    game.rolls.push(0, 0.999);
    startTurn(game, 41);

    const [[, player, ship, tile]] = events(
        game,
        'barbarians:raiders-at-sea'
      ) as [string, Player, Unit, Tile][],
      units = game.units.getByPlayer(player),
      cargo = units.filter((unit: Unit) => unit !== ship);

    expect(isBarbarian(player)).to.be.true;
    expect(ship).to.be.instanceOf(Sail);
    expect(tile.isWater()).to.be.true;
    expect(tile.y()).to.be.at.least(polarRows(30, 3));
    expect(waterBodyHasAtLeast(tile, 16)).to.be.true;
    // Turn 41 is count 39: 1 raider.
    expect(cargo.map((unit: Unit) => unit.constructor)).to.eql([
      Swordman,
      Diplomat,
    ]);
    expect(cargo.every((unit: Unit) => !unit.active())).to.be.true;
    expect(cargo.every((unit: Unit) => unit.tile() === tile)).to.be.true;
    expect((ship as any).cargo()).to.have.members(cargo);
  });

  it('bring a Frigate of Knights from turn 300 once anyone has Explosives', async (): Promise<void> => {
    const game = await createGame(),
      { player: civilization } = addCivilization(game, [5, 5]);

    game.difficulty.set(Emperor);
    game.playerResearch.getByPlayer(civilization).addAdvance(Explosives);

    game.rolls.push(0, 0.999);
    startTurn(game, 305);

    const [[, player, ship]] = events(game, 'barbarians:raiders-at-sea') as [
      string,
      Player,
      Unit
    ][];

    expect(ship).to.be.instanceOf(Frigate);
    expect(
      game.units
        .getByPlayer(player)
        .filter((unit: Unit) => unit !== ship)
        .map((unit: Unit) => unit.constructor)
    ).to.eql([Knight, Knight, Knight, Diplomat]);
  });

  it('are sized by the turn', (): void => {
    expect([0, 149, 150, 299, 300, 600].map(raidersAtSea)).to.eql([
      1, 1, 2, 2, 3, 3,
    ]);
  });
});

describe('land uprisings', (): void => {
  it("rise near the human's city, at least 6 away on its land mass, with Horsemen and a Diplomat", async (): Promise<void> => {
    const game = await createGame(),
      { player: civilization, city } = addCivilization(game, [5, 5], {
        size: 4,
        treasury: 100,
      });

    game.difficulty.set(Emperor);

    // Slot 0 (the city), a chance roll of 0 against gold 80, then one try: x + 6, y + 0, and a group roll of 0.9.
    game.rolls.push(0, 0, 12.5 / 13, 6.5 / 13, 0.9);
    startTurn(game, 34);

    const [[, player, target, tile, guerrilla]] = events(
        game,
        'barbarians:uprising'
      ) as [string, Player, City, Tile, boolean][],
      units = game.units.getByPlayer(player);

    expect(isBarbarian(player)).to.be.true;
    expect(player).not.to.equal(civilization);
    expect(target).to.equal(city);
    expect([tile.x(), tile.y()]).to.eql([11, 5]);
    expect(tile.distanceFrom(city!.tile())).to.be.at.least(6);
    expect(game.landMasses.getByTile(tile)).to.equal(
      game.landMasses.getByTile(city!.tile())
    );
    expect(guerrilla).to.be.false;
    expect(units.map((unit: Unit) => unit.constructor)).to.eql([
      Horseman,
      Horseman,
      Diplomat,
    ]);
    expect(units.every((unit: Unit) => unit.tile() === tile)).to.be.true;
  });

  it("are a chance of the city's gold in 100, drawn from 128 slots", async (): Promise<void> => {
    const game = await createGame();

    addCivilization(game, [5, 5], { size: 4, treasury: 100 });
    game.difficulty.set(Emperor);

    // Slot 1 of 128: no city there.
    game.rolls.push(1.5 / 128, 0.999);
    startTurn(game, 34);

    expect(events(game, 'barbarians:uprising')).to.have.length(0);

    // Slot 0, but a roll of 80 against gold 80.
    game.rolls.push(0, 0.8, 0.999);
    startTurn(game, 35);

    expect(events(game, 'barbarians:uprising')).to.have.length(0);
    expect(barbariansOf(game)).to.be.undefined;
  });

  // v474.05 (civ-clone/web-renderer#954): `civ1-enhanced` lets any civilization's city rise.
  it("never rise near a computer player's city, nor one whose player has no client, and roll for nothing more", async (): Promise<void> => {
    for (const client of ['computer', 'nobody'] as const) {
      const game = await createGame();

      addCivilization(game, [5, 5], { size: 4, treasury: 100, client });
      game.difficulty.set(Emperor);

      // Slot 0, the city, and what would be a roll of 0 against gold 80 and a square for it.
      game.rolls.push(0, 0, 12.5 / 13, 6.5 / 13, 0.9);
      startTurn(game, 34);

      expect(events(game, 'barbarians:uprising'), client).to.have.length(0);
      expect(barbariansOf(game), client).to.be.undefined;
      expect(game.rolls, client).to.eql([0, 12.5 / 13, 6.5 / 13, 0.9]);
    }
  });

  it("draw the human's city from the same slots as every other civilization's", async (): Promise<void> => {
    const game = await createGame();

    addCivilization(game, [20, 5], { client: 'computer' });

    const { city } = addCivilization(game, [5, 5], { size: 4, treasury: 100 });

    game.difficulty.set(Emperor);

    // Slot 0 is the computer's city.
    game.rolls.push(0, 0, 12.5 / 13, 6.5 / 13, 0.9);
    startTurn(game, 34);

    expect(events(game, 'barbarians:uprising')).to.have.length(0);

    // Slot 1 is the human's.
    game.rolls.splice(0);
    game.rolls.push(1.5 / 128, 0, 12.5 / 13, 6.5 / 13, 0.9);
    startTurn(game, 35);

    const [[, , target]] = events(game, 'barbarians:uprising') as [
      string,
      Player,
      City
    ][];

    expect(target).to.equal(city);
  });

  it('are Musketmen and Cannon in fours once anyone has Industrialization', (): void => {
    expect(uprisingUnits(10, false)).to.eql([
      Horseman,
      Horseman,
      Horseman,
      Horseman,
      Chariot,
      Chariot,
      Chariot,
      Chariot,
      Horseman,
      Diplomat,
    ]);
    expect(uprisingUnits(6, true)).to.eql([
      Musketman,
      Musketman,
      Musketman,
      Musketman,
      Cannon,
      Diplomat,
    ]);
  });

  it('are at least 3 strong, and grow with the city', (): void => {
    expect(uprisingSize(1, 0.99)).to.equal(3);
    expect(uprisingSize(4, 0.99)).to.equal(3);
    expect(uprisingSize(12, 0.99)).to.equal(6);
    expect(uprisingSize(12, 0)).to.equal(3);
  });

  it('say so when the world has Industrialization', async (): Promise<void> => {
    const game = await createGame(),
      { player: civilization } = addCivilization(game, [5, 5], {
        size: 4,
        treasury: 100,
      });

    game.difficulty.set(Emperor);
    game.playerResearch.getByPlayer(civilization).addAdvance(Industrialization);
    game.rolls.push(0, 0, 12.5 / 13, 6.5 / 13, 0.9);
    startTurn(game, 34);

    const [[, player, , , guerrilla]] = events(game, 'barbarians:uprising') as [
      string,
      Player,
      City,
      Tile,
      boolean
    ][];

    expect(guerrilla).to.be.true;
    expect(
      game.units.getByPlayer(player).map((unit: Unit) => unit.constructor)
    ).to.eql([Musketman, Musketman, Diplomat]);
  });

  // civ-clone/web-renderer#980: a storage-coordinate box isn't a radius off the square grid.
  for (const topologyId of ['hex-odd-r', 'staggered-iso'] as const) {
    it(`on the ${topologyId} grid, rise on a square the grid puts within 6, drawn with one roll`, async (): Promise<void> => {
      const game = await createGame(topologyId),
        { city } = addCivilization(game, [5, 6], { size: 4, treasury: 100 }),
        topology = game.world.topology(),
        area = topology.area(5, 6, 6),
        // The first square of the area that will do: land, at least 6 from the city.
        index = area.findIndex(
          ([x, y]: [number, number]): boolean =>
            game.world.get(x, y).isLand() &&
            game.world.get(x, y).distanceFrom(city!.tile()) >= 6
        );

      expect(topology.id()).to.equal(topologyId);
      expect(index).not.to.equal(-1);

      game.difficulty.set(Emperor);
      // Slot 0, a chance roll of 0, one roll for the square, and a group roll of 0.9.
      game.rolls.push(0, 0, (index + 0.5) / area.length, 0.9);
      startTurn(game, 34);

      const [[, , target, tile]] = events(game, 'barbarians:uprising') as [
        string,
        Player,
        City,
        Tile
      ][];

      expect(target).to.equal(city);
      expect([tile.x(), tile.y()]).to.eql(area[index]);
      expect(topology.steps(tile.x(), tile.y(), 5, 6)).to.be.at.most(6);
      expect(game.rolls).to.eql([]);
    });
  }
});

describe('the barbarian player', (): void => {
  it('is made once, on Anarchy, with no advances, and leaves the registries empty', async (): Promise<void> => {
    const game = await createGame();

    game.difficulty.set(Emperor);
    addCivilization(game, [5, 5]);

    game.rolls.push(0, 0.999);
    startTurn(game, 41);
    game.rolls.push(0, 0.999);
    startTurn(game, 49);

    const barbarians = game.players
      .entries()
      .filter((player: Player) => isBarbarian(player));

    expect(barbarians).to.have.length(1);
    expect(events(game, 'player:spawned')).to.have.length(1);

    const [player] = barbarians;

    expect(player.civilization()).to.be.instanceOf(Barbarian);
    expect(player.civilization().leader()!.name()).to.equal('Attila');
    expect(game.playerGovernments.getByPlayer(player).is(Anarchy)).to.be.true;
    expect(game.playerResearch.getByPlayer(player).complete()).to.have.length(
      0
    );
    expect(game.civilizations.length).to.equal(0);
    expect(game.leaders.length).to.equal(0);
    expect(game.playerWorlds.getByPlayer(player)).not.to.be.undefined;
    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(2);
  });

  it('joins the turn under way, last, so its first raiders move at once', async (): Promise<void> => {
    const game = await createGame(),
      { player: civilization } = addCivilization(game, [5, 5]);

    game.difficulty.set(Emperor);
    game.currentPlayers.register(civilization);

    game.rolls.push(0, 0.999);
    startTurn(game, 41);

    expect(game.currentPlayers.entries()).to.eql([
      civilization,
      barbariansOf(game),
    ]);
  });

  it('is left for the turn to queue when none is under way', async (): Promise<void> => {
    const game = await createGame();

    addCivilization(game, [5, 5]);
    game.difficulty.set(Emperor);

    game.rolls.push(0, 0.999);
    startTurn(game, 41);

    expect(game.currentPlayers.length).to.equal(0);
  });
});

describe('cityGold', (): void => {
  it("shares the owner's gold among its citizens, in whole gold", (): void => {
    const player = {} as Player,
      big = { player: () => player } as unknown as City,
      small = { player: () => player } as unknown as City,
      sizes = new Map<City, number>([
        [big, 6],
        [small, 3],
      ]),
      dependencies = {
        cities: { getByPlayer: () => [big, small] },
        cityGrowth: {
          getByCity: (city: City) => ({ size: () => sizes.get(city)! }),
        },
        playerTreasuries: { getByPlayerAndType: () => ({ value: () => 100 }) },
      };

    // 100 × 6 ÷ 10 and 100 × 3 ÷ 10.
    expect(cityGold(big, dependencies as any)).to.equal(60);
    expect(cityGold(small, dependencies as any)).to.equal(30);
  });
});

describe('the poles', (): void => {
  it("are the same share of the map as v474.05's rows", (): void => {
    expect(polarRows(50, 3)).to.equal(3);
    expect(polarRows(50, 2)).to.equal(2);
    expect(polarRows(100, 3)).to.equal(6);
    expect(polarRows(30, 2)).to.equal(1);
  });

  it('are where a tile is near', (): void => {
    const map = { height: () => 50 },
      tile = (y: number) => ({ map: () => map, y: () => y } as unknown as Tile);

    expect(nearPole(tile(0), 2)).to.be.true;
    expect(nearPole(tile(1), 2)).to.be.true;
    expect(nearPole(tile(2), 2)).to.be.false;
    expect(nearPole(tile(47), 2)).to.be.false;
    expect(nearPole(tile(48), 2)).to.be.true;
  });
});

// v474.05's (civ-clone/web-renderer#954): `civ1-enhanced` lets a barbarian city build any attacking land unit two
//  civilizations can build.
describe('what a barbarian city builds', (): void => {
  it('is a Warrior while the barbarians have no unit, then a Swordman, and a Knight once anyone has Explosives', async (): Promise<void> => {
    const game = await createGame(),
      { player } = addCivilization(game),
      barbarians = barbarianPlayer(game as any, game.world),
      unit = (): typeof Unit =>
        builds(barbarians, game.playerResearch, game.units);

    expect(unit(), 'no units').to.equal(Warrior);

    const raider = barbarianUnit(game, Horseman, [5, 5]);

    expect(unit(), 'a unit').to.equal(Swordman);

    // Chivalry, which Knights need elsewhere, says nothing here.
    game.playerResearch.getByPlayer(player).addAdvance(Chivalry);

    expect(unit(), 'Chivalry').to.equal(Swordman);

    game.playerResearch.getByPlayer(player).addAdvance(Explosives);

    expect(unit(), 'Explosives').to.equal(Knight);

    raider.setDestroyed();

    expect(unit(), 'none left').to.equal(Warrior);
  });

  it("is the only thing a barbarian city may build, and the rule is no other city's", async (): Promise<void> => {
    const game = await createGame(),
      { city } = addCivilization(game, [5, 5]),
      barbarians = barbarianPlayer(game as any, game.world),
      barbarianCity = { player: () => barbarians } as unknown as City,
      registry = new RuleRegistry(),
      can = (city: City, Item: unknown): boolean =>
        registry
          .process(Build, city, Item as any)
          .every((criterion: any): boolean => criterion.validate());

    registry.register(...cityBuild(game.playerResearch, game.units));
    barbarianUnit(game, Horseman, [5, 6]);

    expect(can(barbarianCity, Swordman), 'Swordman').to.be.true;
    [
      Warrior,
      Knight,
      Horseman,
      Settlers,
      Diplomat,
      Battleship,
      class Granary {},
    ].forEach((Item): void => {
      expect(can(barbarianCity, Item), Item.name).to.be.false;
    });
    expect(registry.process(Build, city!, Warrior as any)).to.have.length(0);
  });
});

// A barbarian unit of `UnitType` on `at`, as one spawned or built would be.
const barbarianUnit = (
  game: TestGame,
  UnitType: typeof Unit,
  at: [number, number]
): Unit => {
  const player = barbarianPlayer(game as any, game.world),
    unit = new (UnitType as any)(
      null,
      player,
      game.world.get(...at),
      game.rules
    );

  game.units.register(unit);

  return unit;
};

const civilizationUnit = (
  game: TestGame,
  player: Player,
  UnitType: typeof Unit,
  at: [number, number]
): Unit => {
  const unit = new (UnitType as any)(
    null,
    player,
    game.world.get(...at),
    game.rules
  );

  game.units.register(unit);

  return unit;
};

const hutAt = (game: TestGame, at: [number, number]) =>
  ({ tile: () => game.world.get(...at) } as any);

describe('a goody hut', (): void => {
  it('unleashes barbarians when no city is within 4 and the player has one', async (): Promise<void> => {
    const game = await createGame(),
      { player } = addCivilization(game, [5, 5]),
      { player: cityless } = addCivilization(game),
      unitOf = (owner: Player) => ({ player: () => owner } as any);

    expect(
      unleashesBarbarians(hutAt(game, [12, 5]), unitOf(player), game.cities),
      'far from any city'
    ).to.be.true;
    expect(
      unleashesBarbarians(hutAt(game, [8, 5]), unitOf(player), game.cities),
      'within 4 of a city'
    ).to.be.false;
    expect(
      unleashesBarbarians(hutAt(game, [12, 5]), unitOf(cityless), game.cities),
      'with no city of its own'
    ).to.be.false;
  });

  it('puts 3, 4 or 8 units round the hut for 1, 2 or 3 cities, clockwise from the north', async (): Promise<void> => {
    const game = await createGame(),
      hut = game.world.get(10, 5),
      at = (tiles: Tile[]) => tiles.map((tile) => [tile.x(), tile.y()]);

    expect(at(hordeSquares(hut, 1, () => true))).to.eql([
      [10, 4],
      [11, 6],
      [9, 5],
    ]);
    expect(hordeSquares(hut, 2, () => true)).to.have.length(4);
    expect(hordeSquares(hut, 3, () => true)).to.have.length(8);
    expect(hordeSquares(hut, 7, () => true)).to.have.length(8);
  });

  it('sends a Horseman, or a Swordman on Mountains', (): void => {
    expect(hordeUnit({ terrain: () => new Grassland() } as any)).to.equal(
      Horseman
    );
    expect(hordeUnit({ terrain: () => new Mountains() } as any)).to.equal(
      Swordman
    );
  });

  it('raises a barbarian horde on the free land round it, passing over squares that are taken', async (): Promise<void> => {
    const game = await createGame(),
      { player } = addCivilization(game, [5, 5]),
      blocker = new Warrior(null, player, game.world.get(10, 4), game.rules);

    game.units.register(blocker);

    game.rules.process(BarbariansRule, hutAt(game, [10, 5]), {
      player: () => player,
    } as any);

    const barbarians = barbariansOf(game)!,
      horde = game.units.getByPlayer(barbarians);

    expect(horde.map((unit: Unit) => unit.constructor)).to.eql([
      Horseman,
      Horseman,
    ]);
    expect(
      horde.map((unit: Unit) => [unit.tile().x(), unit.tile().y()])
    ).to.eql([
      [11, 6],
      [9, 5],
    ]);
  });
});

describe('ransom', (): void => {
  // A battle as `Attack` ends one: `Defeated` for the loser, with the attack, whose unit is the attacker. civ1-unit's
  //  rules take the defeated defender's stack with it outside a city.
  const fight = (
    game: TestGame,
    attacker: Unit,
    defender: Unit,
    attackerWins: boolean = true
  ): void => {
    const action = { unit: (): Unit => attacker } as unknown as Action;

    if (attackerWins) {
      game.rules.process(Defeated, defender, attacker, action);

      return;
    }

    game.rules.process(Defeated, attacker, defender, action);
  };

  const withCombat = async (): Promise<TestGame> => {
    const game = await createGame();

    game.rules.register(
      ...unitDefeated(
        game.cities,
        game.rules,
        game.tileImprovements,
        game.units,
        game.engine
      ),
      // The registries it is not given are only ever empty here.
      ...unitDestroyed(
        game.units,
        undefined,
        game.engine,
        undefined,
        new UnitLossRegistry()
      )
    );

    return game;
  };

  it('pays 100 gold for a lone barbarian leader beaten by a civilization', async (): Promise<void> => {
    const game = await withCombat(),
      { player } = addCivilization(game, [5, 5], { treasury: 0 }),
      attacker = civilizationUnit(game, player, Horseman, [12, 4]),
      leader = barbarianUnit(game, Diplomat, [12, 5]);

    fight(game, attacker, leader);

    expect(RANSOM).to.equal(100);
    expect(leader.destroyed()).true;
    expect(game.gold.get(player)).to.equal(100);
    expect(events(game, 'barbarians:ransom')).to.eql([
      ['barbarians:ransom', player, leader, 100],
    ]);
  });

  it('pays nothing for a leader killed in a stack another unit defended, as v474.05', async (): Promise<void> => {
    const game = await withCombat(),
      { player } = addCivilization(game, [5, 5], { treasury: 0 }),
      attacker = civilizationUnit(game, player, Horseman, [12, 4]),
      defender = barbarianUnit(game, Swordman, [12, 5]),
      leader = barbarianUnit(game, Diplomat, [12, 5]);

    fight(game, attacker, defender);

    expect(leader.destroyed()).true;
    expect(game.gold.get(player)).to.equal(0);
    expect(events(game, 'barbarians:ransom')).to.have.length(0);
  });

  // A leader defends only a stack with nothing stronger in it: here, another leader.
  it('pays once for two leaders together: for the one who defends and loses, not the one killed with him', async (): Promise<void> => {
    const game = await withCombat(),
      { player } = addCivilization(game, [5, 5], { treasury: 0 }),
      attacker = civilizationUnit(game, player, Horseman, [12, 4]),
      leader = barbarianUnit(game, Diplomat, [12, 5]),
      other = barbarianUnit(game, Diplomat, [12, 5]);

    fight(game, attacker, leader);

    expect(other.destroyed()).true;
    expect(game.gold.get(player)).to.equal(100);
    expect(events(game, 'barbarians:ransom')).to.eql([
      ['barbarians:ransom', player, leader, 100],
    ]);
  });

  it('pays nothing for a leader who attacks and loses, who disbands, nor for any other barbarian', async (): Promise<void> => {
    const game = await withCombat(),
      { player } = addCivilization(game, [5, 5], { treasury: 0 }),
      defender = civilizationUnit(game, player, Horseman, [12, 4]);

    fight(game, barbarianUnit(game, Diplomat, [12, 5]), defender, false);
    game.rules.process(Destroyed, barbarianUnit(game, Diplomat, [12, 6]), null);
    fight(game, defender, barbarianUnit(game, Horseman, [12, 7]));

    expect(game.gold.get(player)).to.equal(0);
    expect(events(game, 'barbarians:ransom')).to.have.length(0);
  });

  it('pays nothing to a barbarian who beats a barbarian leader', async (): Promise<void> => {
    const game = await withCombat(),
      { player } = addCivilization(game, [5, 5], { treasury: 0 });

    fight(
      game,
      barbarianUnit(game, Horseman, [12, 4]),
      barbarianUnit(game, Diplomat, [12, 5])
    );

    expect(game.gold.get(player)).to.equal(0);
    expect(events(game, 'barbarians:ransom')).to.have.length(0);
  });
});

describe('a city barbarians take', (): void => {
  it('burns when the strongest barbarian there attacks at 2 or less, and is captured otherwise', async (): Promise<void> => {
    for (const [UnitType, burns] of [
      [Horseman, true],
      [Musketman, true],
      [Swordman, false],
      [Knight, false],
    ] as [typeof Unit, boolean][]) {
      const game = await createGame(),
        { city } = addCivilization(game, [5, 5]),
        raider = barbarianUnit(game, UnitType, [5, 5]);

      city!.capture(raider.player());

      expect(city!.destroyed(), UnitType.name).to.equal(burns);
      expect(isBarbarian(city!.player()), UnitType.name).to.be.true;
    }
  });

  it('is destroyed once when the usual capture already destroyed it, as a size-1 city is', async (): Promise<void> => {
    const game = await createGame(),
      { city } = addCivilization(game, [5, 5], { size: 1 }),
      raider = barbarianUnit(game, Horseman, [5, 5]);
    let destroyed = 0;

    // As `civ1-city`'s shrink does, at the usual priority, ahead of the burning.
    game.rules.register(
      new Captured(
        new Effect((captured: City): void => {
          captured.destroy(null);
        })
      ),
      new CityDestroyed(
        new Effect((): void => {
          destroyed++;
        })
      )
    );

    city!.capture(raider.player());

    expect(city!.destroyed()).to.be.true;
    expect(destroyed).to.equal(1);
  });

  it('is not burned with no barbarian on its square', async (): Promise<void> => {
    const game = await createGame(),
      { city } = addCivilization(game, [5, 5]);

    barbarianUnit(game, Horseman, [9, 5]);
    city!.capture(barbariansOf(game)!);

    expect(city!.destroyed()).to.be.false;
  });
});

describe('pillage', (): void => {
  const leaving = (from: Tile) => ({ from: () => from } as any);

  it('wrecks irrigation and mines a mounted or gunpowder raider leaves near a civilization, and stops it', async (): Promise<void> => {
    for (const UnitType of [Horseman, Chariot, Musketman, Cannon]) {
      const game = await createGame(),
        from = game.world.get(8, 5),
        irrigation = new Irrigation(from, game.rules),
        mine = new Mine(from, game.rules);

      addCivilization(game, [5, 5]);
      game.tileImprovements.register(irrigation, mine);

      const raider = barbarianUnit(game, UnitType, [9, 5]);

      game.rules.process(Moved, raider, leaving(from));

      expect(game.tileImprovements.getByTile(from), UnitType.name).to.eql([]);
      expect(raider.moves().value(), UnitType.name).to.equal(0);
      expect(raider.active(), UnitType.name).to.be.false;
    }
  });

  it('is left to the others, and never happens in a city, near a barbarian city or without moving', async (): Promise<void> => {
    const game = await createGame(),
      from = game.world.get(8, 5),
      { city } = addCivilization(game, [5, 5]),
      check = (unit: Unit, tile: Tile, label: string): void => {
        const improvement = new Irrigation(tile, game.rules);

        game.tileImprovements.register(improvement);
        game.rules.process(Moved, unit, leaving(tile));

        expect(game.tileImprovements.getByTile(tile), label).to.include(
          improvement
        );
      };

    check(barbarianUnit(game, Swordman, [9, 5]), from, 'a Swordman');
    check(barbarianUnit(game, Knight, [9, 5]), from, 'a Knight');
    check(barbarianUnit(game, Horseman, [8, 5]), from, 'an attack, unmoved');
    check(
      barbarianUnit(game, Horseman, [6, 5]),
      city!.tile(),
      'leaving a city'
    );

    city!.capture(barbariansOf(game)!);

    check(
      barbarianUnit(game, Horseman, [9, 5]),
      game.world.get(7, 5),
      "near the barbarians' own city"
    );
  });
});

describe('the activity level (civ-clone/web-renderer#1008)', (): void => {
  // A game whose `Activity` rule answers v474.05's numbers with `changes`.
  const at = async (changes: Partial<BarbarianActivity>): Promise<TestGame> => {
    const game = await createGame();

    game.rules.register(
      new Activity(
        new Effect(
          (): BarbarianActivity => ({ ...CLASSIC_ACTIVITY, ...changes })
        )
      )
    );

    return game;
  };

  it("is v474.05's with no Activity rule, or none switched on, and otherwise the rule's", async (): Promise<void> => {
    const game = await createGame();

    expect(activityOf(game.rules)).to.equal(CLASSIC_ACTIVITY);
    expect(CLASSIC_ACTIVITY).to.eql({
      onset: 30,
      landingEvery: 8,
      raidersEvery: 150,
      extra: 0,
      uprisingChance: 1,
    });

    const rule = new Activity(
      new Effect(
        (): BarbarianActivity => ({ ...CLASSIC_ACTIVITY, landingEvery: 16 })
      )
    );

    game.rules.register(rule);

    expect(activityOf(game.rules).landingEvery).to.equal(16);

    rule.disable();

    expect(activityOf(game.rules)).to.equal(CLASSIC_ACTIVITY);
  });

  it("gives v474.05's onset, landings and raiders at v474.05's numbers", (): void => {
    const turns = new Array(700).fill(0).map((_, turn: number) => turn);

    expect(
      [0, 1, 2, 3, 4].map((level: number) =>
        firstSpawnTurnAt(level, CLASSIC_ACTIVITY)
      )
    ).to.eql([0, 1, 2, 3, 4].map(firstSpawnTurn));
    expect(
      turns.map((turn: number) => landingDue(turn, CLASSIC_ACTIVITY))
    ).to.eql(turns.map((turn: number) => (turn + 1) % 8 === 0));
    expect(
      turns.map((turn: number) => raidersAtSeaAt(turn, CLASSIC_ACTIVITY))
    ).to.eql(turns.map((turn: number) => raidersAtSea(turn)));
  });

  it('sets the onset, and an onset of Infinity lets nothing land or rise', async (): Promise<void> => {
    expect(firstSpawnTurnAt(4, { ...CLASSIC_ACTIVITY, onset: 27 })).to.equal(
      27
    );
    expect(firstSpawnTurnAt(0, { ...CLASSIC_ACTIVITY, onset: 33 })).to.equal(
      165
    );

    const game = await at({ onset: 33 });

    game.difficulty.set(Emperor);
    addCivilization(game, [5, 5]);

    // Count 31 is a landing turn ((31 + 1) % 8 === 0) past v474.05's 30 on Emperor, but before 33.
    game.rolls.push(0, 0.999);
    startTurn(game, 33);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(0);

    startTurn(game, 41);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(1);

    const never = await at({ onset: Infinity });

    never.difficulty.set(Emperor);
    addCivilization(never, [5, 5], { size: 4, treasury: 100 });

    for (let turn = 2; turn < 700; turn++) {
      startTurn(never, turn);
    }

    expect(never.spawnedEvents).to.eql([]);
    expect(barbariansOf(never)).to.be.undefined;
  });

  it('lands every 16th turn with an interval of 16, and never with 0', async (): Promise<void> => {
    expect(
      [7, 15, 23, 31, 47].map((turn: number) =>
        landingDue(turn, { ...CLASSIC_ACTIVITY, landingEvery: 16 })
      )
    ).to.eql([false, true, false, true, true]);

    const game = await at({ landingEvery: 16 });

    game.difficulty.set(Emperor);
    addCivilization(game, [5, 5]);

    // Count 39 ((39 + 1) % 8 === 0) is a landing at 8, not at 16; count 47 is at both.
    game.rolls.push(0.999);
    startTurn(game, 41);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(0);

    game.rolls.length = 0;
    game.rolls.push(0, 0.999);
    startTurn(game, 49);

    expect(events(game, 'barbarians:raiders-at-sea')).to.have.length(1);

    const none = await at({ landingEvery: 0 });

    none.difficulty.set(Emperor);
    addCivilization(none, [5, 5], { client: 'computer' });

    for (let turn = 2; turn < 400; turn++) {
      startTurn(none, turn);
    }

    expect(events(none, 'barbarians:raiders-at-sea')).to.have.length(0);
  });

  it('grows the raiders every `raidersEvery` turns, adds `extra`, and takes no more than a Frigate holds', (): void => {
    expect(
      [0, 99, 100, 199, 200, 600].map((turn: number) =>
        raidersAtSeaAt(turn, { ...CLASSIC_ACTIVITY, raidersEvery: 100 })
      )
    ).to.eql([1, 1, 2, 2, 3, 3]);
    expect(
      [0, 199, 200, 399, 400].map((turn: number) =>
        raidersAtSeaAt(turn, { ...CLASSIC_ACTIVITY, raidersEvery: 200 })
      )
    ).to.eql([1, 1, 2, 2, 3]);
    expect(
      [0, 99, 100, 600].map((turn: number) =>
        raidersAtSeaAt(turn, {
          ...CLASSIC_ACTIVITY,
          raidersEvery: 100,
          extra: 1,
        })
      )
    ).to.eql([2, 2, 3, 3]);
  });

  it('puts every raider and the leader aboard: a Sail of 2, and a Frigate once there are 3', async (): Promise<void> => {
    for (const [turn, Ship, cargo] of [
      [41, Sail, [Swordman, Swordman, Diplomat]],
      [105, Frigate, [Swordman, Swordman, Swordman, Diplomat]],
      [601, Frigate, [Swordman, Swordman, Swordman, Diplomat]],
    ] as [number, typeof Unit, (typeof Unit)[]][]) {
      const game = await at({ raidersEvery: 100, extra: 1 });

      game.difficulty.set(Emperor);
      addCivilization(game, [5, 5]);

      game.rolls.push(0, 0.999);
      startTurn(game, turn);

      const [[, player, ship]] = events(game, 'barbarians:raiders-at-sea') as [
        string,
        Player,
        Unit
      ][];

      expect(ship, `turn ${turn}`).to.be.instanceOf(Ship);
      expect(
        game.units
          .getByPlayer(player)
          .filter((unit: Unit) => unit !== ship)
          .map((unit: Unit) => unit.constructor),
        `turn ${turn}`
      ).to.eql(cargo);
      expect((ship as any).cargo(), `turn ${turn}`).to.have.length(
        cargo.length
      );
    }
  });

  it('adds `extra` to an uprising, scales its chance, and draws nothing for one at a chance of 0', async (): Promise<void> => {
    const bigger = await at({ extra: 1 });

    addCivilization(bigger, [5, 5], { size: 4, treasury: 100 });
    bigger.difficulty.set(Emperor);
    // As "rise near the human's city": 3 units, and 1 more.
    bigger.rolls.push(0, 0, 12.5 / 13, 6.5 / 13, 0.9);
    startTurn(bigger, 34);

    const [[, player]] = events(bigger, 'barbarians:uprising') as [
      string,
      Player
    ][];

    expect(
      bigger.units.getByPlayer(player).map((unit: Unit) => unit.constructor)
    ).to.eql([Horseman, Horseman, Horseman, Diplomat]);

    // Gold 80 at half the chance is 40: a roll of 40 fails, where at v474.05's it rises.
    const half = await at({ uprisingChance: 0.5 });

    addCivilization(half, [5, 5], { size: 4, treasury: 100 });
    half.difficulty.set(Emperor);
    half.rolls.push(0, 0.4, 0.999);
    startTurn(half, 34);

    expect(events(half, 'barbarians:uprising')).to.have.length(0);
    expect(half.rolls).to.eql([0.999]);

    half.rolls.length = 0;
    half.rolls.push(0, 0.39, 12.5 / 13, 6.5 / 13, 0.9);
    startTurn(half, 35);

    expect(events(half, 'barbarians:uprising')).to.have.length(1);

    const none = await at({ uprisingChance: 0 });

    addCivilization(none, [5, 5], { size: 4, treasury: 100 });
    none.difficulty.set(Emperor);
    none.rolls.push(0.123);
    startTurn(none, 34);

    expect(events(none, 'barbarians:uprising')).to.have.length(0);
    expect(none.rolls).to.eql([0.123]);
  });

  it('leaves the goody hut horde as it is', async (): Promise<void> => {
    const game = await at({
        onset: Infinity,
        landingEvery: 0,
        uprisingChance: 0,
      }),
      { player } = addCivilization(game, [5, 5]);

    game.rules.process(BarbariansRule, hutAt(game, [10, 5]), {
      player: () => player,
    } as any);

    expect(
      game.units
        .getByPlayer(barbariansOf(game)!)
        .map((unit: Unit) => unit.constructor)
    ).to.eql([Horseman, Horseman, Horseman]);
  });
});

describe('land uprisings on a world with edges (civ-clone/web-renderer#2354)', (): void => {
  const bounded = { wrapX: false, wrapY: false };

  // The uprising a turn raises beside the human's city at `cityAt`, given the rolls for each try at a tile.
  const uprisingBeside = async (
    cityAt: [number, number],
    ...tries: [number, number][]
  ): Promise<{ game: TestGame; tile: Tile; units: Unit[] }> => {
    const game = await createGame('square', bounded);

    expect(game.world.wrapsX()).to.be.false;
    expect(game.world.wrapsY()).to.be.false;
    expect(game.world.tileAt(-1, 5)).to.be.null;

    addCivilization(game, cityAt, { size: 4, treasury: 100 });
    game.difficulty.set(Emperor);

    // Slot 0 (the city), a chance roll of 0 against gold 80, the tries, and a group roll of 0.9.
    game.rolls.push(
      0,
      0,
      ...tries.flatMap(([dx, dy]) => [(dx + 6.5) / 13, (dy + 6.5) / 13]),
      0.9
    );
    startTurn(game, 34);

    const [[, player, , tile]] = events(game, 'barbarians:uprising') as [
      string,
      Player,
      City,
      Tile
    ][];

    return { game, tile, units: game.units.getByPlayer(player) };
  };

  it('rise on the map beside a city on the west edge, a try past the edge spent like any other', async (): Promise<void> => {
    // 6 west of (0, 5) is off the map; 6 east is land.
    const { game, tile, units } = await uprisingBeside([0, 5], [-6, 0], [6, 0]);

    expect([tile.x(), tile.y()]).to.eql([6, 5]);
    expect(units.map((unit: Unit) => unit.constructor)).to.eql([
      Horseman,
      Horseman,
      Diplomat,
    ]);
    expect(units.every((unit: Unit) => unit.tile() === tile)).to.be.true;
    expect(game.world.includes(tile)).to.be.true;
    // Two rolls a try and no more: every roll given was drawn.
    expect(game.rolls).to.have.length(0);
  });

  it('rise on the map beside a city in a corner', async (): Promise<void> => {
    // Past the top, past the west edge and past both are off the map; 6 east and 6 south is land.
    const { game, tile, units } = await uprisingBeside(
      [0, 0],
      [-6, -6],
      [-6, 0],
      [0, -6],
      [6, 6]
    );

    expect([tile.x(), tile.y()]).to.eql([6, 6]);
    expect(units).to.have.length(3);
    expect(units.every((unit: Unit) => unit.tile() === tile)).to.be.true;
    expect(game.rolls).to.have.length(0);
  });

  it('never rise when every try is off the map, after 99 tries of two rolls each', async (): Promise<void> => {
    const game = await createGame('square', bounded);

    let draws = 0;

    addCivilization(game, [0, 0], { size: 4, treasury: 100 });
    game.difficulty.set(Emperor);
    // Slot 0, a chance roll of 0, and then every roll 0: 6 west and 6 north of the corner, each time.
    game.rng = (): number => {
      draws++;

      return 0;
    };
    landUprising(game as any, (): boolean => true);

    expect(draws).to.equal(2 + 99 * 2);
    expect(events(game, 'barbarians:uprising')).to.have.length(0);
  });

  (['staggered-iso', 'hex-odd-r'] as const).forEach((topologyId): void => {
    it(`draw only tiles on the map near each corner of a ${topologyId} world with edges`, async (): Promise<void> => {
      const { world } = await createGame(topologyId, bounded),
        topology = world.topology();

      expect(world.wrapsX()).to.be.false;
      expect(world.wrapsY()).to.be.false;

      (
        [
          [0, 0],
          [29, 0],
          [0, 29],
          [29, 29],
          [0, 14],
          [15, 29],
        ] as [number, number][]
      ).forEach(([x, y]): void => {
        const centre = world.get(x, y),
          area = topology.area(x, y, 6),
          drawn = new Set<Tile>();

        // Every roll that picks a different tile of the area.
        area.forEach((_, i: number): void => {
          const tile = near(
            world,
            centre,
            (): number => (i + 0.5) / area.length
          );

          expect(tile === null).to.be.false;
          expect(world.includes(tile!)).to.be.true;
          expect(topology.steps(x, y, tile!.x(), tile!.y())).to.be.at.most(6);

          drawn.add(tile!);
        });

        // Fewer than away from the edges, and each one a different tile.
        expect(drawn.size).to.equal(area.length);
        expect(area.length).to.be.lessThan(topology.area(15, 14, 6).length);
      });
    });
  });
});
