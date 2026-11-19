import { createHouse, createPet } from '@/game';
import { NEST_VERSION, type Nest } from '@/nest/nest';

/** Nascimento do filhote dos testes. */
export const TEST_BORN_AT = 1_800_000_000_000;

/** Um ninho válido para os testes. Passe `overrides` para trocar qualquer parte. */
export function makeNest(overrides: Partial<Omit<Nest, 'version'>> = {}): Nest {
  return {
    version: NEST_VERSION,
    couple: { me: 'Ana', partner: 'Lucas' },
    pet: { name: 'Bolinha', species: 'sprout', color: 'mint', bornAt: TEST_BORN_AT },
    game: createPet(TEST_BORN_AT),
    history: [],
    house: createHouse(),
    ...overrides,
  };
}
