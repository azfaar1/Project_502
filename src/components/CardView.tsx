import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BACK_IMAGE, FACE_IMAGES } from '../../assets/cards';
import { Card } from '../game/types';
import { specialTag } from '../game/cards';
import { colors, shadow } from '../theme/theme';
import { SuitIcon, suitColor } from './SuitIcon';

export const CARD_RATIO = 1.4;
const radiusFor = (w: number) => w * 0.075;

/** Pip layouts for number cards: [column 0..1, row 0..1]. */
const PIPS: Record<string, [number, number][]> = {
  '2': [[0.5, 0], [0.5, 1]],
  '3': [[0.5, 0], [0.5, 0.5], [0.5, 1]],
  '4': [[0, 0], [1, 0], [0, 1], [1, 1]],
  '5': [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]],
  '6': [[0, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '7': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '8': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0.5, 0.75], [0, 1], [1, 1]],
  '9': [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [0.5, 0.5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  '10': [[0, 0], [1, 0], [0.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [0.5, 5 / 6], [0, 1], [1, 1]],
};

interface FaceProps {
  card: Card;
  width: number;
  dimmed?: boolean;
  highlight?: boolean;
  style?: ViewStyle;
}

export function CardFace({ card, width: rawWidth, dimmed, highlight, style }: FaceProps) {
  const width = Math.round(rawWidth);
  const h = Math.round(width * CARD_RATIO);
  const color = suitColor(card.suit);
  const tag = specialTag(card, true);
  const isFace = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  const r = radiusFor(width);

  return (
    <View
      style={[
        styles.face,
        { width, height: h, borderRadius: r },
        shadow(highlight ? 2 : 1),
        style,
      ]}
    >
      {isFace ? (
        <Image
          source={FACE_IMAGES[`${card.rank}${card.suit}`]}
          style={{ position: 'absolute', left: 0, top: 0, width, height: h }}
          resizeMode="stretch"
        />
      ) : (
        <>
          <Text
            style={[
              styles.rank,
              { color, fontSize: width * (card.rank === '10' ? 0.25 : 0.29), left: width * 0.08, top: h * 0.03 },
            ]}
          >
            {card.rank}
          </Text>
          <View style={{ position: 'absolute', right: width * 0.08, top: h * 0.045 }}>
            <SuitIcon suit={card.suit} size={width * 0.21} />
          </View>
          {card.rank === 'A' ? (
            <View style={[styles.center, { top: h * 0.1 }]} pointerEvents="none">
              <SuitIcon suit={card.suit} size={width * 0.5} />
            </View>
          ) : (
            PIPS[card.rank].map(([cx, cy], i) => {
              const size = width * 0.19;
              const left = width * 0.3 + cx * width * 0.4 - size / 2;
              const top = h * 0.35 + cy * (h * 0.52) - size / 2;
              return (
                <View
                  key={i}
                  style={{ position: 'absolute', left, top, transform: [{ rotate: cy > 0.5 ? '180deg' : '0deg' }] }}
                >
                  <SuitIcon suit={card.suit} size={size} />
                </View>
              );
            })
          )}
        </>
      )}

      {tag && (
        <Text numberOfLines={1} style={[styles.tag, { fontSize: Math.max(6, width * 0.07), top: h * 0.08, paddingRight: width * 0.04 }]}>
          {tag}
        </Text>
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill as object,
          { borderRadius: r, borderWidth: highlight ? 1.5 : StyleSheet.hairlineWidth, borderColor: highlight ? colors.coral : colors.line },
        ]}
      />
      {dimmed && <View style={[StyleSheet.absoluteFill as object, styles.dim, { borderRadius: r }]} />}
    </View>
  );
}

interface BackProps {
  width: number;
  style?: ViewStyle;
}

export function CardBack({ width: rawWidth, style }: BackProps) {
  const width = Math.round(rawWidth);
  const h = Math.round(width * CARD_RATIO);
  return (
    <View style={[styles.back, { width, height: h, borderRadius: radiusFor(width) }, shadow(1), style]}>
      <Image source={BACK_IMAGE} style={{ position: 'absolute', left: 0, top: 0, width, height: h }} resizeMode="stretch" />
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  rank: { position: 'absolute', fontWeight: '700' },
  center: { ...(StyleSheet.absoluteFill as object), alignItems: 'center', justifyContent: 'center' },
  tag: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    color: colors.coral,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dim: { backgroundColor: 'rgba(238,238,241,0.62)' },
  back: { backgroundColor: '#fff', overflow: 'hidden' },
});
