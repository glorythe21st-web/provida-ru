import { speakRussian } from "../audio.js";
import { markCompleted } from "../state.js";

export function renderCyrillic(container, ctx) {
  const { weekData, state, onStateChange } = ctx;
  const items = weekData.cyrillic || [];

  if (!items.length) {
    container.innerHTML = `<div class="card"><p class="muted">No Cyrillic drills in Week ${weekData.week}.</p></div>`;
    return;
  }

  const showStress = state.settings.showStressMarks;

  container.innerHTML = `
    <div class="stack">
      <div class="card">
        <h2 class="card-title">Cyrillic & Stress Drills</h2>
        <p class="muted" style="margin:0;">Tap any example word to hear it pronounced in Russian, then mark letters you know.</p>
      </div>
      <div class="grid-2">
        ${items
          .map((item) => {
            const done = state.completed.cyrillic.includes(item.id);
            const groupLabel =
              item.group === "false_friend" ? "False Friend" : item.group === "vowel_pair" ? "Vowel" : "Unique";
            return `
              <div class="card stack" style="gap:0.6rem;">
                <div class="row" style="justify-content:space-between;">
                  <div class="ru-letter">${item.upper}${item.lower}</div>
                  <div class="row" style="gap:0.35rem;">
                    <span class="badge ${item.group === "false_friend" ? "badge-false" : ""}">${groupLabel}</span>
                    ${done ? `<span class="badge badge-done">Done</span>` : ""}
                  </div>
                </div>
                <div>
                  <strong>${item.ipa}</strong>
                  <div class="muted small">${item.soundHint}</div>
                </div>
                <div class="stack" style="gap:0.35rem;">
                  ${item.examples
                    .map(
                      (ex) => `
                      <button class="btn btn-sm" style="justify-content:space-between;" data-speak="${ex.plain}">
                        <span>${showStress ? ex.stressed : ex.plain}</span>
                        <span class="muted small">${ex.en}</span>
                      </button>
                    `
                    )
                    .join("")}
                </div>
                <button class="btn btn-sm ${done ? "btn-ghost" : "btn-primary"}" data-mark="${item.id}">
                  ${done ? "Marked Learned" : "Mark Learned"}
                </button>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;

  container.querySelectorAll("[data-speak]").forEach((btn) => {
    btn.addEventListener("click", () => speakRussian(btn.dataset.speak, state.settings.audioRate));
  });

  container.querySelectorAll("[data-mark]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const updated = markCompleted(state, "cyrillic", btn.dataset.mark);
      onStateChange(updated);
    });
  });
}