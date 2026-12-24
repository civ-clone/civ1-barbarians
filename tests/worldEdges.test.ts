// Land uprisings on a world with edges, one that doesn't wrap (civ-clone/web-renderer#2354), and that a world that
//  wraps is searched as it always was.
import FillGenerator from '@civ-clone/core-world/tests/lib/FillGenerator';
import { Land } from '@civ-clone/core-terrain/Types';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import { near } from '../lib/landUprising';

const width = 20,
  height = 16;

const worldWith = (options: { [key: string]: any }): Promise<World> =>
  new World(
    new FillGenerator(height, width, Land, options),
    new RuleRegistry(),
    new LandMassRegistry()
  ).build();

// The rolls that draw the tile `dx`, `dy` from the centre, out of the 13 × 13 box round it.
const rollsFor = (dx: number, dy: number): number[] => [
  (dx + 6.5) / 13,
  (dy + 6.5) / 13,
];

// What `near` draws `dx`, `dy` from `centre`, as `x,y` or `null`, and how many rolls it took.
const drawn = (
  world: World,
  centre: [number, number],
  dx: number,
  dy: number
): [string | null, number] => {
  const rolls = rollsFor(dx, dy),
    tile = near(world, world.get(...centre), (): number => rolls.shift()!);

  return [tile === null ? null : `${tile.x()},${tile.y()}`, 2 - rolls.length];
};

// Every tile of the box round `centre`, row by row.
const box = (world: World, centre: [number, number]): (string | null)[] => {
  const tiles: (string | null)[] = [];

  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const [tile, rolls] = drawn(world, centre, dx, dy);

      expect(rolls).to.equal(2);

      tiles.push(tile);
    }
  }

  return tiles;
};

// As the release before a world could have edges (0.1.8) drew it: `null` past the top or bottom row, and round the
//  world east to west.
const wrapped = (centre: [number, number]): (string | null)[] => {
  const tiles: (string | null)[] = [];

  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const x = (centre[0] + dx + width) % width,
        y = centre[1] + dy;

      tiles.push(y < 0 || y >= height ? null : `${x},${y}`);
    }
  }

  return tiles;
};

describe('a tile drawn near a city for a land uprising', (): void => {
  it('should be none past an east or west edge, for the same two rolls', async (): Promise<void> => {
    const world = await worldWith({ wrapX: false, wrapY: false });

    expect(world.wrapsX()).to.be.false;
    expect(world.tileAt(-1, 5)).to.be.null;

    expect(drawn(world, [2, 5], -3, 0)).to.eql([null, 2]);
    expect(drawn(world, [17, 5], 3, 1)).to.eql([null, 2]);
    expect(drawn(world, [2, 5], -2, 0)).to.eql(['0,5', 2]);
    expect(drawn(world, [17, 5], 2, 1)).to.eql(['19,6', 2]);
    expect(drawn(world, [2, 2], 0, -3)).to.eql([null, 2]);
    expect(drawn(world, [2, 13], 0, 3)).to.eql([null, 2]);
  });

  it('should be every tile of the box that is on the map, in a corner of a world with edges', async (): Promise<void> => {
    const world = await worldWith({ wrapX: false, wrapY: false }),
      tiles = box(world, [1, 1]);

    // 8 columns (0 to 7) of 8 rows (0 to 7) are on the map.
    expect(tiles.filter((tile) => tile !== null)).to.have.length(64);
    expect(tiles).to.eql(
      wrapped([1, 1]).map((tile, i) => ((i % 13) - 6 + 1 < 0 ? null : tile))
    );
  });

  it('should be none past an east or west edge of a world that wraps north to south only', async (): Promise<void> => {
    const world = await worldWith({ wrapX: false });

    expect(world.wrapsX()).to.be.false;
    expect(world.wrapsY()).to.be.true;
    expect(drawn(world, [2, 5], -3, 0)).to.eql([null, 2]);
    // Past the top row is none, as ever, wrap or not.
    expect(drawn(world, [2, 2], 0, -3)).to.eql([null, 2]);
  });

  it('should be drawn as ever on a world that wraps: round it east to west, none past the top or bottom', async (): Promise<void> => {
    const world = await worldWith({});

    expect(world.wrapsX()).to.be.true;

    (
      [
        [1, 1],
        [18, 14],
        [10, 8],
        [0, 15],
      ] as [number, number][]
    ).forEach((centre): void => {
      expect(box(world, centre)).to.eql(wrapped(centre));
    });
  });

  it("should ask get of a world from a copy of core-world that can't have edges", async (): Promise<void> => {
    const world = await worldWith({}),
      asked: [number, number][] = [],
      old = {
        topology: () => world.topology(),
        height: () => world.height(),
        get: (x: number, y: number): Tile => {
          asked.push([x, y]);

          return world.get(x, y);
        },
      } as unknown as World,
      rolls = rollsFor(-3, 0),
      tile = near(old, world.get(2, 5), (): number => rolls.shift()!);

    expect(asked).to.eql([[-1, 5]]);
    expect([tile!.x(), tile!.y()]).to.eql([19, 5]);
  });
});
