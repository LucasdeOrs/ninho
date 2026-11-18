import {
  COUPLE_DAY_BONUS_HEARTS,
  DAILY_CARE_HEARTS_MAX,
  FURNITURE,
  FURNITURE_PRICE_HIGH,
  FURNITURE_PRICE_LOW,
  HEARTS_PER_CARE,
  REPEAT_WINDOW_MINUTES,
  STARTER_FURNITURE,
  STARTER_FURNITURE_PRICE,
} from '../config';
import {
  buyFurniture,
  createHouse,
  furnitureFor,
  isFurnitureId,
  placeFurniture,
  rewardCare,
} from '../house';
import { advanceTo } from '../needs';
import { applyCare, createPet } from '../pet';
import { GameInputError, MINUTE_MS, toGameDay } from '../time';
import {
  FURNITURE_IDS,
  HOUSE_SLOTS,
  type CareAction,
  type CareKind,
  type HouseState,
  type PetState,
} from '../types';
import { brt, care } from '@/test-utils/game';

const T = brt(2026, 11, 18, 9);

/** Casa e filhote depois de uma série de cuidados aceitos, aplicados em ordem. */
function play(
  actions: CareAction[],
  start: { house: HouseState; pet: PetState } = { house: createHouse(), pet: createPet(T) },
) {
  let { house, pet } = start;
  const earned: { care: number; coupleBonus: number }[] = [];
  for (const action of actions) {
    const reward = rewardCare(house, pet, action);
    pet = applyCare(pet, action, action.at);
    house = reward.house;
    earned.push({ care: reward.care, coupleBonus: reward.coupleBonus });
  }
  return { house, pet, earned };
}

function houseWith(hearts: number): HouseState {
  return { ...createHouse(), hearts };
}

function bought(house: HouseState, id: string): HouseState {
  const result = buyFurniture(house, id);
  if (!result.ok) {
    throw new Error(`Compra recusada no teste: ${result.reason}`);
  }
  return result.house;
}

describe('catalog', () => {
  test('the room has 6 slots: sofa, rug, plant, lamp, painting and window', () => {
    expect(HOUSE_SLOTS).toEqual(['sofa', 'rug', 'plant', 'lamp', 'painting', 'window']);
  });

  test.each(HOUSE_SLOTS)(
    '%s has 3 options: the free starter, one for the low price and one for the high price',
    (slot) => {
      const options = furnitureFor(slot);

      expect(options).toHaveLength(3);
      expect(options[0]).toBe(STARTER_FURNITURE[slot]);
      expect(options.map((id) => FURNITURE[id].price)).toEqual([
        STARTER_FURNITURE_PRICE,
        FURNITURE_PRICE_LOW,
        FURNITURE_PRICE_HIGH,
      ]);
      for (const id of options) {
        expect(FURNITURE[id].slot).toBe(slot);
      }
    },
  );

  test('every furniture id is in the catalog once, and only them', () => {
    expect(new Set(FURNITURE_IDS).size).toBe(FURNITURE_IDS.length);
    expect(Object.keys(FURNITURE).sort()).toEqual([...FURNITURE_IDS].sort());
    expect(HOUSE_SLOTS.flatMap((slot) => furnitureFor(slot))).toEqual(FURNITURE_IDS);
  });

  test('the provisional numbers of the ticket', () => {
    expect(HEARTS_PER_CARE).toBe(5);
    expect(COUPLE_DAY_BONUS_HEARTS).toBe(10);
    expect(STARTER_FURNITURE_PRICE).toBe(0);
    expect(FURNITURE_PRICE_LOW).toBe(30);
    expect(FURNITURE_PRICE_HIGH).toBe(60);
  });

  test('the 12 options for sale cost 540 hearts in total', () => {
    const forSale = FURNITURE_IDS.filter((id) => FURNITURE[id].price > 0);

    expect(forSale).toHaveLength(12);
    expect(forSale.reduce((sum, id) => sum + FURNITURE[id].price, 0)).toBe(540);
  });
});

