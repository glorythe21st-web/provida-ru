import { markCompleted } from "../state.js";

let activeIndex = 0;
let selections = {};
let checked = false;

export function renderBuilder(container, ctx) {
  const { weekData, state, onStateChange } = ctx;
  const patterns = weekData.patterns || [];

  if (!patterns.length) {
    container.innerHTML = `<div class="card"><p class="muted">No pattern drills in Week ${weekData.week}.</p></div>`;
    return;
  }

  if (activeIndex >= patterns.length) activeIndex = 0;
  const item = patterns[activeIndex];
  const isDone = state.completed.patterns.includes(item.id);

  let sentenceHTML = item.template;
  item.slots.forEach((slot) => {
    const val = selections[slot.key] || "_____";
    sentenceHTML = sentenceHTML.replace(`{${slot.key}}`, `<span class="slot-pill">${val}</span>`);
  });

  const allSelected = item.slots.every((s) => Boolean(selections[s.key]));
  const allCorrect = allSelected && item.slots.every((s) => selections[s.key] === s.correct);

  container.innerHTML = `
    <div class="stack">
      <div class="row" style="justify-content:space-between;">
        <h2 class="card-title" style="margin:0;">Pattern Builder</h2>
        <span class="badge">${activeIndex + 1} / ${patterns.length} ${isDone ? "Done" : ""}</span>
      </div>

      <div class="card stack">
        <div class="muted small">Build this sentence:</div>
        <div style="font-size:1.15rem;font-weight:700;">"${item.promptEn}"</div>
        <div class="pattern-sentence">${sentenceHTML}</div>

        ${item.slots
          .map(
            (slot) => `
            <div class="stack" style="gap:0.4rem;">
              <div class="muted small">Choose slot: <strong>${slot.key}</strong></div>
              <div class="row">
                ${slot.options
                  .map(
                    (opt) => `
                    <button
                      class="btn btn-sm choice-btn ${selections[slot.key] === opt ? "selected" : ""}"
                      data-slot="${slot.key}"
                      data-val="${opt}"
                    >${opt}</button>
                  `
                  )
                  .join("")}
              </div>
            </div>
          `
          )
          .join("")}

        <div class="row" style="margin-top:0.5rem;">
          <button id="check-btn" class="btn btn-primary" ${allSelected ? "" : "disabled"}>Check Answer</button>
          <button id="next-pattern-btn" class="btn">Next Pattern</button>
        </div>

        ${
          checked
            ? `
              <div class="feedback ${allCorrect ? "feedback-ok" : "feedback-bad"}">
                <strong>${allCorrect ? "Correct!" : "Not quite."}</strong> ${item.explanation}
              </div>
            `
            : ""
        }
      </div>
    </div>
  `;

  container.querySelectorAll("[data-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selections[btn.dataset.slot] = btn.dataset.val;
      checked = false;
      renderBuilder(container, ctx);
    });
  });

  container.querySelector("#check-btn").addEventListener("click", () => {
    checked = true;
    if (allCorrect) {
      const updated = markCompleted(state, "patterns", item.id);
      onStateChange(updated);
    } else {
      renderBuilder(container, ctx);
    }
  });

  container.querySelector("#next-pattern-btn").addEventListener("click", () => {
    activeIndex = (activeIndex + 1) % patterns.length;
    selections = {};
    checked = false;
    renderBuilder(container, ctx);
  });
}