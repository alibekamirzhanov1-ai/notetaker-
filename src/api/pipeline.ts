// Пайплайн постобработки записи: транскрипция → структуризация → карточки.

import type { Note, Flashcard, Settings } from '../types';
import { transcribeAudio } from './whisper';
import { structureTranscript } from './claude';
import { saveNote, addCards, makeId } from '../storage';
import { newCard } from '../fsrs';

export async function processNote(note: Note, settings: Settings): Promise<Note> {
  if (!settings.anthropicKey) {
    throw new Error('Укажите API-ключ Anthropic в настройках.');
  }
  if (!note.transcript && !note.audioUri) {
    throw new Error('У заметки нет ни текста, ни аудиофайла.');
  }
  if (!note.transcript && !settings.openaiKey) {
    throw new Error('Укажите API-ключ OpenAI в настройках — он нужен для транскрипции аудио.');
  }

  let current: Note = { ...note, status: 'processing', error: undefined };
  await saveNote(current);

  try {
    const transcript = note.transcript ?? (await transcribeAudio(settings.openaiKey, note.audioUri!));
    // Сохраняем транскрипт сразу — если структуризация упадёт, повтор не будет платить за Whisper заново.
    current = { ...current, transcript };
    await saveNote(current);

    const structured = await structureTranscript(settings.anthropicKey, transcript);

    const cards: Flashcard[] = structured.cards.map((c) => ({
      id: makeId(),
      noteId: note.id,
      question: c.question,
      answer: c.answer,
      fsrs: newCard(),
    }));
    await addCards(cards);

    current = {
      ...current,
      title: structured.title,
      markdown: structured.markdown,
      cardCount: cards.length,
      status: 'ready',
    };
    await saveNote(current);
    return current;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    current = { ...current, status: 'error', error: message };
    await saveNote(current);
    return current;
  }
}
