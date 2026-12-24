export const colors = {
  // Light, friendly ground with white cards.
  bg: '#F6F4FF',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#EEEAFD',
  line: '#E3DEF7',
  lineStrong: '#D6CEFA',
  text: '#1F1B3A',
  textSoft: '#3A3557',
  textMuted: '#5B5675',
  // Purple is the main accent: buttons, highlights, headings.
  accent: '#6D4AFF',
  accentDark: '#4B2FD1',
  accentSoft: '#EEEAFD',
  onAccent: '#FFFFFF',
  // Sunflower yellow fills (with ink text on top) and a darker gold for text and icons.
  marigold: '#FFC531',
  gold: '#B07A00',
  coral: '#FF6B57',
  coralText: '#C2321F',
  // Teal: success, solo play and computer players.
  mint: '#14B8A6',
  mintText: '#0B7A6E',
  teal: '#14B8A6',
  tealSoft: '#E3F8F5',
  blue: '#8FD3FF',
  pink: '#FF8FB1',
  ink: '#1F1B3A',
  avatars: ['#FFC531', '#FF8FB1', '#8FD3FF', '#14B8A6', '#FF6B57', '#B9A6FF'],
} as const;

/**
 * Android does not synthesize weights for custom fonts, so each weight is
 * its own family. Never combine these with `fontWeight`.
 */
export const fonts = {
  display: 'BalooDa2_800ExtraBold',
  displayBold: 'BalooDa2_700Bold',
  body: 'NotoSansBengali_400Regular',
  bodyMedium: 'NotoSansBengali_500Medium',
  bodySemi: 'NotoSansBengali_600SemiBold',
  bodyBold: 'NotoSansBengali_700Bold',
} as const;

export const radius = { sm: 14, md: 18, lg: 24, xl: 32, pill: 999 } as const;
