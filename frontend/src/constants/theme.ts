/**
 * HomeFixr design tokens: the single source of truth for colors, spacing, radius and fonts.
 * Components read colors through `useTheme()`; never hardcode hex values in screens.
 * `primary` is a placeholder until the brand track settles the HomeFixr palette.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    placeholder: '#8B8D98',
    border: '#D9D9E0',
    primary: '#1F6FEB',
    primaryPressed: '#1A5FCC',
    onPrimary: '#FFFFFF',
    danger: '#D93025',
    dangerBackground: '#FDECEA',
    success: '#1E8E3E',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    placeholder: '#77797F',
    border: '#3A3D42',
    primary: '#4C8DF6',
    primaryPressed: '#3B7AE0',
    onPrimary: '#FFFFFF',
    danger: '#FF6B5E',
    dangerBackground: '#3B1D1A',
    success: '#4CC26F',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

/** Minimum touch target (Android guideline: 48dp). Workers use the app on the move. */
export const MinTouchTarget = 48;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
