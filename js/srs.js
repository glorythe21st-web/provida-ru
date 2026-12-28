function addDaysISO(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getDefaultCard() {
  return {
    reps: 0,
    interval: 0,
    ease: 2.5,
    due: addDaysISO(0),
    lapses: 0,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Updates a card using SM-2 rules.
 * @param {object} existingCard - Current card stats from state.cards[id]
 * @param {number} quality - Rating: 1 (Again), 3 (Hard), 4 (Good), 5 (Easy)
 */
export function reviewCard(existingCard, quality) {
  const card = { ...getDefaultCard(), ...(existingCard || {}) };
  let { reps, interval, ease, lapses } = card;

  if (quality < 3) {
    reps = 0;
    interval = 1;
    lapses += 1;
  } else {
    if (reps === 0) {
      interval = quality === 5 ? 4 : 1;
    } else if (reps === 1) {
      interval = quality === 3 ? 4 : 6;
    } else {
      interval = Math.round(interval * ease);
    }
    reps += 1;
  }

  ease = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (ease < 1.3) ease = 1.3;

  return {
    reps,
    interval,
    ease: Number(ease.toFixed(2)),
    due: addDaysISO(interval),
    lapses,
    updatedAt: new Date().toISOString()
  };
}

export function isCardDue(cardState) {
  if (!cardState || !cardState.due) return true;
  const today = new Date().toISOString().slice(0, 10);
  return cardState.due <= today;
}

export function countDueCards(vocabList, cardsMap) {
  return vocabList.filter((item) => isCardDue(cardsMap[item.id])).length;
}