describe('isFurnitureId', () => {
  test('accepts every id of the catalog', () => {
    for (const id of FURNITURE_IDS) {
      expect(isFurnitureId(id)).toBe(true);
    }
  });

  test.each([
    '',
    'sofa',
    'SOFA-PLAIN',
    ' sofa-plain',
    'toString',
    'constructor',
    42,
    null,
    undefined,
  ])('rejects %p', (value) => {
    expect(isFurnitureId(value)).toBe(false);
  });
});

describe('createHouse', () => {
  test('starts with 0 hearts and the 6 starters owned and placed', () => {
    expect(createHouse()).toEqual({
      hearts: 0,
      owned: [
        'sofa-plain',
        'rug-round',
        'plant-cactus',
        'lamp-simple',
        'painting-sketch',
        'window-plain',
      ],
      placed: STARTER_FURNITURE,
      coupleBonusDay: null,
      careHeartsToday: null,
    });
  });

  test('each house is new: changing one does not change the starters or another house', () => {
    const house = createHouse();
    house.placed.sofa = 'sofa-cloud';
    house.owned.push('sofa-cloud');

    expect(STARTER_FURNITURE.sofa).toBe('sofa-plain');
    expect(createHouse().placed.sofa).toBe('sofa-plain');
    expect(createHouse().owned).not.toContain('sofa-cloud');
  });
});

describe('rewardCare: hearts per care', () => {
  test('a care at 100% gives HEARTS_PER_CARE', () => {
    const reward = rewardCare(createHouse(), createPet(T), care('feed', 'ana', T));

    expect(reward).toEqual({
      house: {
        ...createHouse(),
        hearts: HEARTS_PER_CARE,
        careHeartsToday: { day: toGameDay(T), hearts: HEARTS_PER_CARE },
      },
      care: HEARTS_PER_CARE,
      dailyCapReached: false,
      coupleBonus: 0,
    });
  });

  test('a fractional yield is rounded down, and 0% gives nothing', () => {
    // Rendimentos 100%, 50%, 25%, 0%, 0%: 5, 2,5 → 2, 1,25 → 1, 0, 0.
    const { house, earned } = play(
      [0, 1, 2, 3, 4].map((m) => care('feed', 'ana', T + m * MINUTE_MS)),
    );

    expect(earned.map((e) => e.care)).toEqual([5, 2, 1, 0, 0]);
    expect(house.hearts).toBe(8);
    expect(Number.isInteger(house.hearts)).toBe(true);
  });

  test('the repetition is counted by the pet before the care, whoever does it', () => {
    const { earned } = play([
      care('bathe', 'ana', T),
      care('bathe', 'bia', T + MINUTE_MS),
      care('play', 'bia', T + 2 * MINUTE_MS),
    ]);

    expect(earned.map((e) => e.care)).toEqual([5, 2, 5]);
  });

  test('gives full hearts again once the repetition window is over', () => {
    const { earned } = play([
      care('play', 'ana', T),
      care('play', 'ana', T + REPEAT_WINDOW_MINUTES * MINUTE_MS),
    ]);

    expect(earned.map((e) => e.care)).toEqual([5, 5]);
  });

  test('putting an awake pet to sleep gives HEARTS_PER_CARE', () => {
    const { pet, earned } = play([care('sleep', 'ana', T)]);

    expect(pet.sleepingUntil).not.toBeNull();
    expect(earned).toEqual([{ care: HEARTS_PER_CARE, coupleBonus: 0 }]);
  });

  test('putting a pet that is already asleep to sleep gives nothing, whoever does it', () => {
    const { earned } = play([care('sleep', 'ana', T), care('sleep', 'bia', T + 30 * MINUTE_MS)]);

    expect(earned.map((e) => e.care)).toEqual([HEARTS_PER_CARE, 0]);
  });

  test('tapping "sleep" many times in a row does not add up', () => {
    const { house, earned } = play(
      [0, 0, 1, 2, 3].map((m) => care('sleep', 'ana', T + m * MINUTE_MS)),
    );

    expect(earned.map((e) => e.care)).toEqual([HEARTS_PER_CARE, 0, 0, 0, 0]);
    expect(house.hearts).toBe(HEARTS_PER_CARE);
  });

  test('a pet napping on its own is already asleep: putting it to sleep gives nothing', () => {
    // Energia 3 acaba em 1 h pela queda natural, e ele cochila sozinho.
    const tired: PetState = { ...createPet(T), needs: { ...createPet(T).needs, energy: 3 } };
    const at = T + 90 * MINUTE_MS;

    expect(advanceTo(tired, at).sleepingUntil).not.toBeNull();
    expect(rewardCare(createHouse(), tired, care('sleep', 'ana', at)).care).toBe(0);
  });

  test('with full energy the pet does not fall asleep, so it gives nothing', () => {
    const rested: PetState = { ...createPet(T), needs: { ...createPet(T).needs, energy: 100 } };

    expect(applyCare(rested, care('sleep', 'ana', T), T).sleepingUntil).toBeNull();
    expect(rewardCare(createHouse(), rested, care('sleep', 'ana', T)).care).toBe(0);
  });

  test('once the pet woke up, putting it to sleep again gives hearts again', () => {
    // Com energia 80, o sono termina em 1,6 h, quando a energia enche.
    const afterWakingUp = T + 2 * 60 * MINUTE_MS;
    const { earned } = play([care('sleep', 'ana', T), care('sleep', 'ana', afterWakingUp)]);

    expect(earned.map((e) => e.care)).toEqual([HEARTS_PER_CARE, HEARTS_PER_CARE]);
  });

  test('a care that wakes the pet up lets the next "sleep" count again', () => {
    const { earned } = play([
      care('sleep', 'ana', T),
      care('feed', 'ana', T + MINUTE_MS),
      care('sleep', 'ana', T + 2 * MINUTE_MS),
    ]);

    expect(earned.map((e) => e.care)).toEqual([HEARTS_PER_CARE, HEARTS_PER_CARE, HEARTS_PER_CARE]);
  });

  test('does not change the given house or pet', () => {
    const house = houseWith(7);
    const pet = createPet(T);
    const houseCopy = structuredClone(house);
    const petCopy = structuredClone(pet);

    rewardCare(house, pet, care('feed', 'ana', T));

    expect(house).toEqual(houseCopy);
    expect(pet).toEqual(petCopy);
  });

  test('rejects an invalid instant', () => {
    expect(() => rewardCare(createHouse(), createPet(T), care('feed', 'ana', NaN))).toThrow(
      GameInputError,
    );
  });
});

