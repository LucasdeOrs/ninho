// Configura o Reanimated para rodar no Jest (implementação web, com relógio falso de 60 fps).
// https://docs.swmansion.com/react-native-reanimated/docs/guides/testing/
require('react-native-reanimated').setUpTests();

// AsyncStorage em memória nos testes (o módulo nativo não existe no Jest).
// https://react-native-async-storage.github.io/2.0/advanced/Jest-integration/
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
