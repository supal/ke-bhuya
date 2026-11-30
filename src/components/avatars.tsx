import { View } from 'react-native';

import { colors } from '@/theme';
import { initials } from './game';
import { Icon } from './Icon';
import { T } from './ui';

/** Colour for seat i: the same palette for people and computer players. */
export function seatColor(i: number) {
  return colors.avatars[i % colors.avatars.length];
}

/**
 * A player's avatar: people get a round badge with their initials, computer
 * players a rounded square with a robot, so the two are easy to tell apart.
 */
export function Avatar({ name, index, bot, size = 36 }: { name: string; index: number; bot: boolean; size?: number }) {
  const bg = seatColor(index);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: bot ? Math.round(size * 0.3) : size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {bot ? (
        <Icon name="robot" size={Math.round(size * 0.62)} color={colors.ink} strokeWidth={2} />
      ) : (
        <T font="bodyBold" size={Math.round(size * 0.4)} color={colors.ink}>
          {initials(name)}
        </T>
      )}
    </View>
  );
}
