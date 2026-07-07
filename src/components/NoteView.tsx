import React, { useMemo } from 'react';
import { WebView } from 'react-native-webview';
import { colors } from '../theme';
import { buildNoteHtml } from './noteHtml';

interface Props {
  markdown: string;
}

export function NoteView({ markdown }: Props) {
  const html = useMemo(() => buildNoteHtml(markdown), [markdown]);
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html }}
      style={{ flex: 1, backgroundColor: colors.bg }}
      javaScriptEnabled
      setSupportMultipleWindows={false}
    />
  );
}
