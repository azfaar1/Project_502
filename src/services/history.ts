import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameState } from '../game/types';

export interface GameRecord {
  id: string;
  date: number;
  won: boolean;
  rounds: number;
  players: { name: string; score: number; eliminated: boolean; isHuman: boolean }[];
}

const KEY = 'game502:history:v1';

export function recordFromState(state: GameState): GameRecord {
  return {
    id: `${Date.now()}`,
    date: Date.now(),
    won: state.winnerId === 0,
    rounds: state.round,
    players: state.players.map((p) => ({
      name: p.name,
      score: p.score,
      eliminated: p.eliminated,
      isHuman: p.isHuman,
    })),
  };
}

/** Local persistence. (Firebase sync is layered on top of this later.) */
export async function loadHistory(): Promise<GameRecord[]> {
  return loadLocalHistory();
}

export async function loadLocalHistory(): Promise<GameRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as GameRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveGameRecord(record: GameRecord): Promise<void> {
  await saveLocalGame(record);
}

export async function saveLocalGame(record: GameRecord): Promise<void> {
  try {
    const list = await loadLocalHistory();
    await AsyncStorage.setItem(KEY, JSON.stringify([record, ...list].slice(0, 100)));
  } catch {
    /* ignore storage errors */
  }
}

export async function clearLocalHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
