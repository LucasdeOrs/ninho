import { fireEvent, render, screen } from '@testing-library/react-native';

import CreatureGalleryScreen from '@/app/dev/creatures';
import { COLOR_LABELS, creatureDescription } from '@/constants/creature-labels';
import { CREATURE_COLORS, MOODS, SPECIES } from '@/constants/creatures';

describe('creature gallery (dev)', () => {
  test('shows every mood and every color of every species', async () => {
    await render(<CreatureGalleryScreen />);

    // Para cada espécie: uma linha de humores e uma de cores (todas no humor "normal").
    expect(screen.getAllByRole('image')).toHaveLength(
      SPECIES.length * (MOODS.length + CREATURE_COLORS.length),
    );
    for (const species of SPECIES) {
      for (const mood of MOODS) {
        expect(
          screen.getAllByRole('image', { name: creatureDescription(species, mood) }).length,
        ).toBeGreaterThan(0);
      }
    }
  });

  test('marks the chosen color as selected', async () => {
    await render(<CreatureGalleryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: COLOR_LABELS.mint }));

    expect(screen.getByRole('button', { name: COLOR_LABELS.mint })).toBeSelected();
    expect(screen.getByRole('button', { name: COLOR_LABELS.peach })).not.toBeSelected();
  });
});
