import Anthropic from '@anthropic-ai/sdk';

// По брифу структуризация и планы — через Claude (Sonnet).
const MODEL = 'claude-sonnet-5';

function makeClient(apiKey: string): Anthropic {
  // Ключ хранится локально на устройстве владельца — личный проект,
  // поэтому прямые запросы с клиента допустимы.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

function textOf(response: Anthropic.Message): string {
  if (response.stop_reason === 'refusal') {
    throw new Error('Модель отклонила запрос. Попробуйте другой материал.');
  }
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

// --- Ноуттейкер: структуризация конспекта ---

export interface StructuredNote {
  title: string;
  markdown: string;
  cards: { question: string; answer: string }[];
}

const NOTE_SYSTEM = `Ты — ассистент для постобработки лекций и подкастов в структурированные конспекты.

Требования к конспекту (поле markdown):
- Сгруппируй содержание по темам и подтемам (заголовки ## и ###).
- Пиши сжато и по делу, без воды. Язык конспекта — язык исходной записи.
- Для процессов, циклов, путей и причинно-следственных связей (особенно в биологии, медицине, химии) добавляй диаграммы Mermaid в блоках \`\`\`mermaid. Используй graph TD/LR или flowchart. НЕ описывай анатомию словами вместо схемы, но и не выдумывай фактов ради схемы.
- Для сравнений и структурированных данных используй markdown-таблицы.
- Если факт в записи звучит неточно, спорно или ты не можешь его подтвердить — пометь его в тексте: **⚠️ требует проверки**. Это особенно важно для медицинского контента. Никогда не выдавай непроверенное за достоверное.
- Не добавляй информацию, которой не было в записи, кроме минимально необходимых пояснений (их помечай как «прим.»).

Требования к карточкам (поле cards):
- 5–15 карточек вопрос-ответ по ключевым фактам конспекта, для интервального повторения.
- Вопрос конкретный, ответ короткий (1–3 предложения).
- Не делай карточек из фактов, помеченных «требует проверки».

Поле title — короткое название конспекта (до 8 слов).`;

const NOTE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    markdown: { type: 'string' },
    cards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          answer: { type: 'string' },
        },
        required: ['question', 'answer'],
        additionalProperties: false,
      },
    },
  },
  required: ['title', 'markdown', 'cards'],
  additionalProperties: false,
} as const;

export async function structureTranscript(
  apiKey: string,
  transcript: string,
): Promise<StructuredNote> {
  const client = makeClient(apiKey);
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 16000,
    system: NOTE_SYSTEM,
    output_config: {
      format: {
        type: 'json_schema',
        schema: NOTE_SCHEMA as unknown as Record<string, unknown>,
      },
    },
    messages: [
      {
        role: 'user',
        content: `Транскрипт записи:\n\n${transcript}`,
      },
    ],
  });
  return JSON.parse(textOf(response)) as StructuredNote;
}

// --- Антистимулятор: 5-минутный старт ---

const FOCUS_SYSTEM = `Ты — помощник для старта задач по методологии «5-минутного старта» (снижение порога входа при прокрастинации).

Правила:
- Дай ОДИН предельно конкретный, физический микро-шаг, выполнимый примерно за 5 минут. Не план всего проекта, а именно первое действие.
- Пример хорошего шага: «Открой документ, напиши заголовок и одно предложение». Пример плохого: «Начни писать эссе».
- Никаких мотивационных лозунгов, давления и упоминания дедлайнов. Спокойный, нейтральный тон.
- Ответ — 1–3 коротких предложения, только сам шаг. Без вступлений и пояснений методологии.
- Если пользователь сообщает, что шаг сделан, — дай следующий такой же маленький шаг, продолжающий работу.`;

export interface FocusTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function nextFocusStep(
  apiKey: string,
  history: FocusTurn[],
): Promise<string> {
  const client = makeClient(apiKey);
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2000,
    system: FOCUS_SYSTEM,
    messages: history,
  });
  return textOf(response).trim();
}
