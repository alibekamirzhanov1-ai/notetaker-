import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, radius, type } from '../theme';
import { Button } from '../components/Button';
import { saveNote, makeId, getSettings } from '../storage';
import { processNote } from '../api/pipeline';
import type { Note } from '../types';
import type { NotesStackParams } from '../navigation';

type Nav = NativeStackNavigationProp<NotesStackParams, 'NewTextNote'>;

// Ручной ввод текста лекции — минуя запись и транскрипцию,
// сразу в структуризацию через Claude.

export function NewTextNoteScreen() {
  const navigation = useNavigation<Nav>();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const settings = await getSettings();
    if (!settings.anthropicKey) {
      Alert.alert('Нужен API-ключ', 'Укажите ключ Anthropic во вкладке «Настройки».');
      return;
    }

    setSubmitting(true);
    const note: Note = {
      id: makeId(),
      createdAt: Date.now(),
      title: 'Новый конспект',
      status: 'recorded',
      transcript: trimmed,
    };
    await saveNote(note);
    navigation.replace('NoteDetail', { noteId: note.id });
    processNote(note, settings);
    setSubmitting(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={[type.secondary, { marginBottom: spacing.m }]}>
          Вставьте или напечатайте текст лекции, подкаста или своих мыслей — Claude сгруппирует
          его по темам, добавит схемы и карточки для повторения, как и после записи аудио.
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Текст лекции…"
          placeholderTextColor={colors.textMuted}
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          autoFocus
        />
        <Button
          title="Создать конспект"
          onPress={submit}
          loading={submitting}
          disabled={!text.trim()}
          style={{ marginTop: spacing.m }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.m, flexGrow: 1 },
  input: {
    flex: 1,
    minHeight: 260,
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    padding: spacing.m,
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
  },
});
