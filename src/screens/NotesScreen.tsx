import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { colors, spacing, radius, type } from '../theme';
import { getNotes, getCards, saveNote, deleteNote, makeId, getSettings } from '../storage';
import { isDue } from '../fsrs';
import { processNote } from '../api/pipeline';
import type { Note } from '../types';
import type { NotesStackParams } from '../navigation';

type Nav = NativeStackNavigationProp<NotesStackParams, 'NotesList'>;

const STATUS_LABEL: Record<Note['status'], string> = {
  recorded: 'записано, ждёт обработки',
  processing: 'обрабатывается…',
  ready: 'готово',
  error: 'ошибка обработки',
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function NotesScreen() {
  const navigation = useNavigation<Nav>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [dueCount, setDueCount] = useState(0);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 500);

  const refresh = useCallback(() => {
    getNotes().then(setNotes);
    getCards().then((cards) => setDueCount(cards.filter((c) => isDue(c.fsrs)).length));
  }, []);

  useFocusEffect(refresh);

  const startRecording = async () => {
    const { granted } = await requestRecordingPermissionsAsync();
    if (!granted) {
      Alert.alert('Нет доступа к микрофону', 'Разрешите доступ к микрофону в настройках системы.');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stopRecording = async () => {
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false });
    const uri = recorder.uri;
    if (!uri) {
      Alert.alert('Ошибка', 'Не удалось сохранить запись.');
      return;
    }
    const note: Note = {
      id: makeId(),
      createdAt: Date.now(),
      title: `Запись ${formatDate(Date.now())}`,
      status: 'recorded',
      audioUri: uri,
      durationSec: Math.floor((recorderState.durationMillis ?? 0) / 1000),
    };
    await saveNote(note);
    refresh();

    // Постобработка запускается сразу, если ключи настроены.
    const settings = await getSettings();
    if (settings.openaiKey && settings.anthropicKey) {
      processNote(note, settings).then(refresh);
    }
  };

  const onRecordPress = () => {
    if (recorderState.isRecording) stopRecording();
    else startRecording();
  };

  const onLongPressNote = (note: Note) => {
    Alert.alert('Удалить конспект?', note.title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(note.id);
          refresh();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Конспекты</Text>
        <Pressable onPress={() => navigation.navigate('NewTextNote')} hitSlop={8}>
          <Text style={styles.textEntryLink}>+ текстом</Text>
        </Pressable>
      </View>

      {dueCount > 0 && (
        <Pressable
          style={styles.reviewBanner}
          onPress={() => navigation.navigate('Review')}
        >
          <Text style={styles.reviewText}>Карточек к повторению: {dueCount}</Text>
          <Text style={styles.reviewArrow}>›</Text>
        </Pressable>
      )}

      <FlatList
        data={notes}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingBottom: 140 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Пока пусто. Запишите лекцию, подкаст или свои мысли — после записи появится
            структурированный конспект.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.noteCard}
            onPress={() => navigation.navigate('NoteDetail', { noteId: item.id })}
            onLongPress={() => onLongPressNote(item)}
          >
            <Text style={styles.noteTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.noteMeta}>
              {formatDate(item.createdAt)} · {STATUS_LABEL[item.status]}
            </Text>
          </Pressable>
        )}
      />

      <View style={styles.recordArea}>
        {recorderState.isRecording && (
          <Text style={styles.recordTimer}>{formatDuration(recorderState.durationMillis ?? 0)}</Text>
        )}
        <Pressable
          onPress={onRecordPress}
          style={({ pressed }) => [
            styles.recordButton,
            recorderState.isRecording && styles.recordButtonActive,
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={recorderState.isRecording ? styles.stopIcon : styles.recIcon} />
        </Pressable>
        <Text style={styles.recordHint}>
          {recorderState.isRecording ? 'идёт запись — нажмите, чтобы закончить' : 'записать'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.m },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.l,
    marginBottom: spacing.m,
  },
  title: { ...type.title },
  textEntryLink: { ...type.secondary, color: colors.accent },
  reviewBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    padding: spacing.m,
    marginBottom: spacing.m,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
  },
  reviewText: { ...type.body },
  reviewArrow: { fontSize: 22, color: colors.textSecondary },
  empty: { ...type.secondary, marginTop: spacing.xl, textAlign: 'center', paddingHorizontal: spacing.l },
  noteCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    padding: spacing.m,
    marginBottom: spacing.s,
  },
  noteTitle: { ...type.body, fontWeight: '600' },
  noteMeta: { ...type.caption, marginTop: spacing.xs },
  recordArea: {
    position: 'absolute',
    bottom: spacing.l,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  recordTimer: { ...type.secondary, marginBottom: spacing.s, fontVariant: ['tabular-nums'] },
  recordButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButtonActive: { backgroundColor: colors.surfaceAlt },
  recIcon: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.onAccent },
  stopIcon: { width: 20, height: 20, borderRadius: 4, backgroundColor: colors.recording },
  recordHint: { ...type.caption, marginTop: spacing.s },
});
