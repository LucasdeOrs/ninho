/**
 * Simulação de 3 dias para balancear os números de `config.ts`.
 * A tabela fica no snapshot (`__snapshots__/simulation-test.ts.snap`): qualquer mudança de
 * balanceamento aparece no diff do PR.
 */
import { applyCare, createPet, viewPet } from '../pet';
import { formatGameDay, toGameDay } from '../time';
import type { CareKind, Mood, PetState, Timestamp } from '../types';
import { brt, care } from '@/test-utils/game';

type Session = { hour: number; minute: number; by: string; kinds: CareKind[] };

const MORNING_A: Session = { hour: 8, minute: 0, by: 'ana', kinds: ['feed', 'bathe', 'play'] };
const LUNCH_B: Session = { hour: 12, minute: 30, by: 'bia', kinds: ['feed', 'play'] };
const EVENING_A: Session = { hour: 19, minute: 0, by: 'ana', kinds: ['feed', 'bathe', 'play'] };
const NIGHT_B: Session = { hour: 22, minute: 30, by: 'bia', kinds: ['feed', 'sleep'] };
const NIGHT_A_ALONE: Session = {
  hour: 21,
  minute: 0,
  by: 'ana',
  kinds: ['feed', 'bathe', 'play', 'sleep'],
};

const TYPICAL_DAY = [MORNING_A, LUNCH_B, EVENING_A, NIGHT_B];
const ONE_PARTNER_DAY = [MORNING_A, NIGHT_A_ALONE];
const NOBODY_DAY: Session[] = [];

const CHECKS = [
  { hour: 7, minute: 30 },
  { hour: 8, minute: 5 },
  { hour: 13, minute: 0 },
  { hour: 18, minute: 30 },
  { hour: 23, minute: 59 },
];

const MOOD_PT: Record<Mood, string> = {
  happy: 'feliz',
  normal: 'tranquilo',
  sad: 'triste',
  hungry: 'com fome',
  sleepy: 'com sono',
  dirty: 'sujinho',
};

type Row = { at: Timestamp; view: ReturnType<typeof viewPet> };

function simulate(days: Session[][]): Row[] {
  const start = { year: 2026, month: 11, day: 10 };
  let pet: PetState = createPet(brt(start.year, start.month, start.day, 7, 0));
  const rows: Row[] = [];

  days.forEach((sessions, index) => {
    const at = (hour: number, minute: number) =>
      brt(start.year, start.month, start.day + index, hour, minute);
    const events = [
      ...sessions.flatMap((session) =>
        session.kinds.map((kind, i) => ({
          time: at(session.hour, session.minute + i),
          run: (p: PetState, t: Timestamp) => applyCare(p, care(kind, session.by, t), t),
        })),
      ),
      ...CHECKS.map((check) => ({
        time: at(check.hour, check.minute),
        run: (p: PetState, t: Timestamp) => {
          rows.push({ at: t, view: viewPet(p, t) });
          return p;
        },
      })),
    ].sort((a, b) => a.time - b.time);

    for (const event of events) {
      pet = event.run(pet, event.time);
    }
  });

  return rows;
}

function toTable(rows: Row[]): string {
  const header =
    '| Dia | Hora | Fome | Limpeza | Diversão | Energia | Humor | Dormindo | Os dois hoje | Sequência |';
  const divider = '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |';
  const lines = rows.map(({ at, view }) => {
    const time = new Date(at - 3 * 3600 * 1000).toISOString().slice(11, 16);
    const n = view.needs;
    return `| ${formatGameDay(toGameDay(at))} | ${time} | ${Math.round(n.hunger)} | ${Math.round(n.hygiene)} | ${Math.round(n.fun)} | ${Math.round(n.energy)} | ${MOOD_PT[view.mood]} | ${view.asleep ? 'sim' : 'não'} | ${view.bothCaredToday ? 'sim' : 'não'} | ${view.streak} |`;
  });
  return ['', header, divider, ...lines, ''].join('\n');
}

describe('3-day simulation', () => {
  test('typical couple: each partner cares twice a day', () => {
    const rows = simulate([TYPICAL_DAY, TYPICAL_DAY, TYPICAL_DAY]);

    // Nunca triste nem com fome; a sequência sobe 1 por dia.
    for (const { view } of rows) {
      expect(['happy', 'normal', 'sleepy']).toContain(view.mood);
    }
    expect(rows.at(-1)?.view.streak).toBe(3);
    expect(toTable(rows)).toMatchSnapshot();
  });

  test('only one partner cares, twice a day', () => {
    const rows = simulate([ONE_PARTNER_DAY, ONE_PARTNER_DAY, ONE_PARTNER_DAY]);
    expect(toTable(rows)).toMatchSnapshot();

    // Sem o parceiro o filhote fica com fome, mas nunca triste; a sequência não anda.
    for (const { view } of rows) {
      expect(view.mood).not.toBe('sad');
      expect(view.streak).toBe(0);
    }
  });

  test('a day without anyone: sad and streak reset, then recovers', () => {
    const rows = simulate([TYPICAL_DAY, NOBODY_DAY, TYPICAL_DAY]);
    const perDay = CHECKS.length;
    const day2 = rows.slice(perDay, 2 * perDay);
    const day3 = rows.slice(2 * perDay);

    expect(day2.at(-1)?.view.mood).toBe('sad');
    expect(day3[0].view.streak).toBe(0);
    // A rodada da manhã (só a Ana, às 08:00) já tira o filhote do triste.
    expect(day3[0].view.mood).toBe('sad');
    expect(day3[1].view.mood).not.toBe('sad');
    for (const { view } of day3.slice(1)) {
      expect(view.mood).not.toBe('sad');
    }
    expect(day3.at(-1)?.view.streak).toBe(1);
    expect(day3.at(-1)?.view.mood).not.toBe('sad');
    expect(toTable(rows)).toMatchSnapshot();
  });
});
