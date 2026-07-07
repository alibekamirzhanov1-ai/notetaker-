import type { Card as FsrsCard } from 'ts-fsrs';

export type NoteStatus = 'recorded' | 'processing' | 'ready' | 'error';

export interface Note {
  id: string;
  createdAt: number;
  title: string;
  status: NoteStatus;
  audioUri?: string;
  durationSec?: number;
  transcript?: string;
  /** Структурированный конспект: markdown с mermaid-блоками и таблицами */
  markdown?: string;
  error?: string;
  cardCount?: number;
}

/** FSRS-карточка. Поле fsrs сериализуется в JSON (даты — ISO-строки). */
export interface Flashcard {
  id: string;
  noteId: string;
  question: string;
  answer: string;
  fsrs: FsrsCard;
}

export interface FocusStep {
  text: string;
  done: boolean;
}

export interface FocusSession {
  id: string;
  goal: string;
  createdAt: number;
  steps: FocusStep[];
  status: 'active' | 'done';
}

export interface Settings {
  anthropicKey: string;
  openaiKey: string;
}
