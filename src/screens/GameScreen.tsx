import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardBack, CardFace } from '../components/CardView';
import { Hand } from '../components/Hand';
import { JackPicker } from '../components/JackPicker';
import { Opponent } from '../components/Opponent';
import { SuitIcon } from '../components/SuitIcon';
import { Summary } from '../components/Summary';
import { chooseAction, simulateToEnd } from '../game/bot';
import { SUIT_NAME } from '../game/cards';
import { canPlay, createGame, playableCards, reducer, startNextRound, topCard } from '../game/engine';
import { Action, Card, Demand, ELIMINATION_SCORE, GameState } from '../game/types';
import { recordFromState, saveGameRecord } from '../services/history';
import { colors, radius, shadow } from '../theme/theme';

type Act = Action | { type: 'NEXT' } | { type: 'FINISH' };

function gameReducer(state: GameState, act: Act): GameState {
  if (act.type === 'NEXT') return startNextRound(state);
  if (act.type === 'FINISH') return simulateToEnd(state.phase === 'roundOver' ? startNextRound(state) : state);
  return reducer(state, act);
}

const BOT_NAMES = ['Ava', 'Ben', 'Cleo'];
/** How long the final card of a round stays visible before the results appear. */
const SUMMARY_DELAY = Number(process.env.EXPO_PUBLIC_SUMMARY_DELAY ?? 1800);
/** Pause before a bot plays (milliseconds). */
const BOT_DELAY = Number(process.env.EXPO_PUBLIC_BOT_DELAY ?? 950);

interface Props {
  opponents: number;
  onHome: () => void;
}

/** Card landing on the discard pile (shared-value animation, no Keyframe). */
function Landing({ fromY, fromX, rot, children }: { fromY: number; fromX: number; rot: number; children: React.ReactNode }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 320 });
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [
      { translateY: (1 - p.value) * fromY },
      { translateX: (1 - p.value) * fromX },
      { scale: 1.15 - 0.15 * p.value },
      { rotate: `${rot * p.value}deg` },
    ],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export function GameScreen({ opponents, onHome }: Props) {
  const [gameKey, setGameKey] = useState(0);
  return <GameInner key={gameKey} opponents={opponents} onHome={onHome} onRestart={() => setGameKey((k) => k + 1)} />;
}

