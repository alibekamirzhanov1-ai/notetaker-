import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Note, Flashcard, FocusSession, Settings } from '../types';

const KEYS = {
  notes: 'fn:notes',
  cards: 'fn:cards',
  sessions: 'fn:sessions',
  settings: 'fn:settings',
};

async function load<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function save(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- Notes ---

export async function getNotes(): Promise<Note[]> {
  const notes = await load<Note[]>(KEYS.notes, []);
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveNote(note: Note): Promise<void> {
  const notes = await load<Note[]>(KEYS.notes, []);
  const i = notes.findIndex((n) => n.id === note.id);
  if (i >= 0) notes[i] = note;
  else notes.push(note);
  await save(KEYS.notes, notes);
}

export async function deleteNote(id: string): Promise<void> {
  const notes = await load<Note[]>(KEYS.notes, []);
  await save(KEYS.notes, notes.filter((n) => n.id !== id));
  const cards = await load<Flashcard[]>(KEYS.cards, []);
  await save(KEYS.cards, cards.filter((c) => c.noteId !== id));
}

// --- Flashcards ---

export async function getCards(): Promise<Flashcard[]> {
  return load<Flashcard[]>(KEYS.cards, []);
}

export async function addCards(cards: Flashcard[]): Promise<void> {
  const existing = await load<Flashcard[]>(KEYS.cards, []);
  await save(KEYS.cards, [...existing, ...cards]);
}

export async function updateCard(card: Flashcard): Promise<void> {
  const cards = await load<Flashcard[]>(KEYS.cards, []);
  const i = cards.findIndex((c) => c.id === card.id);
  if (i >= 0) {
    cards[i] = card;
    await save(KEYS.cards, cards);
  }
}

// --- Focus sessions (антистимулятор) ---

export async function getSessions(): Promise<FocusSession[]> {
  const sessions = await load<FocusSession[]>(KEYS.sessions, []);
  return sessions.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveSession(session: FocusSession): Promise<void> {
  const sessions = await load<FocusSession[]>(KEYS.sessions, []);
  const i = sessions.findIndex((s) => s.id === session.id);
  if (i >= 0) sessions[i] = session;
  else sessions.push(session);
  await save(KEYS.sessions, sessions);
}

// --- Settings ---

export async function getSettings(): Promise<Settings> {
  return load<Settings>(KEYS.settings, { anthropicKey: '', openaiKey: '' });
}

export async function saveSettings(settings: Settings): Promise<void> {
  await save(KEYS.settings, settings);
}
