import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';

const scheduler = fsrs(generatorParameters());

export function newCard(): Card {
  return createEmptyCard(new Date());
}

/** Восстанавливает Date-поля после JSON-сериализации в AsyncStorage. */
export function reviveCard(c: Card): Card {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}

export function isDue(c: Card): boolean {
  return reviveCard(c).due.getTime() <= Date.now();
}

export function rateCard(c: Card, grade: Grade): Card {
  return scheduler.next(reviveCard(c), new Date(), grade).card;
}

export { Rating };
export type { Grade };
