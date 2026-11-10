import { act, renderHook } from '@testing-library/react-native';

import { OnboardingDraftProvider, useOnboardingDraft } from '@/nest/onboarding-draft';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('<OnboardingDraftProvider />', () => {
  test('starts without the names of the couple', async () => {
    const { result } = await renderHook(() => useOnboardingDraft(), {
      wrapper: OnboardingDraftProvider,
    });

    expect(result.current.couple).toBeNull();
  });

  test('keeps the names of the couple between screens', async () => {
    const { result } = await renderHook(() => useOnboardingDraft(), {
      wrapper: OnboardingDraftProvider,
    });

    await act(async () => result.current.setCouple({ me: 'Ana', partner: 'Lucas' }));

    expect(result.current.couple).toEqual({ me: 'Ana', partner: 'Lucas' });
  });
});

describe('useOnboardingDraft', () => {
  test('fails with a clear message outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useOnboardingDraft())).rejects.toThrow(
      'useOnboardingDraft precisa estar dentro de OnboardingDraftProvider',
    );
  });
});
