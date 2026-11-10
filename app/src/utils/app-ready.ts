export type AppReadyInput = {
  /** Se o app já hidratou na web (no celular é sempre `true`). */
  hydrated: boolean;
  /** Se a fonte Nunito terminou de carregar. */
  fontsLoaded: boolean;
  /** Erro ao carregar a fonte, se houve. */
  fontError: Error | null;
  /** Se o ninho salvo no aparelho já foi lido (havendo ou não um ninho). */
  nestLoaded: boolean;
};

/**
 * Decide quando o app pode aparecer e a splash pode sumir.
 * Se a fonte falhar, o app abre com a fonte do sistema em vez de ficar preso na splash.
 * Esperar o ninho evita mostrar o onboarding por um instante a quem já tem filhote.
 */
export function isAppReady({
  hydrated,
  fontsLoaded,
  fontError,
  nestLoaded,
}: AppReadyInput): boolean {
  return hydrated && nestLoaded && (fontsLoaded || fontError !== null);
}
