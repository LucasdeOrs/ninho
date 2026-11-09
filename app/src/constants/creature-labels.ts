import type { CreatureColor, Mood, Species } from '@/constants/creatures';

/**
 * Nomes em português que o usuário vê. Único lugar para trocar quando o dono decidir
 * os nomes definitivos das espécies.
 */

// Nomes provisórios, aguardando a escolha do dono (ver o PR do ticket #3).
export const SPECIES_LABELS: Record<Species, string> = {
  puff: 'Pufe',
  sprout: 'Broto',
  horn: 'Chifrudo',
};

export const MOOD_LABELS: Record<Mood, string> = {
  happy: 'feliz',
  normal: 'tranquilo',
  sad: 'triste',
  hungry: 'com fome',
  sleepy: 'com sono',
  dirty: 'sujinho',
};

export const COLOR_LABELS: Record<CreatureColor, string> = {
  peach: 'Pêssego',
  cotton: 'Algodão-doce',
  lilac: 'Lilás',
  sky: 'Céu',
  mint: 'Menta',
  butter: 'Manteiga',
};

/** Texto que o leitor de tela anuncia, por exemplo "Pufe, feliz". */
export function creatureDescription(species: Species, mood: Mood): string {
  return `${SPECIES_LABELS[species]}, ${MOOD_LABELS[mood]}`;
}
