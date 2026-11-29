import { Platform, ViewStyle } from 'react-native';

export const colors = {
  bg: '#EEEEF1',
  surface: '#FFFFFF',
  ink: '#1E1F24', // spades & clubs (black, never red)
  red: '#E5322D', // warnings / danger
  suitRed: '#F43182', // hearts & diamonds (matches the face-card artwork)
  coral: '#F2503F', // card backs / accent
  coralSoft: '#FDE7E4',
  muted: '#8A8C96',
  line: '#E3E4E9',
  green: '#2DB36F',
  gold: '#F5B83D',
};

export const radius = { card: 10, panel: 20, pill: 999 };

/** Soft, layered shadows used across the whole UI. */
export function shadow(level: 1 | 2 | 3 = 1): ViewStyle {
  const cfg = {
    1: { o: 0.08, r: 6, y: 2, e: 2 },
    2: { o: 0.12, r: 14, y: 6, e: 5 },
    3: { o: 0.16, r: 26, y: 12, e: 10 },
  }[level];
  if (Platform.OS === 'web') {
    return {
      boxShadow: `0px ${cfg.y}px ${cfg.r * 1.4}px rgba(30,31,36,${cfg.o})`,
    } as ViewStyle;
  }
  return {
    shadowColor: '#1E1F24',
    shadowOpacity: cfg.o,
    shadowRadius: cfg.r,
    shadowOffset: { width: 0, height: cfg.y },
    elevation: cfg.e,
  };
}
