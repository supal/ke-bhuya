import { View } from 'react-native';

import type { MafiaRole } from '@/game/mafia/engine';
import { colors } from '@/theme';
import { Icon, type IconName } from './Icon';

/** Colour, softer text colour and icon for each Mafia role. */
export const MAFIA_STYLE: Record<MafiaRole, { color: string; text: string; icon: IconName }> = {
  mafia: { color: colors.coral, text: colors.coralText, icon: 'hat' },
  doctor: { color: '#7C9CFF', text: '#9DB4FF', icon: 'medic' },
  police: { color: colors.mint, text: '#8AF0C2', icon: 'shield' },
  villager: { color: colors.textSoft, text: colors.textSoft, icon: 'house' },
};

/** The darker background used while it's night. */
export const NIGHT_BG = '#0D0B1E';

export function MafiaBadge({ role, size = 36 }: { role: MafiaRole; size?: number }) {
  const s = MAFIA_STYLE[role];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        backgroundColor: s.color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={s.icon} size={Math.round(size * 0.56)} color={colors.ink} />
    </View>
  );
}