/* The inner component owns the reducer so that "restart" can remount it cleanly. */
function GameInner({ opponents, onHome, onRestart }: Props & { onRestart: () => void }) {
  const { width } = useWindowDimensions();
  const names = useMemo(() => ['You', ...BOT_NAMES.slice(0, opponents)], [opponents]);
  const [state, dispatch] = useReducer(gameReducer, names, createGame);
  const [pickJack, setPickJack] = useState<Card | null>(null);
  const [menu, setMenu] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const saved = useRef(false);

  const me = state.players[0];
  const current = state.players[state.current];
  const playing = state.phase === 'playing';
  const myTurn = playing && current.isHuman && !pickJack;
  const hasPlay = playableCards(state, me).length > 0;
  const mustDraw = myTurn && !hasPlay;

  /* bots */
  useEffect(() => {
    if (!playing || current.isHuman || menu) return;
    const t = setTimeout(() => dispatch(chooseAction(state)), 950);
    return () => clearTimeout(t);
  }, [state.moveCount, state.phase, state.current, state.round, menu]); // eslint-disable-line react-hooks/exhaustive-deps

  /* let the last card (e.g. the 7 of hearts) stay visible before the results pop up */
  useEffect(() => {
    if (state.phase === 'playing') {
      setShowSummary(false);
      return;
    }
    const t = setTimeout(() => setShowSummary(true), SUMMARY_DELAY);
    return () => clearTimeout(t);
  }, [state.phase, state.round]);

  /* history */
  useEffect(() => {
    if (state.phase === 'gameOver' && !saved.current) {
      saved.current = true;
      saveGameRecord(recordFromState(state));
    }
  }, [state.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPlay = (c: Card) => {
    if (c.rank === 'J' && !state.skipPending && state.penalty === 0) setPickJack(c);
    else dispatch({ type: 'PLAY', cardId: c.id });
  };
  const onPickDemand = (d: Demand) => {
    if (!pickJack) return;
    dispatch({ type: 'PLAY', cardId: pickJack.id, demand: d });
    setPickJack(null);
  };

  const top = topCard(state);
  const last = state.lastPlay;
  const human = last?.playerId === 0;
  const seed = ((last?.seq ?? 0) * 37) % 17;
  const landing = {
    fromY: human ? 240 : -200,
    fromX: human ? 0 : ((last?.playerId ?? 1) - 2) * 60,
    rot: seed - 8,
  };

  /* draw-pile call to action pulse */
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (mustDraw) pulse.value = withRepeat(withSequence(withTiming(1, { duration: 550 }), withTiming(0, { duration: 550 })), -1);
    else pulse.value = withTiming(0, { duration: 120 });
  }, [mustDraw, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.07 }] }));

  const hint = (() => {
    if (!playing) return '';
    if (!current.isHuman) return `${current.name} is thinking…`;
    if (state.skipPending) return hasPlay ? 'Play an 8 to cancel the skip!' : 'You are skipped — tap the deck';
    if (state.penalty > 0)
      return hasPlay
        ? `Stack another ${state.penaltyType === '2' ? '2' : 'A♠'} or draw ${state.penalty}`
        : `Tap the deck to draw ${state.penalty}`;
    return hasPlay ? 'Your turn — play a highlighted card' : 'Nothing to play — tap the deck to draw';
  })();

  const drawLabel = state.skipPending ? 'SKIPPED' : state.penalty > 0 ? `DRAW ${state.penalty}` : 'DRAW';

  return (
    <SafeAreaView style={styles.root}>
      {/* top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => setMenu(true)} style={[styles.iconBtn, shadow(1)]} accessibilityLabel="Menu">
          <Text style={styles.iconText}>☰</Text>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.round}>Round {state.round}</Text>
          <Text style={styles.roundSub}>{state.drawPile.length} cards in deck</Text>
        </View>
        <View style={[styles.scoreChip, shadow(1)]}>
          <Text style={styles.scoreLabel}>YOU</Text>
          <Text style={styles.scoreVal}>
            {me.score}
            <Text style={styles.scoreMax}> / {ELIMINATION_SCORE}</Text>
          </Text>
        </View>
      </View>

      {/* opponents */}
      <View style={styles.opps}>
        {state.players.slice(1).map((p) => (
          <Opponent key={p.id} player={p} active={playing && state.current === p.id} />
        ))}
      </View>

      {/* table */}
      <View style={styles.table}>
        <View style={styles.piles}>
          <Pressable onPress={() => mustDraw && dispatch({ type: 'DRAW' })} accessibilityLabel="Draw pile">
            <Animated.View style={pulseStyle}>
              <View>
                <CardBack width={74} style={{ position: 'absolute', top: -4, left: 3 }} />
                <CardBack width={74} style={{ position: 'absolute', top: -2, left: 1.5 }} />
                <CardBack width={74} />
                <View style={styles.deckLabelWrap} pointerEvents="none">
                  <View style={[styles.deckLabel, mustDraw && { backgroundColor: colors.ink }]}>
                    <Text numberOfLines={1} style={styles.deckLabelText}>
                      {mustDraw ? drawLabel : state.drawPile.length}
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          </Pressable>

          <View style={{ width: 74, height: 74 * 1.4 }}>
            {state.discardPile.length > 1 && (
              <CardFace
                card={state.discardPile[state.discardPile.length - 2]}
                width={74}
                style={{ position: 'absolute', transform: [{ rotate: '-7deg' }], opacity: 0.9 }}
              />
            )}
            <Landing key={`${top.id}-${state.discardPile.length}`} {...landing}>
              <CardFace card={top} width={74} highlight />
            </Landing>
          </View>
        </View>

        <View style={styles.chips}>
          {state.demand && (
            <Animated.View entering={FadeIn} style={[styles.chip, shadow(1)]}>
              <Text style={styles.chipText}>Demand</Text>
              {state.demand.type === 'suit' ? (
                <>
                  <SuitIcon suit={state.demand.suit} size={16} />
                  <Text style={styles.chipText}>{SUIT_NAME[state.demand.suit]}</Text>
                </>
              ) : (
                <Text style={[styles.chipText, { color: colors.coral }]}>{state.demand.rank}</Text>
              )}
            </Animated.View>
          )}
          {state.penalty > 0 && (
            <Animated.View entering={FadeIn} style={[styles.chip, styles.chipHot, shadow(1)]}>
              <Text style={[styles.chipText, { color: '#fff' }]}>+{state.penalty} cards</Text>
            </Animated.View>
          )}
          {state.skipPending && (
            <Animated.View entering={FadeIn} style={[styles.chip, styles.chipHot, shadow(1)]}>
              <Text style={[styles.chipText, { color: '#fff' }]}>Skip</Text>
            </Animated.View>
          )}
        </View>

        <Animated.Text
          key={state.moveCount + state.message}
          entering={FadeInDown.duration(220)}
          style={styles.message}
          numberOfLines={2}
        >
          {state.message}
        </Animated.Text>
      </View>

      {/* my area */}
      <View style={styles.mine}>
        <Text style={[styles.hint, myTurn && { color: colors.coral }]}>{hint}</Text>
        <Hand hand={me.hand} width={width} myTurn={myTurn} isPlayable={(c) => canPlay(state, c)} onPlay={onPlay} />
      </View>

      {pickJack && <JackPicker onPick={onPickDemand} />}

      {menu && (
        <Animated.View entering={FadeIn.duration(150)} style={styles.menuOverlay}>
          <View style={[styles.menu, shadow(3)]}>
            <Text style={styles.menuTitle}>Paused</Text>
            <MenuBtn label="Resume" primary onPress={() => setMenu(false)} />
            <MenuBtn label="Restart game" onPress={onRestart} />
            <MenuBtn label="Home" onPress={onHome} />
          </View>
        </Animated.View>
      )}

      {showSummary && (state.phase === 'roundOver' || state.phase === 'gameOver') && (
        <Summary
          state={state}
          onNext={() => dispatch({ type: 'NEXT' })}
          onFinish={() => dispatch({ type: 'FINISH' })}
          onRestart={onRestart}
          onHome={onHome}
        />
      )}
    </SafeAreaView>
  );
}

