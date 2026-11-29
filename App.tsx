import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameScreen } from './src/screens/GameScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HomeScreen } from './src/screens/HomeScreen';

type Screen = 'home' | 'game' | 'history';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [opponents, setOpponents] = useState(3);
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen === 'home' && (
        <HomeScreen
          opponents={opponents}
          setOpponents={setOpponents}
          onPlay={() => setScreen('game')}
          onHistory={() => setScreen('history')}
        />
      )}
      {screen === 'game' && <GameScreen opponents={opponents} onHome={() => setScreen('home')} />}
      {screen === 'history' && <HistoryScreen onBack={() => setScreen('home')} />}
    </SafeAreaProvider>
  );
}