describe('rewardCare: couple bonus', () => {
  test('is paid on the care that makes both have cared on the same day', () => {
    const { house, earned } = play([
      care('feed', 'ana', T),
      care('feed', 'ana', T + MINUTE_MS),
      care('bathe', 'bia', T + 2 * MINUTE_MS),
    ]);

    expect(earned.map((e) => e.coupleBonus)).toEqual([0, 0, COUPLE_DAY_BONUS_HEARTS]);
    expect(house.hearts).toBe(5 + 2 + 5 + COUPLE_DAY_BONUS_HEARTS);
    expect(house.coupleBonusDay).toBe(toGameDay(T));
  });

  test('is paid even when the care itself gives 0 hearts', () => {
    const { earned } = play([
      ...[0, 1, 2].map((m) => care('play', 'ana', T + m * MINUTE_MS)),
      care('play', 'bia', T + 3 * MINUTE_MS),
    ]);

    expect(earned[3]).toEqual({ care: 0, coupleBonus: COUPLE_DAY_BONUS_HEARTS });
  });

  test('is paid by a "sleep" that gives no hearts of its own (the pet was already asleep)', () => {
    const { earned } = play([care('sleep', 'ana', T), care('sleep', 'bia', T + MINUTE_MS)]);

    expect(earned[1]).toEqual({ care: 0, coupleBonus: COUPLE_DAY_BONUS_HEARTS });
  });

  test('is not paid twice on the same game day', () => {
    const { earned } = play([
      care('feed', 'ana', T),
      care('bathe', 'bia', T + MINUTE_MS),
      care('play', 'ana', T + 2 * MINUTE_MS),
      care('sleep', 'bia', T + 3 * MINUTE_MS),
    ]);

    expect(earned.map((e) => e.coupleBonus)).toEqual([0, COUPLE_DAY_BONUS_HEARTS, 0, 0]);
  });

  test('is not paid when only one of the couple cares', () => {
    const { house } = play(
      (['feed', 'bathe', 'play', 'sleep'] as CareKind[]).map((kind, i) =>
        care(kind, 'ana', T + i * MINUTE_MS),
      ),
    );

    expect(house.hearts).toBe(4 * HEARTS_PER_CARE);
    expect(house.coupleBonusDay).toBeNull();
  });

  test('is paid again on the next day, which turns at midnight in Brasília', () => {
    const lateNight = brt(2026, 11, 18, 23, 50);
    const afterMidnight = brt(2026, 11, 19, 0, 10);
    const { house, earned } = play([
      care('feed', 'ana', lateNight),
      care('bathe', 'bia', lateNight + MINUTE_MS),
      care('play', 'ana', afterMidnight),
      care('sleep', 'bia', afterMidnight + MINUTE_MS),
    ]);

    expect(earned.map((e) => e.coupleBonus)).toEqual([
      0,
      COUPLE_DAY_BONUS_HEARTS,
      0,
      COUPLE_DAY_BONUS_HEARTS,
    ]);
    expect(house.coupleBonusDay).toBe(toGameDay(afterMidnight));
  });

  test('midnight UTC (21:00 in Brasília) is still the same game day', () => {
    const evening = brt(2026, 11, 18, 20, 30);
    const afterUtcMidnight = brt(2026, 11, 18, 21, 30);
    const { earned } = play([
      care('feed', 'ana', evening),
      care('bathe', 'bia', evening + MINUTE_MS),
      care('play', 'ana', afterUtcMidnight),
      care('sleep', 'bia', afterUtcMidnight + MINUTE_MS),
    ]);

    expect(earned.map((e) => e.coupleBonus)).toEqual([0, COUPLE_DAY_BONUS_HEARTS, 0, 0]);
  });

  test('a house created after both already cared today pays the bonus on the next care', () => {
    let pet = createPet(T);
    pet = applyCare(pet, care('feed', 'ana', T), T);
    pet = applyCare(pet, care('bathe', 'bia', T + MINUTE_MS), T + MINUTE_MS);

    const { earned } = play(
      [care('play', 'ana', T + 2 * MINUTE_MS), care('sleep', 'bia', T + 3 * MINUTE_MS)],
      { house: createHouse(), pet },
    );

    expect(earned.map((e) => e.coupleBonus)).toEqual([COUPLE_DAY_BONUS_HEARTS, 0]);
  });

  test('is never paid for a day before the last one already paid', () => {
    const house: HouseState = { ...createHouse(), coupleBonusDay: toGameDay(T) + 1 };
    const pet = applyCare(createPet(T), care('feed', 'ana', T), T);

    const reward = rewardCare(house, pet, care('bathe', 'bia', T + MINUTE_MS));

    expect(reward.coupleBonus).toBe(0);
    expect(reward.house.coupleBonusDay).toBe(toGameDay(T) + 1);
  });

  test('reference balance: a couple caring 8 times a day without repeating gets 50 hearts', () => {
    const day: [CareKind, string, number][] = [
      ['feed', 'ana', 9],
      ['bathe', 'ana', 9.5],
      ['play', 'bia', 12],
      ['feed', 'bia', 13],
      ['play', 'ana', 17],
      ['feed', 'ana', 19],
      ['bathe', 'bia', 21],
      ['sleep', 'bia', 22],
    ];
    const { house } = play(
      day.map(([kind, by, hour]) => care(kind, by, brt(2026, 11, 18, 0) + hour * 60 * MINUTE_MS)),
    );

    expect(house.hearts).toBe(8 * HEARTS_PER_CARE + COUPLE_DAY_BONUS_HEARTS);
    expect(house.hearts).toBe(50);
  });
});

