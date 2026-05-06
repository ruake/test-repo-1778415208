// lib/haptics.ts — Vibration API (Android + some iOS PWA)
export const haptics = {
  light:   () => navigator.vibrate?.(10),
  medium:  () => navigator.vibrate?.(20),
  heavy:   () => navigator.vibrate?.(40),
  success: () => navigator.vibrate?.([10, 50, 10]),
  // Per recall rating:
  again:   () => navigator.vibrate?.([50]),
  hard:    () => navigator.vibrate?.([30, 20, 30]),
  good:    () => navigator.vibrate?.([40]),
  easy:    () => navigator.vibrate?.([20, 10, 20, 10, 60]),
}
