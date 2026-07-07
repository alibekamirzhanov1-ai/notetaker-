import React, { useMemo } from 'react';
import { colors } from '../theme';
import { buildNoteHtml } from './noteHtml';

// Веб-версия: react-native-webview не поддерживает платформу web,
// поэтому здесь используется обычный <iframe> с тем же HTML.

interface Props {
  markdown: string;
}

export function NoteView({ markdown }: Props) {
  const html = useMemo(() => buildNoteHtml(markdown), [markdown]);
  return (
    <iframe
      srcDoc={html}
      style={{ flex: 1, border: 'none', width: '100%', height: '100%', backgroundColor: colors.bg }}
      sandbox="allow-scripts"
    />
  );
}
