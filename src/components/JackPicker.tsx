import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { RANKS, SUITS, SUIT_NAME } from '../game/cards';
import { Demand } from '../game/types';
import { colors, radius, shadow } from '../theme/theme';
import { SuitIcon } from './SuitIcon';

export function JackPicker({ onPick }: { onPick: (d: Demand) => void }) {
  const [tab, setTab] = useState<'suit' | 'rank'>('suit');
  return (
    <Animated.View entering={FadeIn.duration(150)} style={styles.overlay}>
      <Animated.View entering={FadeIn.duration(180)} style={[styles.sheet, shadow(3)]}>
        <Text style={styles.title}>Wild Jack</Text>
        <Text style={styles.sub}>Demand what the next player must play</Text>
        <View style={styles.tabs}>
          {(['suit', 'rank'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]}>
              <Text style={[styles.tabText, tab === t && { color: '#fff' }]}>{t === 'suit' ? 'Suit' : 'Value'}</Text>
            </Pressable>
          ))}
        </View>
        {tab === 'suit' ? (
          <View style={styles.grid}>
            {SUITS.map((s) => (
              <Pressable
                key={s}
                accessibilityLabel={SUIT_NAME[s]}
                onPress={() => onPick({ type: 'suit', suit: s })}
                style={({ pressed }) => [styles.suitBtn, shadow(1), { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
              >
                <SuitIcon suit={s} size={34} />
                <Text style={styles.suitName}>{SUIT_NAME[s]}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.rankGrid}>
            {RANKS.map((r) => (
              <Pressable
                key={r}
                onPress={() => onPick({ type: 'rank', rank: r })}
                style={({ pressed }) => [styles.rankBtn, shadow(1), { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
              >
                <Text style={styles.rankText}>{r}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill as object,
    backgroundColor: 'rgba(30,31,36,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 50,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    padding: 22,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13, color: colors.muted, marginTop: 4, marginBottom: 16 },
  tabs: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.pill, padding: 4, marginBottom: 16 },
  tab: { paddingVertical: 8, paddingHorizontal: 26, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.ink },
  tabText: { fontWeight: '700', color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  suitBtn: {
    width: 138,
    height: 96,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  suitName: { fontSize: 12, fontWeight: '700', color: colors.muted },
  rankGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  rankBtn: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { fontSize: 20, fontWeight: '800', color: colors.ink },
});
