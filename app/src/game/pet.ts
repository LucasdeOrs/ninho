import {
  CARE_GAIN,
  CARE_NEED,
  INITIAL_NEEDS,
  PLAY_ENERGY_COST,
  REPEAT_MULTIPLIERS,
  REPEAT_WINDOW_MINUTES,
} from './config';
import { deriveMood } from './mood';
import { advanceTo, clampNeed, sleepEnd } from './needs';
import { bothCaredOn, EMPTY_STREAK, recordCare, streakOn } from './streak';
import { assertNotInFuture, assertTimestamp, GameInputError, MINUTE_MS, toGameDay } from './time';
import type { CareAction, CareKind, PetState, PetView, RepeatChain, Timestamp } from './types';

/** Filhote novo, nascido em `at`. */
export function createPet(at: Timestamp): PetState {
  assertTimestamp(at, 'Nascimento');
  return {
    needs: { ...INITIAL_NEEDS },
    updatedAt: at,
    sleepingUntil: null,
    repeats: {},
    streak: EMPTY_STREAK,
  };
}

/** Multiplicador do limite contra repetição e a série atualizada. */
function nextRepeat(
  chain: RepeatChain | undefined,
  at: Timestamp,
): { multiplier: number; chain: RepeatChain } {
  const sameChain = chain !== undefined && at - chain.startedAt < REPEAT_WINDOW_MINUTES * MINUTE_MS;
  const next: RepeatChain = sameChain
    ? { ...chain, count: chain.count + 1 }
    : { startedAt: at, count: 1 };
  const index = Math.min(next.count, REPEAT_MULTIPLIERS.length) - 1;
  return { multiplier: REPEAT_MULTIPLIERS[index], chain: next };
}

function applyEffect(state: PetState, kind: CareKind, at: Timestamp): PetState {
  const asleep = state.sleepingUntil !== null;

  if (kind === 'sleep') {
    if (asleep) {
      // Já está dormindo: nada muda (mas o cuidado conta para o dia).
      return state;
    }
    return { ...state, sleepingUntil: sleepEnd(state.needs.energy, at) };
  }

  // Alimentar, dar banho ou brincar acorda o filhote.
  const { multiplier, chain } = nextRepeat(state.repeats[kind], at);
  const need = CARE_NEED[kind];
  const needs = {
    ...state.needs,
    [need]: clampNeed(state.needs[need] + CARE_GAIN[kind] * multiplier),
  };
  if (kind === 'play') {
    needs.energy = clampNeed(needs.energy - PLAY_ENERGY_COST);
  }
  return { ...state, needs, sleepingUntil: null, repeats: { ...state.repeats, [kind]: chain } };
}

/**
 * Aplica um cuidado. `now` é o relógio de quem processa (celular ou servidor).
 * Rejeita com `GameInputError`:
 * - instantes que não são números finitos;
 * - cuidado anterior ao último já aplicado (`updatedAt`): ordene antes de aplicar;
 * - cuidado no futuro além da tolerância de relógio.
 */
export function applyCare(state: PetState, action: CareAction, now: Timestamp): PetState {
  assertTimestamp(action.at, 'Instante do cuidado');
  assertTimestamp(now, 'Agora');
  if (action.by.trim() === '') {
    throw new GameInputError('Cuidado sem autor');
  }
  if (action.at < state.updatedAt) {
    throw new GameInputError(
      `Cuidado fora de ordem: ${new Date(action.at).toISOString()} é anterior a ${new Date(state.updatedAt).toISOString()}`,
    );
  }
  assertNotInFuture(action.at, now);

  const advanced = advanceTo(state, action.at);
  const cared = applyEffect(advanced, action.kind, action.at);
  return { ...cared, streak: recordCare(cared.streak, action.by, toGameDay(action.at)) };
}

/**
 * Como o filhote está em `now`. Não altera o estado salvo. Se `now` for anterior ao último
 * cuidado (relógio atrasado), mostra o estado desse último cuidado, sem voltar no tempo.
 */
export function viewPet(state: PetState, now: Timestamp): PetView {
  assertTimestamp(now, 'Agora');
  const at = Math.max(now, state.updatedAt);
  const current = advanceTo(state, at);
  const asleep = current.sleepingUntil !== null;
  const today = toGameDay(at);
  const bothCaredToday = bothCaredOn(current.streak, today);

  return {
    needs: current.needs,
    mood: deriveMood(current.needs, { asleep, coupleBonus: bothCaredToday }),
    asleep,
    bothCaredToday,
    streak: streakOn(current.streak, today),
  };
}