function MenuBtn({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuBtn,
        primary ? { backgroundColor: colors.coral } : { backgroundColor: colors.bg },
        { transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <Text style={[styles.menuBtnText, !primary && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 18, color: colors.ink },
  round: { fontSize: 16, fontWeight: '800', color: colors.ink },
  roundSub: { fontSize: 11, color: colors.muted, marginTop: 1 },
  scoreChip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 14, alignItems: 'center' },
  scoreLabel: { fontSize: 9, fontWeight: '800', color: colors.muted, letterSpacing: 1 },
  scoreVal: { fontSize: 16, fontWeight: '800', color: colors.ink },
  scoreMax: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  opps: { flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: 14, paddingHorizontal: 8 },
  table: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  piles: { flexDirection: 'row', gap: 34, alignItems: 'center' },
  deckLabelWrap: { position: 'absolute', bottom: -13, left: -24, right: -24, alignItems: 'center' },
  deckLabel: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 3,
    flexShrink: 0,
  },
  deckLabelText: { fontSize: 11, fontWeight: '800', color: colors.coral, textAlign: 'center' },
  chips: { flexDirection: 'row', gap: 8, minHeight: 30, marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chipHot: { backgroundColor: colors.coral },
  chipText: { fontSize: 12, fontWeight: '800', color: colors.ink },
  message: { fontSize: 13, color: colors.muted, fontWeight: '600', textAlign: 'center', paddingHorizontal: 24, minHeight: 36 },
  mine: { paddingBottom: 8 },
  hint: { textAlign: 'center', fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: 2 },
  menuOverlay: { ...(StyleSheet.absoluteFill as object), backgroundColor: 'rgba(30,31,36,0.35)', alignItems: 'center', justifyContent: 'center', zIndex: 70 },
  menu: { backgroundColor: colors.surface, borderRadius: radius.panel, padding: 22, width: 280, gap: 10 },
  menuTitle: { fontSize: 20, fontWeight: '800', color: colors.ink, textAlign: 'center', marginBottom: 6 },
  menuBtn: { height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  menuBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
