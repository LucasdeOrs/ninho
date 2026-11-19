import { render, screen } from '@testing-library/react-native';

import { Creature } from '@/components/creature/creature';
import { CREATURE_ROOM_INK, CREATURE_THEME_INK, SPECIES } from '@/constants/creatures';
import { mockColorScheme } from '@/test-utils/color-scheme';
import { strokesIn, svgColor } from '@/test-utils/svg';

jest.mock('react-native/Libraries/Utilities/useColorScheme');

const hidden = { includeHiddenElements: true };

describe.each(['light', 'dark'] as const)('<Creature /> backdrop in the %s theme', (scheme) => {
  beforeEach(() => mockColorScheme(scheme));

  test.each(SPECIES)('%s over the screen uses the theme outline and "zzz"', async (species) => {
    await render(<Creature species={species} color="peach" mood="sleepy" animated={false} />);

    expect(strokesIn(screen.getByTestId(`creature-body-${species}`, hidden))).toContainEqual(
      svgColor(CREATURE_THEME_INK[scheme].outline),
    );
    expect(strokesIn(screen.getByTestId('creature-zzz', hidden))).toEqual([
      svgColor(CREATURE_THEME_INK[scheme].sleep),
    ]);
  });

  test.each(SPECIES)('%s inside the room uses the dark room outline and "zzz"', async (species) => {
    await render(
      <Creature species={species} color="peach" mood="sleepy" animated={false} backdrop="room" />,
    );

    const body = strokesIn(screen.getByTestId(`creature-body-${species}`, hidden));
    expect(body).toContainEqual(svgColor(CREATURE_ROOM_INK.outline));
    if (scheme === 'dark') {
      expect(body).not.toContainEqual(svgColor(CREATURE_THEME_INK.dark.outline));
    }
    expect(strokesIn(screen.getByTestId('creature-zzz', hidden))).toEqual([
      svgColor(CREATURE_ROOM_INK.sleep),
    ]);
  });
});
