import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect } from 'react';

import type { Lang } from '@/i18n/strings';

export type Line =
  | 'night'
  | 'mafia_wake'
  | 'mafia_sleep'
  | 'doctor_wake'
  | 'doctor_sleep'
  | 'police_wake'
  | 'police_sleep'
  | 'morning'
  | 'someone_died'
  | 'nobody_died'
  | 'discuss'
  | 'vote'
  | 'village_wins'
  | 'mafia_wins';

// Metro needs every asset as a literal require().
const CLIPS: Record<Lang, Record<Line, number>> = {
  bn: {
    night: require('../../../assets/audio/mafia/bn/night.mp3'),
    mafia_wake: require('../../../assets/audio/mafia/bn/mafia_wake.mp3'),
    mafia_sleep: require('../../../assets/audio/mafia/bn/mafia_sleep.mp3'),
    doctor_wake: require('../../../assets/audio/mafia/bn/doctor_wake.mp3'),
    doctor_sleep: require('../../../assets/audio/mafia/bn/doctor_sleep.mp3'),
    police_wake: require('../../../assets/audio/mafia/bn/police_wake.mp3'),
    police_sleep: require('../../../assets/audio/mafia/bn/police_sleep.mp3'),
    morning: require('../../../assets/audio/mafia/bn/morning.mp3'),
    someone_died: require('../../../assets/audio/mafia/bn/someone_died.mp3'),
    nobody_died: require('../../../assets/audio/mafia/bn/nobody_died.mp3'),
    discuss: require('../../../assets/audio/mafia/bn/discuss.mp3'),
    vote: require('../../../assets/audio/mafia/bn/vote.mp3'),
    village_wins: require('../../../assets/audio/mafia/bn/village_wins.mp3'),
    mafia_wins: require('../../../assets/audio/mafia/bn/mafia_wins.mp3'),
  },
  en: {
    night: require('../../../assets/audio/mafia/en/night.mp3'),
    mafia_wake: require('../../../assets/audio/mafia/en/mafia_wake.mp3'),
    mafia_sleep: require('../../../assets/audio/mafia/en/mafia_sleep.mp3'),
    doctor_wake: require('../../../assets/audio/mafia/en/doctor_wake.mp3'),
    doctor_sleep: require('../../../assets/audio/mafia/en/doctor_sleep.mp3'),
    police_wake: require('../../../assets/audio/mafia/en/police_wake.mp3'),
    police_sleep: require('../../../assets/audio/mafia/en/police_sleep.mp3'),
    morning: require('../../../assets/audio/mafia/en/morning.mp3'),
    someone_died: require('../../../assets/audio/mafia/en/someone_died.mp3'),
    nobody_died: require('../../../assets/audio/mafia/en/nobody_died.mp3'),
    discuss: require('../../../assets/audio/mafia/en/discuss.mp3'),
    vote: require('../../../assets/audio/mafia/en/vote.mp3'),
    village_wins: require('../../../assets/audio/mafia/en/village_wins.mp3'),
    mafia_wins: require('../../../assets/audio/mafia/en/mafia_wins.mp3'),
  },
};

/**
 * Plays the narrator's spoken lines. One player is reused, so a new line
 * cuts off the one before it. `enabled` false makes `say` do nothing.
 */
export function useNarrator(lang: Lang, enabled: boolean) {
  const player = useAudioPlayer(null);

  useEffect(() => {
    if (!enabled) return;
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => {});
  }, [enabled]);

  return useCallback(
    (line: Line) => {
      if (!enabled) return;
      try {
        player.replace(CLIPS[lang][line]);
        player.play();
      } catch {
        // Audio is a nice-to-have: the screen text says the same thing.
      }
    },
    [player, lang, enabled],
  );
}
