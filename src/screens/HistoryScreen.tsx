import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameRecord, loadHistory } from '../services/history';
import { colors, radius, shadow } from '../theme/theme';

export function HistoryScreen({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<GameRecord[] | null>(null);
  useEffect(() => {
    loadHistory().then(setItems);
  }, []);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={[styles.back, shadow(1)]} accessibilityLabel="Back">
          <Text style={{ fontSize: 18, color: colors.ink }}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Game history</Text>
        <View style={{ width: 42 }} />
      </View>

      {items && items.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No games yet</Text>
          <Text style={styles.emptySub}>Finish a game and your result will show up here.</Text>
        </View>
      )}

      <FlatList
        data={items ?? []}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50)} style={[styles.card, shadow(1)]}>
            <View style={styles.cardTop}>
              <View style={[styles.badge, item.won ? styles.won : styles.lost]}>
                <Text style={[styles.badgeText, { color: item.won ? colors.green : colors.red }]}>
                  {item.won ? 'WON' : 'LOST'}
                </Text>
              </View>
              <Text style={styles.date}>
                {new Date(item.date).toLocaleDateString()} · {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              <Text style={styles.rounds}>{item.rounds} rounds</Text>
            </View>
            {[...item.players]
              .sort((a, b) => Number(a.eliminated) - Number(b.eliminated) || a.score - b.score)
              .map((p) => (
                <View key={p.name} style={styles.row}>
                  <Text style={[styles.name, p.eliminated && styles.out]}>
                    {p.name}
                    {!p.eliminated ? '  ★' : ''}
                  </Text>
                  <Text style={[styles.score, p.eliminated && styles.out]}>{p.score}</Text>
                </View>
              ))}
          </Animated.View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: colors.ink },
  empty: { alignItems: 'center', marginTop: 90, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  emptySub: { marginTop: 6, color: colors.muted, textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.panel, padding: 16, gap: 6 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  won: { backgroundColor: '#E3F6EC' },
  lost: { backgroundColor: '#FCE6E5' },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  date: { flex: 1, fontSize: 12, color: colors.muted, fontWeight: '600' },
  rounds: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 14, fontWeight: '700', color: colors.ink },
  score: { fontSize: 14, fontWeight: '800', color: colors.ink },
  out: { color: colors.muted, fontWeight: '600' },
});
