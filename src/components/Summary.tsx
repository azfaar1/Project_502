import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { cardLabel, handPoints, sortHand } from '../game/cards';
import { ranking } from '../game/engine';
import { ELIMINATION_SCORE, GameState } from '../game/types';
import { colors, radius, shadow } from '../theme/theme';

interface Props {
  state: GameState;
  onNext: () => void; // next round
  onFinish: () => void; // human out -> finish game
  onRestart: () => void;
  onHome: () => void;
}

export function Summary({ state, onNext, onFinish, onRestart, onHome }: Props) {
  const over = state.phase === 'gameOver';
  const result = state.roundResult;
  const human = state.players[0];
  const humanOut = human.eliminated && !over;
  const iWon = over && state.winnerId === 0;
  const winner = state.players.find((p) => p.id === (over ? state.winnerId : result?.winnerId));

  let title = over
    ? iWon
      ? 'You win! 🏆'
      : `${winner?.name} wins`
    : result?.winnerId === 0
      ? 'Round won!'
      : `${winner?.name} won the round`;
  const sub = over
    ? iWon
      ? 'Last player standing below 502.'
      : human.eliminated
        ? 'You were eliminated.'
        : ''
    : result?.reason === 'seven'
      ? 'Played the 7♥ — instant win.'
      : 'Emptied their hand — 0 points.';

  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
      <Animated.View entering={FadeInDown.duration(240)} style={[styles.sheet, shadow(3)]}>
        <Text style={[styles.title, over && iWon && { color: colors.coral }]}>{title}</Text>
        {!!sub && <Text style={styles.sub}>{sub}</Text>}

        <ScrollView style={{ alignSelf: 'stretch', maxHeight: 340 }} showsVerticalScrollIndicator={false}>
          {ranking(state).map((p, i) => {
            const delta = result?.deltas[p.id];
            const left = result?.hands[p.id] ?? [];
            const isWinner = p.id === winner?.id;
            return (
              <View key={p.id} style={[styles.row, p.eliminated && { opacity: 0.55 }]}>
                <Text style={styles.pos}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pname}>
                    {p.isHuman ? 'You' : p.name}
                    {isWinner ? '  ★' : ''}
                    {p.eliminated ? '  · out' : ''}
                  </Text>
                  {!over && left.length > 0 && (
                    <Text style={styles.hand} numberOfLines={2}>
                      {sortHand(left).map(cardLabel).join('  ')} ({handPoints(left)} pts)
                    </Text>
                  )}
                  {!over && left.length === 0 && result && p.id in result.hands && (
                    <Text style={styles.hand}>No cards left</Text>
                  )}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.total}>{p.score}</Text>
                  {delta !== undefined && !over && (
                    <Text style={[styles.delta, delta === 0 && { color: colors.green }]}>
                      {delta === 0 ? '+0' : `+${delta}`}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
        <Text style={styles.limit}>Eliminated at {ELIMINATION_SCORE} points</Text>

        <View style={styles.actions}>
          {over ? (
            <>
              <Btn label="Play again" primary onPress={onRestart} />
              <Btn label="Home" onPress={onHome} />
            </>
          ) : humanOut ? (
            <Btn label="See final result" primary onPress={onFinish} />
          ) : (
            <Btn label="Next round" primary onPress={onNext} />
          )}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function Btn({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        primary ? styles.btnPrimary : styles.btnGhost,
        primary && shadow(2),
        { transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <Text style={[styles.btnText, !primary && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill as object,
    backgroundColor: 'rgba(30,31,36,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 60,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    padding: 22,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  sub: { marginTop: 4, marginBottom: 14, fontSize: 13, color: colors.muted, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  pos: { width: 20, fontWeight: '800', color: colors.muted, fontSize: 15 },
  pname: { fontSize: 15, fontWeight: '700', color: colors.ink },
  hand: { fontSize: 11, color: colors.muted, marginTop: 2 },
  total: { fontSize: 20, fontWeight: '800', color: colors.ink },
  delta: { fontSize: 11, fontWeight: '700', color: colors.red },
  limit: { marginTop: 10, fontSize: 11, color: colors.muted },
  actions: { marginTop: 16, flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  btn: { flex: 1, height: 50, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: colors.coral },
  btnGhost: { backgroundColor: colors.bg },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
