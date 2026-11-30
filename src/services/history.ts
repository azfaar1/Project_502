import AsyncStorage from '@react-native-async-storage/async-storage';
import { get, push, ref } from 'firebase/database';
import { GameState } from '../game/types';
import { db } from './firebase';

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
const DEVICE_KEY = 'game502:deviceId:v1';

/** Anonymous id so each install only sees its own games (no sign-in needed). */
async function deviceId(): Promise<string> {
  try {
    let id = await AsyncStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      await AsyncStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return 'unknown';
  }
}

/** Cloud history (Realtime Database at games/<deviceId>), merged with anything only stored locally. */
export async function loadHistory(): Promise<GameRecord[]> {
  const local = await loadLocalHistory();
  try {
    const snap = await get(ref(db, `games/${await deviceId()}`));
    const val = (snap.val() ?? {}) as Record<string, GameRecord>;
    const remote = Object.entries(val).map(([id, r]) => ({ ...r, id }));
    const seen = new Set(remote.map((r) => r.date));
    return [...remote, ...local.filter((l) => !seen.has(l.date))].sort((a, b) => b.date - a.date);
  } catch {
    return local; // offline
  }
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
  try {
    await push(ref(db, `games/${await deviceId()}`), record);
  } catch {
    /* kept locally; cloud save failed (offline or Firestore not enabled) */
  }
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
