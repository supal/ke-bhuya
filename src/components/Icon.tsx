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
  | 'hat'
  | 'moon'
  | 'sun'
  | 'speaker'
  | 'medic'
  | 'house'
  | 'clock'
  | 'speakerOff';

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
      {name === 'hat' && (
        <>
          <Path d="M2.5 16.5c3.5 2.2 15.5 2.2 19 0" {...stroke} />
          <Path d="M5.5 15.8l1.6-7.6c.3-1.4 1.7-2.1 3-1.6L12 7.3l1.9-.7c1.3-.5 2.7.2 3 1.6l1.6 7.6" {...stroke} />
          <Path d="M6.3 12.4h11.4" {...stroke} />
        </>
      )}
      {name === 'moon' && <Path d="M20.5 14.5A8.5 8.5 0 019.5 3.5a8.5 8.5 0 1011 11z" {...stroke} />}
      {name === 'sun' && (
        <>
          <Circle cx={12} cy={12} r={4.2} {...stroke} />
          <Path
            d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"
            {...stroke}
          />
        </>
      )}
      {name === 'speaker' && (
        <>
          <Path d="M11 5L6 9H3v6h3l5 4V5z" {...stroke} />
          <Path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" {...stroke} />
        </>
      )}
      {name === 'medic' && <Path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" {...stroke} />}
      {name === 'house' && (
        <>
          <Path d="M3 11l9-7 9 7" {...stroke} />
          <Path d="M5 9.5V20h14V9.5" {...stroke} />
          <Path d="M10 20v-5h4v5" {...stroke} />
        </>
      )}
      {name === 'speakerOff' && (
        <>
          <Path d="M11 5L6 9H3v6h3l5 4V5z" {...stroke} />
          <Path d="M16 9.5l5 5M21 9.5l-5 5" {...stroke} />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx={12} cy={13} r={8} {...stroke} />
          <Path d="M12 9v4l2.5 2M9.5 2.5h5" {...stroke} />
        </>
      )}
    </Svg>
  );
}
