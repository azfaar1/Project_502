import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { sortHand } from '../game/cards';
import { Card } from '../game/types';
import { CARD_RATIO, CardFace } from './CardView';

interface Props {
  hand: Card[];
  width: number; // available width
  isPlayable: (c: Card) => boolean;
  myTurn: boolean;
  onPlay: (c: Card) => void;
}

function HandCard({
  card,
  left,
  cardW,
  playable,
  lifted,
  dimmed,
  onPress,
  z,
}: {
  card: Card;
  left: number;
  cardW: number;
  playable: boolean;
  lifted: boolean;
  dimmed: boolean;
  onPress: () => void;
  z: number;
}) {
  // plain shared-value animations (no layout/entering/exiting props)
  const appear = useSharedValue(0);
  const x = useSharedValue(left);
  const lift = useSharedValue(0);
  useEffect(() => {
    appear.value = withTiming(1, { duration: 220 });
  }, [appear]);
  useEffect(() => {
    x.value = withTiming(left, { duration: 200 });
  }, [left, x]);
  useEffect(() => {
    lift.value = withTiming(lifted ? -14 : 0, { duration: 160 });
  }, [lifted, lift]);
  const animated = useAnimatedStyle(() => ({
    left: x.value,
    opacity: appear.value,
    transform: [{ translateY: (1 - appear.value) * 24 + lift.value }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', top: 18, zIndex: z }, animated]}>
      <Pressable onPress={onPress} accessibilityLabel={`${card.rank} of ${card.suit}`}>
        <CardFace card={card} width={cardW} dimmed={dimmed} highlight={lifted} />
      </Pressable>
    </Animated.View>
  );
}

export function Hand({ hand, width, isPlayable, myTurn, onPlay }: Props) {
  const sorted = useMemo(() => sortHand(hand), [hand]);
  const n = sorted.length;
  const cardW = Math.min(78, Math.max(58, width / 5));
  const cardH = cardW * CARD_RATIO;
  const maxStep = cardW + 8;
  const fitStep = n > 1 ? (width - 32 - cardW) / (n - 1) : maxStep;
  const step = Math.max(24, Math.min(maxStep, fitStep));
  const contentW = Math.max(width, 32 + cardW + (n - 1) * step);
  const startX = n * step + cardW - step < width ? (width - ((n - 1) * step + cardW)) / 2 : 16;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ height: cardH + 34, flexGrow: 0 }}
      contentContainerStyle={{ width: contentW, height: cardH + 34 }}
    >
      <View style={{ width: contentW, height: cardH + 34 }}>
        {sorted.map((c, i) => {
          const playable = myTurn && isPlayable(c);
          return (
            <HandCard
              key={c.id}
              card={c}
              left={startX + i * step}
              cardW={cardW}
              playable={playable}
              lifted={playable}
              dimmed={myTurn && !playable}
              z={i}
              onPress={() => playable && onPlay(c)}
            />
          );
        })}
      </View>
    </ScrollView>
  );
}
