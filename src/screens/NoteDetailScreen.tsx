import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import { colors, spacing, type } from '../theme';
import { getNotes, getSettings } from '../storage';
import { processNote } from '../api/pipeline';
import { NoteView } from '../components/NoteView';
import { Button } from '../components/Button';
import type { Note } from '../types';
import type { NotesStackParams } from '../navigation';

type Route = RouteProp<NotesStackParams, 'NoteDetail'>;

export function NoteDetailScreen() {
  const route = useRoute<Route>();
  const [note, setNote] = useState<Note | undefined>();
  const [showTranscript, setShowTranscript] = useState(false);

  const refresh = useCallback(() => {
    getNotes().then((notes) => setNote(notes.find((n) => n.id === route.params.noteId)));
  }, [route.params.noteId]);

  useFocusEffect(refresh);

  if (!note) {
    return <View style={styles.center} />;
  }

  const retry = async () => {
    const settings = await getSettings();
    setNote({ ...note, status: 'processing' });
    await processNote(note, settings);
    refresh();
  };

  if (note.status === 'processing') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={[type.secondary, { marginTop: spacing.m }]}>
          Транскрипция и структуризация…
        </Text>
        <Text style={[type.caption, { marginTop: spacing.s }]}>
          Это может занять пару минут. Можно вернуться позже.
        </Text>
      </View>
    );
  }

  if (note.status === 'recorded' || note.status === 'error') {
    return (
      <View style={styles.center}>
        {note.status === 'error' && (
          <Text style={[type.secondary, styles.error]}>{note.error}</Text>
        )}
        <Text style={[type.secondary, { textAlign: 'center', marginBottom: spacing.l }]}>
          {note.status === 'recorded'
            ? 'Запись сохранена, но ещё не обработана.'
            : 'Обработка не удалась. Можно попробовать ещё раз.'}
        </Text>
        <Button title="Обработать запись" onPress={retry} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {showTranscript ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.m }}>
          <Text style={type.body}>{note.transcript}</Text>
        </ScrollView>
      ) : (
        <NoteView markdown={note.markdown ?? ''} />
      )}
      <View style={styles.footer}>
        <Button
          title={showTranscript ? 'Показать конспект' : 'Показать транскрипт'}
          variant="quiet"
          onPress={() => setShowTranscript(!showTranscript)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.l,
  },
  error: { color: colors.danger, textAlign: 'center', marginBottom: spacing.m },
  footer: { borderTopWidth: 1, borderTopColor: colors.border },
});