describe('rewardCare: daily cap of care hearts', () => {
  const D = toGameDay(T);

  function houseAt(hearts: number, day = D): HouseState {
    return { ...createHouse(), hearts, careHeartsToday: { day, hearts } };
  }

  test('the provisional cap of the ticket', () => {
    expect(DAILY_CARE_HEARTS_MAX).toBe(60);
  });

  test('counts the care hearts of the day, both of the couple together', () => {
    const { house } = play([care('feed', 'ana', T), care('bathe', 'bia', T + MINUTE_MS)]);

    expect(house.careHeartsToday).toEqual({ day: D, hearts: 2 * HEARTS_PER_CARE });
    expect(house.hearts).toBe(2 * HEARTS_PER_CARE + COUPLE_DAY_BONUS_HEARTS);
  });

  test('a care that reaches the cap halfway gives only what is left', () => {
    const reward = rewardCare(
      houseAt(DAILY_CARE_HEARTS_MAX - 2),
      createPet(T),
      care('feed', 'ana', T),
    );

    expect(reward.care).toBe(2);
    expect(reward.dailyCapReached).toBe(true);
    expect(reward.house.hearts).toBe(DAILY_CARE_HEARTS_MAX);
    expect(reward.house.careHeartsToday).toEqual({ day: D, hearts: DAILY_CARE_HEARTS_MAX });
  });

  test('a care that fits exactly in the cap is not cut', () => {
    const reward = rewardCare(
      houseAt(DAILY_CARE_HEARTS_MAX - HEARTS_PER_CARE),
      createPet(T),
      care('feed', 'ana', T),
    );

    expect(reward).toMatchObject({ care: HEARTS_PER_CARE, dailyCapReached: false });
    expect(reward.house.careHeartsToday).toEqual({ day: D, hearts: DAILY_CARE_HEARTS_MAX });
  });

  test('cares after the cap give 0 and say so, but still count for the pet', () => {
    const house = houseAt(DAILY_CARE_HEARTS_MAX);
    const pet = createPet(T);

    const reward = rewardCare(house, pet, care('play', 'ana', T));

    expect(reward).toEqual({ house, care: 0, dailyCapReached: true, coupleBonus: 0 });
    expect(applyCare(pet, care('play', 'ana', T), T).needs.fun).toBeGreaterThan(pet.needs.fun);
  });

  test('a care that would give nothing anyway does not say the cap cut it', () => {
    let pet = createPet(T);
    pet = applyCare(pet, care('sleep', 'ana', T), T);

    const reward = rewardCare(houseAt(DAILY_CARE_HEARTS_MAX), pet, care('sleep', 'ana', T));

    expect(reward).toMatchObject({ care: 0, dailyCapReached: false });
  });

  test('the couple bonus is outside the cap: it is paid even after the cap', () => {
    const pet = applyCare(createPet(T), care('feed', 'ana', T), T);

    const reward = rewardCare(houseAt(DAILY_CARE_HEARTS_MAX), pet, care('bathe', 'bia', T));

    expect(reward).toMatchObject({
      care: 0,
      dailyCapReached: true,
      coupleBonus: COUPLE_DAY_BONUS_HEARTS,
    });
    expect(reward.house.hearts).toBe(DAILY_CARE_HEARTS_MAX + COUPLE_DAY_BONUS_HEARTS);
  });

  test('closes the "wake up and put to sleep" loop over the whole game day', () => {
    // Um cuidado a cada 10 min, das 00:00 às 23:50 de Brasília: acorda e põe para dormir.
    const midnight = brt(2026, 11, 18, 0, 0);
    const cycle: CareKind[] = ['feed', 'sleep', 'bathe', 'sleep', 'play', 'sleep'];
    const actions = Array.from({ length: 24 * 6 }, (_, i) =>
      care(cycle[i % cycle.length], 'ana', midnight + i * 10 * MINUTE_MS),
    );
    expect(new Set(actions.map((a) => toGameDay(a.at))).size).toBe(1);

    let house = createHouse();
    let pet = createPet(midnight);
    let withoutCap = 0;
    let fromCares = 0;
    for (const action of actions) {
      // Com a casa nova, o contador está vazio: é quanto o cuidado renderia sem o teto.
      withoutCap += rewardCare(createHouse(), pet, action).care;
      const reward = rewardCare(house, pet, action);
      fromCares += reward.care;
      house = reward.house;
      pet = applyCare(pet, action, action.at);
    }

    expect(withoutCap).toBeGreaterThan(5 * DAILY_CARE_HEARTS_MAX);
    expect(fromCares).toBe(DAILY_CARE_HEARTS_MAX);
    expect(house.hearts).toBe(DAILY_CARE_HEARTS_MAX);
    expect(house.careHeartsToday).toEqual({ day: toGameDay(midnight), hearts: 60 });
  });

  test('the counter starts again at midnight in Brasília', () => {
    const lateNight = brt(2026, 11, 18, 23, 50);
    const afterMidnight = brt(2026, 11, 19, 0, 10);
    const house = houseAt(DAILY_CARE_HEARTS_MAX, toGameDay(lateNight));
    const pet = createPet(lateNight);

    expect(rewardCare(house, pet, care('feed', 'ana', lateNight)).care).toBe(0);

    const reward = rewardCare(house, pet, care('feed', 'ana', afterMidnight));
    expect(reward).toMatchObject({ care: HEARTS_PER_CARE, dailyCapReached: false });
    expect(reward.house.careHeartsToday).toEqual({
      day: toGameDay(afterMidnight),
      hearts: HEARTS_PER_CARE,
    });
  });

  test('midnight UTC (21:00 in Brasília) does not start the counter again', () => {
    const afterUtcMidnight = brt(2026, 11, 18, 21, 30);
    const reward = rewardCare(
      houseAt(DAILY_CARE_HEARTS_MAX),
      createPet(T),
      care('feed', 'ana', afterUtcMidnight),
    );

    expect(reward).toMatchObject({ care: 0, dailyCapReached: true });
  });

  test('a care on a day before the counter (out of order) gives nothing, not by the cap', () => {
    const house = houseAt(5, D + 1);

    const reward = rewardCare(house, createPet(T), care('feed', 'ana', T));

    expect(reward).toMatchObject({ care: 0, dailyCapReached: false });
    expect(reward.house.careHeartsToday).toEqual({ day: D + 1, hearts: 5 });
  });
});

