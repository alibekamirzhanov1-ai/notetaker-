import React, { useCallback, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, type } from '../theme';
import { Button } from '../components/Button';
import { getSettings, getSessions, saveSession, makeId } from '../storage';
import { nextFocusStep, type FocusTurn } from '../api/claude';
import type { FocusSession } from '../types';

// Антистимулятор: цель → конкретный 5-минутный первый шаг → следующие шаги.
// Без таймеров, стриков и давления.

export function StartScreen() {
  const [goal, setGoal] = useState('');
  const [session, setSession] = useState<FocusSession | null>(null);
  const [history, setHistory] = useState<FocusTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [past, setPast] = useState<FocusSession[]>([]);

  useFocusEffect(
    useCallback(() => {
      getSessions().then((all) => setPast(all.filter((s) => s.status === 'done').slice(0, 10)));
    }, []),
  );

  const askClaude = async (turns: FocusTurn[]): Promise<string | null> => {
    const settings = await getSettings();
    if (!settings.anthropicKey) {
      Alert.alert('Нужен API-ключ', 'Укажите ключ Anthropic во вкладке «Настройки».');
      return null;
    }
    setLoading(true);
    try {
      return await nextFocusStep(settings.anthropicKey, turns);
    } catch (e) {
      Alert.alert('Ошибка', e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const start = async () => {
    const trimmed = goal.trim();
    if (!trimmed) return;
    const turns: FocusTurn[] = [{ role: 'user', content: `Моя задача: ${trimmed}` }];
    const step = await askClaude(turns);
    if (!step) return;
    const newSession: FocusSession = {
      id: makeId(),
      goal: trimmed,
      createdAt: Date.now(),
      steps: [{ text: step, done: false }],
      status: 'active',
    };
    setSession(newSession);
    setHistory([...turns, { role: 'assistant', content: step }]);
    await saveSession(newSession);
  };

  const nextStep = async () => {
    if (!session) return;
    const turns: FocusTurn[] = [
      ...history,
      { role: 'user', content: 'Сделал. Дай следующий маленький шаг.' },
    ];
    const step = await askClaude(turns);
    if (!step) return;
    const updated: FocusSession = {
      ...session,
      steps: [
        ...session.steps.map((s) => ({ ...s, done: true })),
        { text: step, done: false },
      ],
    };
    setSession(updated);
    setHistory([...turns, { role: 'assistant', content: step }]);
    await saveSession(updated);
  };

  const finish = async () => {
    if (!session) return;
    const updated: FocusSession = {
      ...session,
      steps: session.steps.map((s) => ({ ...s, done: true })),
      status: 'done',
    };
    await saveSession(updated);
    setSession(null);
    setHistory([]);
    setGoal('');
    getSessions().then((all) => setPast(all.filter((s) => s.status === 'done').slice(0, 10)));
  };

  const currentStep = session?.steps[session.steps.length - 1];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Старт</Text>

        {!session ? (
          <>
            <Text style={[type.secondary, { marginBottom: spacing.m }]}>
              Опишите задачу, к которой трудно приступить. Вы получите один конкретный шаг
              примерно на 5 минут — этого достаточно, чтобы начать.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Например: написать эссе по истории"
              placeholderTextColor={colors.textMuted}
              value={goal}
              onChangeText={setGoal}
              multiline
            />
            <Button
              title="Дать первый шаг"
              onPress={start}
              loading={loading}
              disabled={!goal.trim()}
              style={{ marginTop: spacing.m }}
            />
          </>
        ) : (
          <>
            <Text style={[type.caption, { marginBottom: spacing.s }]}>{session.goal}</Text>
            <View style={styles.stepCard}>
              <Text style={styles.stepLabel}>шаг {session.steps.length}</Text>
              <Text style={styles.stepText}>{currentStep?.text}</Text>
            </View>
            <Button
              title="Сделал — дальше"
              onPress={nextStep}
              loading={loading}
              style={{ marginTop: spacing.m }}
            />
            <Button
              title="Завершить сессию"
              variant="quiet"
              onPress={finish}
              style={{ marginTop: spacing.s }}
            />
          </>
        )}

        {past.length > 0 && !session && (
          <View style={{ marginTop: spacing.xl }}>
            <Text style={[type.caption, { marginBottom: spacing.s }]}>прошлые сессии</Text>
            {past.map((s) => (
              <View key={s.id} style={styles.pastRow}>
                <Text style={type.secondary} numberOfLines={1}>
                  {s.goal}
                </Text>
                <Text style={type.caption}>
                  {s.steps.length} {s.steps.length === 1 ? 'шаг' : 'шага(ов)'}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.m, paddingBottom: spacing.xl },
  title: { ...type.title, marginTop: spacing.l, marginBottom: spacing.m },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    padding: spacing.m,
    color: colors.text,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  stepCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.l,
    padding: spacing.l,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
  },
  stepLabel: { ...type.caption, color: colors.accent, marginBottom: spacing.s },
  stepText: { ...type.body, fontSize: 18, lineHeight: 27 },
  pastRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
    gap: spacing.m,
  },
});
