import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { colors, spacing, radius, type } from '../theme';
import { getCards, updateCard } from '../storage';
import { isDue, rateCard, Rating, type Grade } from '../fsrs';
import type { Flashcard } from '../types';

const GRADES: { label: string; grade: Grade }[] = [
  { label: 'Снова', grade: Rating.Again },
  { label: 'Трудно', grade: Rating.Hard },
  { label: 'Хорошо', grade: Rating.Good },
  { label: 'Легко', grade: Rating.Easy },
];

export function ReviewScreen() {
  const [queue, setQueue] = useState<Flashcard[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    getCards().then((cards) => {
      const due = cards.filter((c) => isDue(c.fsrs));
      setQueue(due);
      if (due.length === 0) setDone(true);
    });
  }, []);

  const current = queue[0];

  const rate = async (grade: Grade) => {
    if (!current) return;
    const updated: Flashcard = { ...current, fsrs: rateCard(current.fsrs, grade) };
    await updateCard(updated);
    const rest = queue.slice(1);
    // Если «Снова» и карточка всё ещё к повторению — вернём её в конец очереди.
    const next = isDue(updated.fsrs) ? [...rest, updated] : rest;
    setQueue(next);
    setRevealed(false);
    if (next.length === 0) setDone(true);
  };

  if (done || !current) {
    return (
      <View style={styles.center}>
        <Text style={type.heading}>На сегодня всё</Text>
        <Text style={[type.secondary, { marginTop: spacing.s, textAlign: 'center' }]}>
          Карточки появятся снова, когда придёт время их повторить.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.counter}>осталось: {queue.length}</Text>

      <View style={styles.card}>
        <Text style={styles.question}>{current.question}</Text>
        {revealed && (
          <>
            <View style={styles.divider} />
            <Text style={styles.answer}>{current.answer}</Text>
          </>
        )}
      </View>

      {!revealed ? (
        <Pressable style={styles.revealButton} onPress={() => setRevealed(true)}>
          <Text style={styles.revealText}>Показать ответ</Text>
        </Pressable>
      ) : (
        <View style={styles.gradeRow}>
          {GRADES.map(({ label, grade }) => (
            <Pressable key={label} style={styles.gradeButton} onPress={() => rate(grade)}>
              <Text style={styles.gradeText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.m },
  center: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.l,
  },
  counter: { ...type.caption, textAlign: 'center', marginVertical: spacing.m },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.l,
    padding: spacing.l,
    minHeight: 200,
  },
  question: { ...type.heading },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.m },
  answer: { ...type.body, color: colors.textSecondary },
  revealButton: {
    marginTop: spacing.l,
    backgroundColor: colors.accent,
    borderRadius: radius.m,
    paddingVertical: 14,
    alignItems: 'center',
  },
  revealText: { fontSize: 16, fontWeight: '600', color: colors.onAccent },
  gradeRow: { flexDirection: 'row', gap: spacing.s, marginTop: spacing.l },
  gradeButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  gradeText: { ...type.secondary, color: colors.text },
});
