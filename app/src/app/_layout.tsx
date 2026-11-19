import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';

import { HeaderBackButton } from '@/components/header-back-button';
import { useHydrated } from '@/hooks/use-hydrated';
import { useStackScreenOptions } from '@/hooks/use-stack-screen-options';
import { useTheme } from '@/hooks/use-theme';
import { NestProvider, useNest } from '@/nest/nest-provider';
import { isAppReady } from '@/utils/app-ready';

// Segura a splash até a fonte carregar e o ninho salvo ser lido.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <NestProvider>
      <RootNavigator />
    </NestProvider>
  );
}

/** Volta para a casinha: pela pilha, ou trocando a tela quando não há para onde voltar. */
function backToHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

function RootNavigator() {
  const { scheme, colors } = useTheme();
  const screenOptions = useStackScreenOptions();
  const { loading: nestLoading, nest } = useNest();
  const hasNest = nest !== null;
  const hydrated = useHydrated();
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const ready = isAppReady({ hydrated, fontsLoaded, fontError, nestLoaded: !nestLoading });

  useEffect(() => {
    // Fundo da janela nativa (aparece atrás das telas e nas transições) no tema atual.
    SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  useEffect(() => {
    if (ready) {
      SplashScreen.hide();
    }
  }, [ready]);

  const navigationTheme = useMemo<Theme>(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primaryText,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
        notification: colors.primary,
      },
    };
  }, [scheme, colors]);

  if (!ready) {
    return null;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={screenOptions}>
        {/* Quem já criou o filhote vai direto para ele; quem não criou só vê o onboarding. */}
        <Stack.Protected guard={hasNest}>
          <Stack.Screen name="index" options={{ title: 'Ninho', headerShown: false }} />
          <Stack.Screen
            name="decorate"
            options={{
              title: 'Decorar a casinha',
              // Botão voltar próprio: o padrão é anunciado em inglês na web. Aberta direto pelo
              // endereço (página recarregada na web), a tela não tem para onde voltar: vai para
              // a casinha.
              headerLeft: () => <HeaderBackButton onPress={backToHome} />,
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!hasNest}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* Telas de desenvolvimento: fora do ar no app publicado. */}
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/creatures" options={{ title: 'Galeria de criaturas' }} />
          <Stack.Screen name="dev/house" options={{ title: 'Galeria da casinha' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
