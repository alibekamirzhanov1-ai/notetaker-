import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius, type } from '../theme';
import { Button } from '../components/Button';
import { getSettings, saveSettings } from '../storage';

export function SettingsScreen() {
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getSettings().then((s) => {
        setAnthropicKey(s.anthropicKey);
        setOpenaiKey(s.openaiKey);
      });
    }, []),
  );

  const save = async () => {
    await saveSettings({ anthropicKey: anthropicKey.trim(), openaiKey: openaiKey.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Настройки</Text>
      <Text style={[type.secondary, { marginBottom: spacing.l }]}>
        Ключи хранятся только на этом устройстве и используются напрямую для запросов к API.
      </Text>

      <Text style={styles.label}>Anthropic API key</Text>
      <Text style={type.caption}>структуризация конспектов и 5-минутные планы (Claude)</Text>
      <TextInput
        style={styles.input}
        value={anthropicKey}
        onChangeText={setAnthropicKey}
        placeholder="sk-ant-…"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
      />

      <Text style={styles.label}>OpenAI API key</Text>
      <Text style={type.caption}>транскрипция аудио (Whisper)</Text>
      <TextInput
        style={styles.input}
        value={openaiKey}
        onChangeText={setOpenaiKey}
        placeholder="sk-…"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
      />

      <Button
        title={saved ? 'Сохранено' : 'Сохранить'}
        onPress={save}
        style={{ marginTop: spacing.l }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.m },
  title: { ...type.title, marginTop: spacing.l, marginBottom: spacing.m },
  label: { ...type.body, fontWeight: '600', marginTop: spacing.m },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    padding: spacing.m,
    color: colors.text,
    fontSize: 15,
    marginTop: spacing.s,
  },
});