describe('buyFurniture', () => {
  test('takes the price off the balance and the furniture becomes the couple’s', () => {
    const result = buyFurniture(houseWith(100), 'sofa-velvet');

    expect(result).toEqual({
      ok: true,
      house: {
        ...createHouse(),
        hearts: 100 - FURNITURE_PRICE_LOW,
        owned: [...createHouse().owned, 'sofa-velvet'],
      },
    });
  });

  test('does not place the furniture it buys', () => {
    expect(bought(houseWith(100), 'sofa-velvet').placed.sofa).toBe('sofa-plain');
  });

  test('with the exact balance the purchase goes through and the balance goes to 0', () => {
    const house = bought(houseWith(FURNITURE_PRICE_HIGH), 'lamp-moon');

    expect(house.hearts).toBe(0);
    expect(house.owned).toContain('lamp-moon');
  });

  test('refuses, without changing anything, when hearts are missing', () => {
    const house = houseWith(FURNITURE_PRICE_HIGH - 1);
    const copy = structuredClone(house);

    expect(buyFurniture(house, 'lamp-moon')).toEqual({ ok: false, reason: 'not-enough-hearts' });
    expect(buyFurniture(createHouse(), 'rug-striped')).toEqual({
      ok: false,
      reason: 'not-enough-hearts',
    });
    expect(house).toEqual(copy);
  });

  test('refuses furniture the couple already has, starters included', () => {
    const house = bought(houseWith(100), 'plant-fern');

    expect(buyFurniture(house, 'plant-fern')).toEqual({ ok: false, reason: 'already-owned' });
    expect(buyFurniture(house, 'plant-cactus')).toEqual({ ok: false, reason: 'already-owned' });
  });

  test('already owned comes before missing hearts', () => {
    expect(buyFurniture(createHouse(), 'sofa-plain')).toEqual({
      ok: false,
      reason: 'already-owned',
    });
  });

  test.each(['', 'sofa', 'toString', 'sofa-gold'])('refuses the unknown furniture %p', (id) => {
    expect(buyFurniture(houseWith(1000), id)).toEqual({ ok: false, reason: 'unknown-furniture' });
  });

  test('does not change the given house', () => {
    const house = houseWith(100);
    const copy = structuredClone(house);

    buyFurniture(house, 'window-flowers');

    expect(house).toEqual(copy);
  });

  test('buying everything for sale costs 540 hearts and leaves the couple with all 18', () => {
    let house = houseWith(540);
    for (const id of FURNITURE_IDS.filter((id) => FURNITURE[id].price > 0)) {
      house = bought(house, id);
    }

    expect(house.hearts).toBe(0);
    expect([...house.owned].sort()).toEqual([...FURNITURE_IDS].sort());
  });
});

