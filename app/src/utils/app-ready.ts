export type AppReadyInput = {
  /** Se o app já hidratou na web (no celular é sempre `true`). */
  hydrated: boolean;
  /** Se a fonte Nunito terminou de carregar. */
  fontsLoaded: boolean;
  /** Erro ao carregar a fonte, se houve. */
  fontError: Error | null;
};

/**
 * Decide quando o app pode aparecer e a splash pode sumir.
 * Se a fonte falhar, o app abre com a fonte do sistema em vez de ficar preso na splash.
 */
export function isAppReady({ hydrated, fontsLoaded, fontError }: AppReadyInput): boolean {
  return hydrated && (fontsLoaded || fontError !== null);
}
