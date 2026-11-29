import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardBack, CardFace } from '../components/CardView';
import { SuitIcon } from '../components/SuitIcon';
import { colors, radius, shadow } from '../theme/theme';

interface Props {
  opponents: number;
  setOpponents: (n: number) => void;
  onPlay: () => void;
  onHistory: () => void;
}

export function HomeScreen({ opponents, setOpponents, onPlay, onHistory }: Props) {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.hero}>
        <Animated.View entering={FadeIn.delay(100).duration(500)} style={styles.cards}>
          <CardFace card={{ id: 'QS', suit: 'S', rank: 'Q' }} width={92} style={{ transform: [{ rotate: '-14deg' }, { translateX: -34 }] }} />
          <CardFace card={{ id: '7H', suit: 'H', rank: '7' }} width={92} highlight style={{ position: 'absolute', transform: [{ rotate: '12deg' }, { translateX: 34 }] }} />
          <CardBack width={92} style={{ position: 'absolute', transform: [{ rotate: '-2deg' }, { translateY: 6 }] }} />
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(250)} style={styles.title}>
          502
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(350)} style={styles.subtitle}>
          Stay below 502 points. Last player standing wins.
        </Animated.Text>
        <View style={styles.suits}>
          {(['S', 'H', 'C', 'D'] as const).map((s) => (
            <SuitIcon key={s} suit={s} size={18} />
          ))}
        </View>
      </View>

      <Animated.View entering={FadeInDown.delay(450)} style={[styles.panel, shadow(2)]}>
        <Text style={styles.label}>OPPONENTS</Text>
        <View style={styles.seg}>
          {[1, 2, 3].map((n) => (
            <Pressable key={n} onPress={() => setOpponents(n)} style={[styles.segItem, opponents === n && styles.segOn]}>
              <Text style={[styles.segText, opponents === n && { color: '#fff' }]}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={onPlay}
          style={({ pressed }) => [styles.play, shadow(2), { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
        >
          <Text style={styles.playText}>Play</Text>
        </Pressable>
        <Pressable onPress={onHistory} style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.6 }]}>
          <Text style={styles.secondaryText}>Game history</Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, justifyContent: 'space-between' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cards: { height: 150, width: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 76, fontWeight: '900', color: colors.ink, letterSpacing: -2 },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 2, fontWeight: '600', textAlign: 'center', paddingHorizontal: 40 },
  suits: { flexDirection: 'row', gap: 12, marginTop: 18 },
  panel: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 32,
    gap: 14,
  },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2 },
  seg: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.pill, padding: 4 },
  segItem: { flex: 1, height: 42, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.ink },
  segText: { fontSize: 16, fontWeight: '800', color: colors.ink },
  play: { height: 56, borderRadius: radius.pill, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' },
  playText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  secondary: { height: 44, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
});
