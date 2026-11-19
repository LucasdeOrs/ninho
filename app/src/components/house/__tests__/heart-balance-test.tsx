import { render, screen } from '@testing-library/react-native';

import { HeartBalance } from '@/components/house/heart-balance';

describe('<HeartBalance />', () => {
  test.each([
    [0, '0 corações'],
    [1, '1 coração'],
    [540, '540 corações'],
  ])('shows a balance of %p hearts in words', async (hearts, text) => {
    await render(<HeartBalance hearts={hearts} />);

    expect(screen.getByText(text)).toBeTruthy();
  });

  test('hides the decorative heart from the screen reader', async () => {
    await render(<HeartBalance hearts={3} />);

    expect(screen.queryByTestId('heart-icon')).toBeNull();
    expect(screen.getByTestId('heart-icon', { includeHiddenElements: true })).toBeTruthy();
  });
});
