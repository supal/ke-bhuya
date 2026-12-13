import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { colors } from '@/theme';

/** The "?" glyph from Baloo Da 2 ExtraBold, as a path so it draws the same everywhere. */
const Q_PATH =
  'M136 210Q119 221 104.0 244.0Q89 267 89 298Q89 329 105.5 344.5Q122 360 154 368L232 387Q258 395 270.0 407.0Q282 419 282 441Q282 460 263.5 476.5Q245 493 200 493Q160 493 123.5 483.0Q87 473 65 458Q49 471 36.5 490.0Q24 509 24 534Q24 587 80.5 611.5Q137 636 224 636Q303 636 356.0 611.0Q409 586 436.0 542.0Q463 498 463 441Q463 354 406.5 303.5Q350 253 237 230ZM103 77Q103 118 129.0 144.5Q155 171 199 171Q243 171 269.0 144.5Q295 118 295 77Q295 36 269.0 9.5Q243 -17 199 -17Q155 -17 129.0 9.5Q103 36 103 77Z';

/**
 * The app's mascot: a round yellow friend in a dark eye mask, glancing
 * sideways. `bubble` adds the little "?" speech bubble from the app icon.
 */
export function Mascot({
  size = 56,
  body = colors.marigold,
  look = 4,
  bubble = false,
}: {
  size?: number;
  body?: string;
  /** How far the pupils look to the side (negative: left). */
  look?: number;
  bubble?: boolean;
}) {
  const mask = '#2A1E5C';
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={100} cy={112} r={62} fill={body} />
      <Circle cx={62} cy={136} r={9} fill={colors.pink} opacity={0.7} />
      <Circle cx={138} cy={136} r={9} fill={colors.pink} opacity={0.7} />
      <Path d="M40 100 Q100 76 160 100 Q164 124 138 126 Q118 127 100 115 Q82 127 62 126 Q36 124 40 100Z" fill={mask} />
      <Path d="M40 100 L24 92 L28 108 Z" fill={mask} />
      <Path d="M160 100 L176 92 L172 108 Z" fill={mask} />
      <Ellipse cx={76} cy={106} rx={12} ry={10} fill="#fff" />
      <Ellipse cx={124} cy={106} rx={12} ry={10} fill="#fff" />
      <Circle cx={76 + look} cy={107} r={6} fill={mask} />
      <Circle cx={124 + look} cy={107} r={6} fill={mask} />
      <Path d="M86 146 Q100 158 114 146" stroke={mask} strokeWidth={6} strokeLinecap="round" fill="none" />
      {bubble ? (
        <>
          <Circle cx={160} cy={46} r={24} fill="#fff" />
          <Path d="M146 62 L140 76 L156 66 Z" fill="#fff" />
          <Path transform="translate(148.81,60.22) scale(0.0459,-0.0459)" d={Q_PATH} fill={colors.accent} />
        </>
      ) : null}
    </Svg>
  );
}
