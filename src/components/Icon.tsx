import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'back'
  | 'chevron'
  | 'plus'
  | 'close'
  | 'play'
  | 'check'
  | 'eye'
  | 'eyeOff'
  | 'fingerprint'
  | 'mask'
  | 'person'
  | 'crown'
  | 'hand'
  | 'help'
  | 'arrow'
  | 'quill'
  | 'shield'
  | 'refresh'
  | 'mute'
  | 'users'
  | 'robot'
  | 'pencil'
  | 'lock'
  | 'swap'
  | 'erase'
  | 'bulb'
  | 'train';

type Props = { name: IconName; size?: number; color: string; strokeWidth?: number };

/** Stroke icons drawn from the design canvas. Decorative: hidden from screen readers. */
export function Icon({ name, size = 24, color, strokeWidth = 2 }: Props) {
  const stroke = {
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {name === 'back' && <Path d="M15 6l-6 6 6 6" {...stroke} />}
      {name === 'chevron' && <Path d="M9 6l6 6-6 6" {...stroke} />}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...stroke} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...stroke} />}
      {name === 'play' && (
        <Path d="M8 5.5v13a1 1 0 001.5.9l10.4-6.5a1 1 0 000-1.8L9.5 4.6A1 1 0 008 5.5z" fill={color} />
      )}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7" {...stroke} />}
      {name === 'eye' && (
        <>
          <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" {...stroke} />
          <Circle cx={12} cy={12} r={3} {...stroke} />
        </>
      )}
      {name === 'eyeOff' && (
        <>
          <Path d="M3 3l18 18" {...stroke} />
          <Path
            d="M10.6 6.1A9.8 9.8 0 0112 6c5 0 9 4.5 10 6a17 17 0 01-3.2 3.6M6.3 6.3A17 17 0 002 12c1 1.5 5 6 10 6a9.6 9.6 0 004.2-1"
            {...stroke}
          />
        </>
      )}
      {name === 'fingerprint' && (
        <>
          <Path d="M12 11v3" {...stroke} />
          <Path d="M8.5 8.5a5 5 0 017 0" {...stroke} />
          <Path d="M6 12a6 6 0 0112 0v1.5a7 7 0 01-.8 3.2" {...stroke} />
          <Path d="M9 13.5v1a3 3 0 006 0" {...stroke} />
          <Path d="M6.4 17a9 9 0 01-.4-2.6" {...stroke} />
          <Path d="M4 9a9 9 0 0116 0" {...stroke} />
        </>
      )}
      {name === 'mask' && (
        <>
          <Path
            d="M3 9c0-2 2-3 4.5-3S12 7.5 12 7.5 14 6 16.5 6 21 7 21 9c0 4-2.5 7-5 7-1.8 0-2.6-1.4-4-1.4S9.8 16 8 16c-2.5 0-5-3-5-7z"
            {...stroke}
          />
          <Circle cx={8} cy={10.5} r={1.4} {...stroke} />
          <Circle cx={16} cy={10.5} r={1.4} {...stroke} />
        </>
      )}
      {name === 'person' && (
        <>
          <Circle cx={12} cy={8} r={4} {...stroke} />
          <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" {...stroke} />
        </>
      )}
      {name === 'crown' && <Path d="M3 8l4.5 3L12 5l4.5 6L21 8l-2 10H5L3 8z" {...stroke} />}
      {name === 'hand' && (
        <>
          <Path d="M8 13V5.5a1.5 1.5 0 013 0V12" {...stroke} />
          <Path d="M11 11.5V4a1.5 1.5 0 013 0v7.5" {...stroke} />
          <Path d="M14 11.5V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7h-.5A6.5 6.5 0 014 14.5V11a1.5 1.5 0 013 0v2" {...stroke} />
        </>
      )}
      {name === 'help' && (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" {...stroke} />
          <Path d="M12 17h.01" {...stroke} />
        </>
      )}
      {name === 'arrow' && <Path d="M5 12h14M13 6l6 6-6 6" {...stroke} />}
      {name === 'quill' && (
        <>
          <Path d="M20 3c-7 1-12 6-13 13l-3 5 5-3c7-1 12-6 13-13z" {...stroke} />
          <Path d="M7 16l6-6" {...stroke} />
        </>
      )}
      {name === 'shield' && (
        <>
          <Path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" {...stroke} />
          <Path d="M9 12l2 2 4-4" {...stroke} />
        </>
      )}
      {name === 'refresh' && (
        <>
          <Path d="M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5" {...stroke} />
          <Path d="M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5" {...stroke} />
        </>
      )}
      {name === 'mute' && (
        <>
          <Path d="M3 3l18 18" {...stroke} />
          <Path d="M9 9v3a3 3 0 005.1 2.1M15 9.3V5a3 3 0 00-5.7-1.3" {...stroke} />
          <Path d="M19 11a7 7 0 01-.6 2.8M5 11a7 7 0 0010.6 6" {...stroke} />
          <Path d="M12 18v3" {...stroke} />
        </>
      )}
      {name === 'users' && (
        <>
          <Circle cx={9} cy={8} r={3.5} {...stroke} />
          <Path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" {...stroke} />
          <Path d="M15.5 4.6a3.5 3.5 0 010 6.8M18 14.4c2 .8 3.5 2.8 3.5 5.6" {...stroke} />
        </>
      )}
      {name === 'robot' && (
        <>
          <Path d="M7.5 8h9a3 3 0 013 3v5a3 3 0 01-3 3h-9a3 3 0 01-3-3v-5a3 3 0 013-3z" {...stroke} />
          <Path d="M12 8V5.2M2.5 12.5v3M21.5 12.5v3M10 16.2h4" {...stroke} />
          <Circle cx={12} cy={4.2} r={1.1} {...stroke} />
          <Circle cx={9.3} cy={12.8} r={1.1} fill={color} />
          <Circle cx={14.7} cy={12.8} r={1.1} fill={color} />
        </>
      )}
      {name === 'pencil' && <Path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z" {...stroke} />}
      {name === 'lock' && (
        <>
          <Path d="M7 11V8a5 5 0 0110 0v3" {...stroke} />
          <Path d="M6.5 11h11a2 2 0 012 2v5.5a2 2 0 01-2 2h-11a2 2 0 01-2-2V13a2 2 0 012-2z" {...stroke} />
          <Path d="M8.5 15.8h.01M12 15.8h.01M15.5 15.8h.01" {...stroke} />
        </>
      )}
      {name === 'swap' && <Path d="M4 12h15M15 8l4 4-4 4" {...stroke} />}
      {name === 'bulb' && (
        <>
          <Path d="M9 17.5h6M10 21h4" {...stroke} />
          <Path d="M9 17.5c0-2.5-3-3.8-3-7.5a6 6 0 0112 0c0 3.7-3 5-3 7.5" {...stroke} />
        </>
      )}
      {name === 'train' && (
        <>
          <Path d="M13 5h6.5v11.5H4V11h9V5zM6 11V7.5h3V11M11.5 5H21" {...stroke} />
          <Path d="M21 16.5h1.5M4 16.5l-2 2" {...stroke} />
          <Circle cx={7.5} cy={18.5} r={2} {...stroke} />
          <Circle cx={16} cy={18.5} r={2} {...stroke} />
        </>
      )}
      {name === 'erase' && <Path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" {...stroke} />}
    </Svg>
  );
}
