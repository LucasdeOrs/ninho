/**
 * O ninho: o casal e o filhote criados no onboarding.
 *
 * Funções puras (sem React nem armazenamento): formato dos dados e validação dos nomes.
 * Quem salva e lê é `nest-storage.ts`; as telas usam `useNest` (`nest-provider.tsx`).
 */

import { CREATURE_COLORS, SPECIES, type CreatureColor, type Species } from '@/constants/creatures';
import type { Timestamp } from '@/game';

/** Versão do formato salvo. Sobe quando o formato mudar de um jeito incompatível. */
export const NEST_VERSION = 1;

/** Tamanho máximo de cada nome (o seu, o do par e o do filhote), em caracteres. */
export const NAME_MAX_LENGTH = 20;

export type Couple = {
  /** Nome de quem está usando este aparelho. */
  me: string;
  /** Nome do par. */
  partner: string;
};

export type Pet = {
  name: string;
  species: Species;
  color: CreatureColor;
  /** Quando o filhote foi criado. */
  bornAt: Timestamp;
};

export type Nest = {
  version: typeof NEST_VERSION;
  couple: Couple;
  pet: Pet;
};

/** Os três nomes pedidos no onboarding. */
export type NameField = 'me' | 'partner' | 'pet';

const EMPTY_NAME_MESSAGES: Record<NameField, string> = {
  me: 'Digite o seu nome.',
  partner: 'Digite o nome do seu par.',
  pet: 'Dê um nome para o filhote.',
};

export const NAME_TOO_LONG_MESSAGE = `Use no máximo ${NAME_MAX_LENGTH} caracteres.`;

/** Apara as pontas e junta espaços repetidos no meio: "  Ana   Clara " vira "Ana Clara". */
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/** Tamanho em caracteres como a pessoa vê: um emoji ou uma letra acentuada conta como 1. */
function nameLength(name: string): number {
  return Array.from(name.normalize('NFC')).length;
}

/**
 * Mensagem de erro (em português) para um nome, ou `null` se ele vale.
 * O nome é normalizado antes: só espaços conta como vazio.
 */
export function validateName(field: NameField, value: string): string | null {
  const name = normalizeName(value);
  if (name === '') {
    return EMPTY_NAME_MESSAGES[field];
  }
  if (nameLength(name) > NAME_MAX_LENGTH) {
    return NAME_TOO_LONG_MESSAGE;
  }
  return null;
}

export type CoupleErrors = Partial<Record<keyof Couple, string>>;

export type CoupleValidation = { ok: true; couple: Couple } | { ok: false; errors: CoupleErrors };

/** Valida os nomes do casal. Quando valem, devolve os nomes já normalizados. */
export function validateCouple(input: Couple): CoupleValidation {
  const errors: CoupleErrors = {};
  const meError = validateName('me', input.me);
  const partnerError = validateName('partner', input.partner);
  if (meError !== null) {
    errors.me = meError;
  }
  if (partnerError !== null) {
    errors.partner = partnerError;
  }
  if (meError !== null || partnerError !== null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    couple: { me: normalizeName(input.me), partner: normalizeName(input.partner) },
  };
}

export type PetChoice = {
  name: string;
  species: Species;
  color: CreatureColor;
};

/**
 * Monta o ninho a partir do onboarding, com os nomes normalizados. `now` é o instante do
 * nascimento do filhote. Lança erro se algum nome não vale: valide antes.
 */
export function buildNest(couple: Couple, pet: PetChoice, now: Timestamp): Nest {
  const validation = validateCouple(couple);
  const petError = validateName('pet', pet.name);
  if (!validation.ok || petError !== null) {
    throw new Error('Ninho com nome inválido');
  }
  return {
    version: NEST_VERSION,
    couple: validation.couple,
    pet: {
      name: normalizeName(pet.name),
      species: pet.species,
      color: pet.color,
      bornAt: now,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidName(field: NameField, value: unknown): value is string {
  return typeof value === 'string' && validateName(field, value) === null;
}

/**
 * Lê um ninho salvo (texto JSON). Devolve `null` para qualquer coisa que não seja um ninho
 * válido da versão atual (texto corrompido, formato desconhecido, campo faltando): o app
 * volta para o onboarding em vez de travar.
 */
export function parseNest(raw: string | null): Nest | null {
  if (raw === null) {
    return null;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== NEST_VERSION) {
    return null;
  }
  const { couple, pet } = data;
  if (!isRecord(couple) || !isRecord(pet)) {
    return null;
  }
  const { me, partner } = couple;
  const { name, species, color, bornAt } = pet;
  if (
    !isValidName('me', me) ||
    !isValidName('partner', partner) ||
    !isValidName('pet', name) ||
    !SPECIES.includes(species as Species) ||
    !CREATURE_COLORS.includes(color as CreatureColor) ||
    typeof bornAt !== 'number' ||
    !Number.isFinite(bornAt)
  ) {
    return null;
  }
  return {
    version: NEST_VERSION,
    couple: { me: normalizeName(me), partner: normalizeName(partner) },
    pet: {
      name: normalizeName(name),
      species: species as Species,
      color: color as CreatureColor,
      bornAt,
    },
  };
}
