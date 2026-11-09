import { useColorScheme } from 'react-native';

/**
 * Troca o tema do aparelho nos testes. O `useColorScheme` do React Native lê este módulo,
 * então o arquivo de teste precisa chamar antes:
 * `jest.mock('react-native/Libraries/Utilities/useColorScheme')`.
 */
export function mockColorScheme(scheme: 'light' | 'dark' | null) {
  jest.mocked(useColorScheme).mockReturnValue(scheme);
}
