import React, { useMemo } from 'react';
import { WebView } from 'react-native-webview';
import { colors } from '../theme';

// Рендер конспекта: markdown (marked) + диаграммы Mermaid + таблицы,
// в тех же цветах дизайн-системы. Библиотеки грузятся с CDN — постобработка
// в любом случае требует сети.

interface Props {
  markdown: string;
}

function buildHtml(markdown: string): string {
  const payload = JSON.stringify(markdown);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<script src="https://cdn.jsdelivr.net/npm/marked@12/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
<style>
  body {
    background: ${colors.bg};
    color: ${colors.text};
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 16px;
    line-height: 1.65;
    padding: 16px;
    margin: 0;
    word-wrap: break-word;
  }
  h1, h2, h3, h4 { color: ${colors.text}; line-height: 1.3; margin-top: 1.6em; }
  h2 { border-bottom: 1px solid ${colors.border}; padding-bottom: 6px; }
  strong { color: ${colors.accent}; font-weight: 600; }
  code { background: ${colors.surface}; padding: 2px 6px; border-radius: 4px; font-size: 14px; }
  pre { background: ${colors.surface}; padding: 12px; border-radius: 8px; overflow-x: auto; }
  blockquote { border-left: 3px solid ${colors.accent}; margin-left: 0; padding-left: 12px; color: ${colors.textSecondary}; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; display: block; overflow-x: auto; }
  th, td { border: 1px solid ${colors.border}; padding: 8px 10px; text-align: left; font-size: 14px; }
  th { background: ${colors.surface}; }
  .mermaid { background: ${colors.surface}; border-radius: 8px; padding: 12px; margin: 1em 0; text-align: center; overflow-x: auto; }
  hr { border: none; border-top: 1px solid ${colors.border}; }
  a { color: ${colors.accent}; }
</style>
</head>
<body>
<div id="content"></div>
<script>
  const md = ${payload};
  const html = marked.parse(md);
  const container = document.getElementById('content');
  container.innerHTML = html;
  // marked кладёт mermaid в <pre><code class="language-mermaid"> — переносим в div.mermaid
  container.querySelectorAll('code.language-mermaid').forEach((code) => {
    const div = document.createElement('div');
    div.className = 'mermaid';
    div.textContent = code.textContent;
    code.closest('pre').replaceWith(div);
  });
  mermaid.initialize({
    startOnLoad: false,
    theme: 'dark',
    securityLevel: 'loose',
    themeVariables: {
      background: '${colors.surface}',
      primaryColor: '${colors.surfaceAlt}',
      primaryTextColor: '${colors.text}',
      primaryBorderColor: '${colors.accent}',
      lineColor: '${colors.textSecondary}',
      secondaryColor: '${colors.surface}',
      tertiaryColor: '${colors.surface}',
      fontFamily: '-apple-system, sans-serif',
    },
  });
  mermaid.run({ querySelector: '.mermaid' }).catch(() => {});
</script>
</body>
</html>`;
}

export function NoteView({ markdown }: Props) {
  const html = useMemo(() => buildHtml(markdown), [markdown]);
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
