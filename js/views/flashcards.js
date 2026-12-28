import { speakRussian } from "../audio.js";
import { isCardDue, reviewCard } from "../srs.js";
import { recordActivity } from "../state.js";

let revealed = false;
let currentCardId = null;

export function renderFlashcards(container, ctx) {
  const { weekData, state, onStateChange } = ctx;
  const vocab = weekData.vocab || [];
  const due = vocab.filter((item) => isCardDue(state.cards[item.id]));
  const showStress = state.settings.showStressMarks;

  if (!due.length) {
    container.innerHTML = `
      <div class="card flashcard">
        <h2 class="card-title">All caught up for Week ${weekData.week}</h2>
        <p class="muted">You have reviewed all due cards in this deck. Come back tomorrow for scheduled reviews.</p>
        <div class="row" style="justify-content:center;">
          <button id="practice-anyway-btn" class="btn btn-primary">Review First Card Again</button>
        </div>
      </div>
    `;
    container.querySelector("#practice-anyway-btn")?.addEventListener("click", () => {
      if (!vocab.length) return;
      delete state.cards[vocab[0].id];
      revealed = false;
      onStateChange(recordActivity(state));
    });
    return;
  }

  const card = due[0];
  if (currentCardId !== card.id) {
    currentCardId = card.id;
    revealed = false;
  }

  const displayWord = showStress ? card.stressed : card.plain;
  const displayEx = card.example ? (showStress ? card.example.stressed : card.example.plain) : "";

  container.innerHTML = `
    <div class="stack">
      <div class="row" style="justify-content:space-between;">
        <h2 class="card-title" style="margin:0;">SM-2 Flashcards</h2>
        <span class="badge">${due.length} due</span>
      </div>

      <div class="card flashcard">
        <div class="row" style="justify-content:center; gap:0.4rem;">
          <span class="badge">${card.pos}</span>
          ${card.gender ? `<span class="badge">${card.gender}</span>` : ""}
          ${card.aspect ? `<span class="badge">${card.aspect}</span>` : ""}
        </div>

        <div class="ru-big">${displayWord}</div>

        <div class="row" style="justify-content:center;">
          <button id="speak-word-btn" class="btn btn-sm">Listen</button>
        </div>

        ${
          revealed
            ? `
              <hr style="border:none;border-top:1px solid var(--border);width:100%;margin:0.5rem 0;" />
              <div style="font-size:1.3rem;font-weight:700;">${card.en}</div>
              ${card.notes ? `<p class="muted small" style="margin:0.25rem 0;">${card.notes}</p>` : ""}
              ${
                card.example
                  ? `
                    <div style="margin-top:0.5rem;">
                      <div><strong>${displayEx}</strong></div>
                      <div class="muted small">${card.example.en}</div>
                      <button id="speak-ex-btn" class="btn btn-sm btn-ghost" style="margin-top:0.35rem;">Play Example</button>
                    </div>
                  `
                  : ""
              }
            `
            : `<p class="muted small">Say the meaning and stress aloud, then reveal.</p>`
        }
      </div>

      ${
        revealed
          ? `
            <div class="rating-row">
              <button class="btn btn-danger" data-q="1">Again</button>
              <button class="btn btn-warning" data-q="3">Hard</button>
              <button class="btn btn-primary" data-q="4">Good</button>
              <button class="btn btn-success" data-q="5">Easy</button>
            </div>
          `
          : `<button id="reveal-btn" class="btn btn-primary">Show Answer</button>`
      }
    </div>
  `;

  container.querySelector("#speak-word-btn").addEventListener("click", () => {
    speakRussian(card.plain, state.settings.audioRate);
  });

  container.querySelector("#speak-ex-btn")?.addEventListener("click", () => {
    speakRussian(card.example.plain, state.settings.audioRate);
  });

  container.querySelector("#reveal-btn")?.addEventListener("click", () => {
    revealed = true;
    renderFlashcards(container, ctx);
  });

  container.querySelectorAll("[data-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = Number(btn.dataset.q);
      state.cards[card.id] = reviewCard(state.cards[card.id], q);
      revealed = false;
      currentCardId = null;
      onStateChange(recordActivity(state));
    });
  });
}