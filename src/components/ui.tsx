import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, radius } from '@/theme';
import { Icon, type IconName } from './Icon';

type Font = keyof typeof fonts;

/** Text with the app's Bangla-friendly fonts. Use `font`, never `fontWeight`. */
export function T({
  font = 'body',
  size = 16,
  color = colors.text,
  style,
  ...rest
}: TextProps & { font?: Font; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: fonts[font], fontSize: size, color, lineHeight: Math.round(size * 1.4) }, style]}
    />
  );
}

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.screen, style]}>{children}</View>
    </SafeAreaView>
  );
}

type ButtonVariant = 'primary' | 'danger' | 'outline' | 'outlineDanger' | 'ghost';

/**
 * Fill, label colour and the colour of the arrow inside its white circle.
 * Buttons are rounded pills; the main ones carry their icon in a white circle
 * on the right, so the label reads first and the arrow says "go".
 */
const variantStyles: Record<ButtonVariant, { box: ViewStyle; text: string; circle?: string }> = {
  primary: {
    box: {
      backgroundColor: colors.accent,
      shadowColor: colors.accent,
      shadowOpacity: 0.3,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 5,
    },
    text: colors.onAccent,
    circle: colors.accent,
  },
  danger: {
    box: {
      backgroundColor: colors.coral,
      shadowColor: colors.coral,
      shadowOpacity: 0.3,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 5,
    },
    text: colors.ink,
    circle: colors.coralText,
  },
  outline: { box: { borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface }, text: colors.accentDark },
  outlineDanger: { box: { borderWidth: 2, borderColor: colors.coral, backgroundColor: colors.surface }, text: colors.coralText },
  ghost: { box: { backgroundColor: colors.accentSoft }, text: colors.accentDark },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  height = 60,
  labelSize,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  height?: number;
  /** Smaller text for buttons that share a row. */
  labelSize?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const v = variantStyles[variant];
  const circled = Boolean(icon && v.circle);
  const dot = Math.round(height * 0.74);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { height },
        circled && { justifyContent: 'space-between', paddingLeft: 26, paddingRight: Math.round((height - dot) / 2) },
        v.box,
        disabled && { opacity: 0.4, elevation: 0, shadowOpacity: 0 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {label ? (
        <T
          font={variant === 'ghost' ? 'bodyBold' : 'display'}
          size={labelSize ?? (variant === 'ghost' ? 17 : label.length > 20 ? 17 : 20)}
          color={v.text}
          style={circled ? { flexShrink: 1 } : undefined}
          numberOfLines={2}
        >
          {label}
        </T>
      ) : null}
      {icon && circled ? (
        <View style={[styles.circle, { width: dot, height: dot }]}>
          <Icon name={icon} size={Math.round(dot * 0.46)} color={v.circle ?? v.text} strokeWidth={2.6} />
        </View>
      ) : icon ? (
        <Icon name={icon} size={20} color={v.text} strokeWidth={2.4} />
      ) : null}
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.text,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }, style]}
    >
      <Icon name={icon} size={22} color={color} strokeWidth={2.2} />
    </Pressable>
  );
}

/** A selectable pill/tile used for counts and categories. */
export function Choice({
  label,
  selected,
  onPress,
  tone = 'marigold',
  twoLines,
  style,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  tone?: 'marigold' | 'coral';
  /** For grids of longer names: slightly smaller text that may take a second line. */
  twoLines?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const selectedBox: ViewStyle =
    tone === 'marigold'
      ? { backgroundColor: colors.marigold, borderColor: '#E0A400', borderBottomWidth: 3 }
      : { backgroundColor: 'rgba(255,107,107,0.14)', borderColor: colors.coral, borderWidth: 2 };
  // Selected tiles get a yellow fill with a darker bottom edge, like a pressed-in key.
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, selected && selectedBox, pressed && { opacity: 0.8 }, style]}
    >
      <T
        font={selected ? 'bodyBold' : 'bodySemi'}
        size={twoLines ? 15 : 16}
        style={twoLines ? { lineHeight: 19, textAlign: 'center' } : undefined}
        color={selected && tone === 'marigold' ? colors.ink : selected ? colors.text : colors.textSoft}
        numberOfLines={twoLines ? 2 : 1}
        adjustsFontSizeToFit
      >
        {label}
      </T>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <T font="bodySemi" size={15} color={colors.textMuted} accessibilityRole="header">
      {children}
    </T>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  button: {
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: colors.line,
  },
  circle: { borderRadius: radius.pill, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  choice: {
    height: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