describe('placeFurniture', () => {
  test('places owned furniture in its slot, in place of the one that was there', () => {
    const house = bought(houseWith(100), 'rug-fluffy');

    const result = placeFurniture(house, 'rug', 'rug-fluffy');

    expect(result).toEqual({
      ok: true,
      house: { ...house, placed: { ...house.placed, rug: 'rug-fluffy' } },
    });
  });

  test('furniture taken out of the room is still the couple’s and can go back', () => {
    const house = bought(houseWith(100), 'painting-stars');
    const placed = placeFurniture(house, 'painting', 'painting-stars');
    if (!placed.ok) throw new Error('não colocou');

    expect(placed.house.owned).toContain('painting-sketch');
    expect(placed.house.owned).toContain('painting-stars');

    const back = placeFurniture(placed.house, 'painting', 'painting-sketch');
    expect(back.ok && back.house.placed.painting).toBe('painting-sketch');
    expect(back.ok && back.house.owned).toEqual(house.owned);
  });

  test('placing the furniture that is already there is accepted and changes nothing', () => {
    const house = createHouse();

    expect(placeFurniture(house, 'sofa', 'sofa-plain')).toEqual({ ok: true, house });
  });

  test('only changes the chosen slot', () => {
    const house = bought(houseWith(100), 'window-curtains');
    const result = placeFurniture(house, 'window', 'window-curtains');

    expect(result.ok && result.house.placed).toEqual({
      ...STARTER_FURNITURE,
      window: 'window-curtains',
    });
  });

  test('refuses furniture of another slot', () => {
    const house = bought(houseWith(100), 'rug-striped');

    expect(placeFurniture(house, 'sofa', 'rug-striped')).toEqual({
      ok: false,
      reason: 'wrong-slot',
    });
    expect(placeFurniture(house, 'sofa', 'rug-round')).toEqual({ ok: false, reason: 'wrong-slot' });
  });

  test('refuses furniture the couple does not have yet', () => {
    expect(placeFurniture(houseWith(1000), 'lamp', 'lamp-paper')).toEqual({
      ok: false,
      reason: 'not-owned',
    });
  });

  test.each(['', 'lamp', 'constructor', 'lamp-disco'])('refuses the unknown furniture %p', (id) => {
    expect(placeFurniture(createHouse(), 'lamp', id)).toEqual({
      ok: false,
      reason: 'unknown-furniture',
    });
  });

  test('does not change the given house', () => {
    const house = bought(houseWith(100), 'sofa-cloud');
    const copy = structuredClone(house);

    placeFurniture(house, 'sofa', 'sofa-cloud');

    expect(house).toEqual(copy);
  });
});
