import type { CreatureColor, Mood, Species } from '@/constants/creatures';

/**
 * Nomes em português que o usuário vê. Único lugar para trocá-los.
 */

// Nomes escolhidos pelo dono no PR do ticket #3.
export const SPECIES_LABELS: Record<Species, string> = {
  puff: 'Pufe',
  sprout: 'Pingo',
  horn: 'Dengo',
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

/** Espécie e cor de um filhote, como o leitor de tela anuncia: por exemplo "Pingo, cor Céu". */
export function creatureLook(species: Species, color: CreatureColor): string {
  return `${SPECIES_LABELS[species]}, cor ${COLOR_LABELS[color]}`;
}

/** Texto que o leitor de tela anuncia, por exemplo "Pufe, feliz". */
export function creatureDescription(species: Species, mood: Mood): string {
  return `${SPECIES_LABELS[species]}, ${MOOD_LABELS[mood]}`;
}
