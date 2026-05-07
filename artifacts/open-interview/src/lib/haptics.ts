const isVibrationSupported = typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function'

let isHapticsEnabled = true

export const haptics = {
  light: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate(10)
  },
  medium: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate(20)
  },
  heavy: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate(40)
  },
  success: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate([10, 50, 10])
  },
  again: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate([50])
  },
  hard: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate([30, 20, 30])
  },
  good: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate([40])
  },
  easy: () => {
    if (isHapticsEnabled && isVibrationSupported) navigator.vibrate([20, 10, 20, 10, 60])
  },
  enable: () => {
    isHapticsEnabled = true
  },
  disable: () => {
    isHapticsEnabled = false
  },
  toggle: () => {
    isHapticsEnabled = !isHapticsEnabled
  },
  isEnabled: () => isHapticsEnabled,
  isSupported: () => isVibrationSupported,
}
