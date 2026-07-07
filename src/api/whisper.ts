// Транскрипция аудио через OpenAI Whisper API.

export async function transcribeAudio(openaiKey: string, audioUri: string): Promise<string> {
  const ext = audioUri.split('.').pop()?.toLowerCase() ?? 'm4a';
  const form = new FormData();
  // React Native FormData принимает {uri, name, type} для файлов.
  form.append('file', {
    uri: audioUri,
    name: `recording.${ext}`,
    type: `audio/${ext === 'caf' ? 'x-caf' : ext}`,
  } as unknown as Blob);
  form.append('model', 'whisper-1');

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${openaiKey}` },
    body: form,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Ошибка транскрипции (${res.status}): ${body.slice(0, 300)}`);
  }

  const json = (await res.json()) as { text?: string };
  if (!json.text) throw new Error('Whisper вернул пустой результат.');
  return json.text;
}
