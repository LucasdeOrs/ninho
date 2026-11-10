import { type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';

export type ScreenProps = PropsWithChildren<{
  /** Centraliza o conteúdo na altura da tela quando ele é curto. Padrão: `false`. */
  centered?: boolean;
  /**
   * Se a tela tem o cabeçalho da pilha em cima. O cabeçalho já respeita a área segura do
   * topo, então a tela só cuida das outras bordas. Padrão: `false`.
   */
  withHeader?: boolean;
}>;

const ALL_EDGES: readonly Edge[] = ['top', 'bottom', 'left', 'right'];
const EDGES_BELOW_HEADER: readonly Edge[] = ['bottom', 'left', 'right'];

/**
 * Moldura das telas: área segura, rolagem (a tela cabe em celulares pequenos e com o
 * teclado aberto) e largura máxima do conteúdo em telas grandes.
 */
export function Screen({ centered = false, withHeader = false, children }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={withHeader ? EDGES_BELOW_HEADER : ALL_EDGES}>
      <ScrollView
        contentContainerStyle={[styles.scroll, centered && styles.centered]}
        // Com o teclado aberto, o primeiro toque num botão já vale (não só fecha o teclado).
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  centered: {
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.xl,
  },
});
