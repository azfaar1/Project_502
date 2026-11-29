import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Player } from '../game/types';
import { ELIMINATION_SCORE } from '../game/types';
import { colors, radius, shadow } from '../theme/theme';
import { CardBack } from './CardView';

interface Props {
  player: Player;
  active: boolean;
}

export function Opponent({ player, active }: Props) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (active) {
      pulse.value = withRepeat(withSequence(withTiming(1, { duration: 650 }), withTiming(0, { duration: 650 })), -1);
    } else {
      pulse.value = withTiming(0, { duration: 150 });
    }
  }, [active, pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.25 + pulse.value * 0.6,
    transform: [{ scale: 1 + pulse.value * 0.08 }],
  }));

  const shown = Math.min(player.hand.length, 6);
  const progress = Math.min(1, player.score / ELIMINATION_SCORE);
  return (
    <View style={[styles.wrap, player.eliminated && { opacity: 0.4 }]}>
      <View style={styles.avatarWrap}>
        {active && <Animated.View style={[styles.ring, ring]} />}
        <View style={[styles.avatar, shadow(1), active && { borderColor: colors.coral }]}>
          <Text style={styles.initial}>{player.name[0]}</Text>
        </View>
        <View style={[styles.count, shadow(1)]}>
          <Text style={styles.countText}>{player.eliminated ? '✕' : player.hand.length}</Text>
        </View>
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      <View style={styles.bar}>
        <View
          style={[
            styles.barFill,
            { width: `${progress * 100}%`, backgroundColor: progress > 0.75 ? colors.red : colors.coral },
          ]}
        />
      </View>
      <Text style={styles.score}>{player.score} / {ELIMINATION_SCORE}</Text>
      <View style={styles.fan}>
        {!player.eliminated &&
          Array.from({ length: shown }).map((_, i) => (
            <CardBack
              key={i}
              width={20}
              style={{ marginLeft: i === 0 ? 0 : -12, transform: [{ rotate: `${(i - (shown - 1) / 2) * 5}deg` }] }}
            />
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: 104 },
  avatarWrap: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.coralSoft,
    borderWidth: 2,
    borderColor: colors.coral,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  initial: { fontSize: 20, fontWeight: '800', color: colors.ink },
  count: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  name: { marginTop: 6, fontSize: 13, fontWeight: '700', color: colors.ink },
  bar: { marginTop: 4, width: 56, height: 4, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: radius.pill },
  score: { marginTop: 3, fontSize: 10, color: colors.muted, fontWeight: '600' },
  fan: { marginTop: 6, flexDirection: 'row', height: 30 },
});
