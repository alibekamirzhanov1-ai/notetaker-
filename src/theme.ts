// Дизайн-система Focus Notes: спокойная, не стимулирующая.
// Тёмно-серый фон (не чёрный), тёплый жёлтый акцент, приглушённый текст.

export const colors = {
  bg: '#1C1C1E',
  surface: '#2C2C2E',
  surfaceAlt: '#3A3A3C',
  border: '#3A3A3C',

  accent: '#F5C542',
  accentDim: '#8A7026',
  onAccent: '#1C1C1E',

  text: '#E5E3DC',
  textSecondary: '#98989D',
  textMuted: '#6E6E73',

  danger: '#C97A6D',
  recording: '#C97A6D',
};

export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
};

export const radius = {
  s: 8,
  m: 12,
  l: 16,
};

export const type = {
  title: { fontSize: 28, fontWeight: '600' as const, color: colors.text, lineHeight: 34 },
  heading: { fontSize: 20, fontWeight: '600' as const, color: colors.text, lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400' as const, color: colors.text, lineHeight: 24 },
  secondary: { fontSize: 14, fontWeight: '400' as const, color: colors.textSecondary, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400' as const, color: colors.textMuted, lineHeight: 16 },
};
