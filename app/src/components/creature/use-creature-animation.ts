import { useEffect, useRef } from 'react';
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** Um ciclo de respiração (inspira e expira) dura o dobro disto. */
export const BREATH_DURATION_MS = 1800;
/** Tempo de olhos abertos entre uma piscada e outra. */
export const BLINK_INTERVAL_MS = 3400;
const BLINK_CLOSE_MS = 80;
const BLINK_OPEN_MS = 120;

/** Respiração sutil: o corpo estica 3% para cima e afina 1,5%. */
export function useBreathing(enabled: boolean) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!enabled) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(
      withRepeat(
        withTiming(1, { duration: BREATH_DURATION_MS, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(progress);
  }, [enabled, progress]);

  return useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 + 0.03 * progress.get() }, { scaleX: 1 - 0.015 * progress.get() }],
  }));
}

/** Altura do pulinho de alegria ao receber um cuidado, em pontos. */
export const HOP_HEIGHT = 14;
export const HOP_UP_MS = 160;
export const HOP_DOWN_MS = 260;

/**
 * Pulinho ao receber um cuidado: deslocamento vertical (0 = no chão, negativo = no ar). Pula
 * uma vez a cada mudança de `trigger` (o primeiro valor não pula). Fica em 0 quando desligado.
 */
export function useHop(enabled: boolean, trigger: number) {
  const offset = useSharedValue(0);
  const lastTrigger = useRef(trigger);

  useEffect(() => {
    const changed = trigger !== lastTrigger.current;
    lastTrigger.current = trigger;
    if (!enabled) {
      cancelAnimation(offset);
      offset.set(0);
      return;
    }
    if (!changed) {
      return;
    }
    offset.set(
      withSequence(
        withTiming(-HOP_HEIGHT, { duration: HOP_UP_MS, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: HOP_DOWN_MS, easing: Easing.bounce }),
      ),
    );
  }, [enabled, trigger, offset]);

  useEffect(() => () => cancelAnimation(offset), [offset]);

  return offset;
}

/** Piscada: 0 é olho aberto, 1 é fechado. Fica em 0 quando desligada. */
export function useBlink(enabled: boolean) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!enabled) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(
      withRepeat(
        withSequence(
          withDelay(BLINK_INTERVAL_MS, withTiming(1, { duration: BLINK_CLOSE_MS })),
          withTiming(0, { duration: BLINK_OPEN_MS }),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(progress);
  }, [enabled, progress]);

  return progress;
}
