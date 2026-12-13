import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

/** Colour for seat i: the same palette for people and computer players. */
export function seatColor(i: number) {
  return colors.avatars[i % colors.avatars.length];
}

/**
 * A player's avatar: people get a smiling round face, computer players a
 * little robot, so the two are easy to tell apart. The name is always shown
 * beside it, so the face itself stays simple.
 */
export function Avatar({ index, bot, size = 36 }: { name?: string; index: number; bot: boolean; size?: number }) {
  const bg = seatColor(index);
  const ink = colors.ink;
  if (bot) {
    return (
      <Svg width={size} height={size} viewBox="0 0 40 40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Line x1={20} y1={3} x2={20} y2={9} stroke={bg} strokeWidth={2.5} strokeLinecap="round" />
        <Circle cx={20} cy={3.5} r={2.5} fill={bg} />
        <Rect x={5} y={9} width={30} height={27} rx={10} fill={bg} />
        <Rect x={10} y={16} width={20} height={10} rx={5} fill="#fff" />
        <Circle cx={16} cy={21} r={2.4} fill={ink} />
        <Circle cx={24} cy={21} r={2.4} fill={ink} />
        <Rect x={15} y={29} width={10} height={2.6} rx={1.3} fill="#fff" opacity={0.85} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={20} cy={20} r={19} fill={bg} />
      <Circle cx={14.5} cy={18} r={2.4} fill={ink} />
      <Circle cx={25.5} cy={18} r={2.4} fill={ink} />
      <Path d="M14 25 Q20 30 26 25" stroke={ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
