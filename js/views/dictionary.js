import { loadWeek } from "../loader.js";

let cachedEntries = null;
let searchQuery = "";
let searchMode = "both"; // "both" | "en-ru" | "ru-en"

function normalizeText(str = "") {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .trim();
}

async function buildDictionary(manifest) {
  if (cachedEntries) return cachedEntries;

  const entries = [];
  const seen = new Set();

  for (const w of manifest.weeks || []) {
    if (w.week > 12) continue;
    try {
      const data = await loadWeek(w.week);
      for (const item of data.vocab || []) {
        const key = `${normalizeText(item.plain)}|${normalizeText(item.en)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        entries.push({
          week: w.week,
          plain: item.plain || "",
          stressed: item.stressed || item.plain || "",
          en: item.en || "",
          pos: item.pos || "",
          notes: item.notes || "",
          example: item.example || null
        });
      }
    } catch {
      // Skip weeks that fail to load
    }
  }

  cachedEntries = entries;
  return entries;
}

function speakWord(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "ru-RU";
  utter.rate = 0.9;
  window.speechSynthesis.speak(utter);
}

export async function renderDictionary(container, ctx) {
  const { manifest, state } = ctx;
  const showStress = state.settings.showStressMarks;

  if (!cachedEntries) {
    container.innerHTML = `
      <div class="card">
        <h2 class="card-title">English / Russian Dictionary</h2>
        <p class="muted">Loading all 12 weeks of vocabulary...</p>
      </div>
    `;
  }

  const allEntries = await buildDictionary(manifest);
  const q = normalizeText(searchQuery);

  const filtered = q
    ? allEntries.filter((entry) => {
        const ruMatch =
          normalizeText(entry.plain).includes(q) || normalizeText(entry.stressed).includes(q);
        const enMatch = normalizeText(entry.en).includes(q);
        if (searchMode === "ru-en") return ruMatch;
        if (searchMode === "en-ru") return enMatch;
        return ruMatch || enMatch;
      })
    : allEntries;

  const displayed = filtered.slice(0, 60);

  container.innerHTML = `
    <div class="stack">
      <div class="card stack">
        <div class="row" style="justify-content:space-between;">
          <h2 class="card-title" style="margin:0;">Dictionary</h2>
          <span class="badge">${filtered.length} / ${allEntries.length} words</span>
        </div>

        <input
          id="dict-search"
          type="search"
          placeholder="Search English or Russian (stress marks optional)..."
          value="${searchQuery.replace(/"/g, "&quot;")}"
          style="width:100%;padding:0.7rem 0.85rem;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.95rem;"
        />

        <div class="row" style="gap:0.4rem;">
          <button class="btn btn-sm ${searchMode === "both" ? "btn-primary" : ""}" data-mode="both">All</button>
          <button class="btn btn-sm ${searchMode === "en-ru" ? "btn-primary" : ""}" data-mode="en-ru">English → Russian</button>
          <button class="btn btn-sm ${searchMode === "ru-en" ? "btn-primary" : ""}" data-mode="ru-en">Russian → English</button>
        </div>
      </div>

      <div class="card">
        ${
          displayed.length
            ? displayed
                .map(
                  (entry) => `
                  <div class="week-row">
                    <div class="week-info">
                      <div class="row" style="gap:0.45rem;">
                        <strong>${showStress ? entry.stressed : entry.plain}</strong>
                        <span class="badge">W${entry.week}</span>
                        ${entry.pos ? `<span class="muted small">${entry.pos}</span>` : ""}
                      </div>
                      <div style="margin-top:0.15rem;">${entry.en}</div>
                      ${
                        entry.notes
                          ? `<div class="muted small" style="margin-top:0.15rem;">${entry.notes}</div>`
                          : ""
                      }
                    </div>
                    <button class="btn btn-sm" data-say="${entry.plain.replace(/"/g, "&quot;")}">Listen</button>
                  </div>
                `
                )
                .join("")
            : `<p class="muted" style="margin:0;">No matches found for "${searchQuery}".</p>`
        }
        ${
          filtered.length > 60
            ? `<p class="muted small" style="margin:0.75rem 0 0;">Showing first 60 results. Keep typing to narrow down.</p>`
            : ""
        }
      </div>
    </div>
  `;

  const input = container.querySelector("#dict-search");
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);

  input.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderDictionary(container, ctx);
  });

  container.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      searchMode = btn.dataset.mode;
      renderDictionary(container, ctx);
    });
  });

  container.querySelectorAll("[data-say]").forEach((btn) => {
    btn.addEventListener("click", () => speakWord(btn.dataset.say));
  });
}