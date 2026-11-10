import {
  CARE_GAIN,
  CARE_NEED,
  CARE_RESCUE_FLOOR,
  CRITICAL_NEED_BELOW,
  INITIAL_NEEDS,
  PLAY_ENERGY_COST,
  PLAY_ENERGY_FLOOR,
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

/**
 * Quanto o cuidado `kind` renderia em `at` pelo limite contra repetição: 1 = 100%, 0 = nada
 * (ver `REPEAT_MULTIPLIERS`). Dormir não tem esse limite e rende sempre 1. Serve para a tela
 * avisar, antes ou depois de aplicar, que um cuidado repetido rendeu menos ou não rendeu nada.
 */
export function careYield(state: PetState, kind: CareKind, at: Timestamp): number {
  assertTimestamp(at, 'Instante do cuidado');
  if (kind === 'sleep') {
    return 1;
  }
  return nextRepeat(state.repeats[kind], at).multiplier;
}

function applyEffect(state: PetState, kind: CareKind, at: Timestamp): PetState {
  const asleep = state.sleepingUntil !== null;

  if (kind === 'sleep') {
    // Pôr para dormir: sono de até `SLEEP_MAX_HOURS`. Se já está dormindo, só estende (um
    // cochilo vira o sono inteiro); nunca encurta. Conta como cuidado do dia de todo jeito.
    const end = sleepEnd(state.needs.energy, at);
    const sleepingUntil =
      asleep && (end === null || state.sleepingUntil! >= end) ? state.sleepingUntil : end;
    return { ...state, sleepingUntil };
  }

  const { multiplier, chain } = nextRepeat(state.repeats[kind], at);
  const repeats = { ...state.repeats, [kind]: chain };
  if (multiplier === 0) {
    // Repetição que não rende nada: não muda o filhote (nem o acorda), só conta a série.
    return { ...state, repeats };
  }

  // Alimentar, dar banho ou brincar acorda o filhote.
  const need = CARE_NEED[kind];
  const current = state.needs[need];
  let value = current + CARE_GAIN[kind] * multiplier;
  if (current < CRITICAL_NEED_BELOW) {
    value = Math.max(value, CARE_RESCUE_FLOOR);
  }
  const needs = { ...state.needs, [need]: clampNeed(value) };

  if (kind === 'play' && needs.energy > PLAY_ENERGY_FLOOR) {
    needs.energy = Math.max(PLAY_ENERGY_FLOOR, needs.energy - PLAY_ENERGY_COST * multiplier);
  }
  return { ...state, needs, sleepingUntil: null, repeats };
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
