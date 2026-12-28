import { countDueCards } from "../srs.js";
import { exportStateJSON, importStateJSON, saveState } from "../state.js";

export function renderDashboard(container, ctx) {
  const { manifest, weekData, state, activeWeek, onSelectWeek, onNavigate, onStateChange } = ctx;
  const dueCount = countDueCards(weekData.vocab || [], state.cards);
  const cyrillicItems = weekData.cyrillic || [];
  const hasCyrillic = cyrillicItems.length > 0;
  const doneCyrillic = cyrillicItems.filter((c) => state.completed.cyrillic.includes(c.id)).length;
  const donePatterns = (weekData.patterns || []).filter((p) => state.completed.patterns.includes(p.id)).length;
  const doneReadings = (weekData.readings || []).filter((r) => state.completed.readings.includes(r.id)).length;

  container.innerHTML = `
    <div class="stack">
      <div class="card">
        <h2 class="card-title">Week ${weekData.week}: ${weekData.title}</h2>
        <p class="muted" style="margin:0;">${weekData.goal}</p>
        <div class="row" style="margin-top:0.9rem;">
          <button class="btn btn-primary" data-go="flashcards">Review Due Cards (${dueCount})</button>
          ${
            hasCyrillic
              ? `<button class="btn" data-go="cyrillic">Cyrillic (${doneCyrillic}/${cyrillicItems.length})</button>`
              : ""
          }
          <button class="btn" data-go="builder">Builder (${donePatterns}/${(weekData.patterns || []).length})</button>
          <button class="btn" data-go="reader">Reader (${doneReadings}/${(weekData.readings || []).length})</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="stat-value">${dueCount}</div>
          <div class="stat-label">Cards due today</div>
        </div>
        <div class="card">
          <div class="stat-value">${Object.keys(state.cards).length}</div>
          <div class="stat-label">Total cards reviewed</div>
        </div>
        <div class="card">
          <div class="stat-value">${state.streak.count} day${state.streak.count === 1 ? "" : "s"}</div>
          <div class="stat-label">Study streak</div>
        </div>
        <div class="card">
          <div class="stat-value">${doneReadings} / ${(weekData.readings || []).length}</div>
          <div class="stat-label">Week readings completed</div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">12-Week Curriculum</h3>
        <div>
          ${manifest.weeks
            .map((w) => {
              const isCurrent = w.week === activeWeek;
              const isAvailable = w.week <= 12;
              return `
                <div class="week-row" ${isAvailable ? `data-week-row="${w.week}" style="cursor:pointer;"` : ""}>
                  <div class="week-info">
                    <strong>Week ${w.week}: ${w.title}</strong>
                    <div class="muted small">${w.milestone}</div>
                  </div>
                  ${
                    isAvailable
                      ? `<button class="btn btn-sm ${isCurrent ? "btn-primary" : ""}" data-week="${w.week}">${isCurrent ? "Active" : "Open"}</button>`
                      : `<span class="badge">Planned</span>`
                  }
                </div>
              `;
            })
            .join("")}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Backup & Progress</h3>
        <p class="muted small" style="margin-top:0;">Your progress stays in local browser storage. Export a JSON snapshot anytime.</p>
        <div class="row">
          <button id="export-btn" class="btn btn-sm">Export JSON Backup</button>
          <label class="btn btn-sm" style="cursor:pointer;">
            Import Backup
            <input id="import-input" type="file" accept="application/json" class="hidden" />
          </label>
          <button id="reset-btn" class="btn btn-sm btn-danger">Reset Progress</button>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => onNavigate(btn.dataset.go));
  });

  container.querySelectorAll("[data-week-row]").forEach((row) => {
    row.addEventListener("click", () => onSelectWeek(Number(row.dataset.weekRow)));
  });

  container.querySelectorAll("[data-week]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      onSelectWeek(Number(btn.dataset.week));
    });
  });

  container.querySelector("#export-btn").addEventListener("click", () => exportStateJSON(state));

  container.querySelector("#import-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importStateJSON(file);
      onStateChange(imported);
    } catch (err) {
      alert(err.message);
    }
  });

  container.querySelector("#reset-btn").addEventListener("click", () => {
    if (!confirm("Reset all saved Provida progress in this browser?")) return;
    state.cards = {};
    state.completed = { cyrillic: [], patterns: [], readings: [] };
    state.streak = { count: 0, lastActiveDate: null };
    onStateChange(saveState(state));
  });
}