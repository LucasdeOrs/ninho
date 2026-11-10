import { NEST_VERSION, type Nest } from '@/nest/nest';

/** Um ninho válido para os testes. Passe `overrides` para trocar o casal ou o filhote. */
export function makeNest(overrides: Partial<Pick<Nest, 'couple' | 'pet'>> = {}): Nest {
  return {
    version: NEST_VERSION,
    couple: { me: 'Ana', partner: 'Lucas' },
    pet: { name: 'Bolinha', species: 'sprout', color: 'mint', bornAt: 1_800_000_000_000 },
    ...overrides,
  };
}
