import { saveState } from "../state.js";

const CULTURE_CARDS = [
  {
    id: "food-borscht",
    tag: "Food",
    title: "Borscht & Sour Cream",
    ru: "Борщ со смета́ной",
    fact: "A deep ruby soup made from beets, cabbage, and slow-simmered broth, almost always finished with a spoonful of smetana (sour cream).",
    gradient: "linear-gradient(135deg, #7f1d1d 0%, #be123c 55%, #450a0a 100%)",
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 30h44c0 13-9 22-22 22S10 43 10 30Z"/><path d="M22 20c0-4 4-4 4-8M32 22c0-4 4-4 4-8M42 20c0-4 4-4 4-8"/><path d="M18 30h28"/><path d="M26 30a6 4 0 0 1 12 0" fill="rgba(255,255,255,0.35)"/></svg>`
  },
  {
    id: "culture-metro",
    tag: "Culture",
    title: "Moscow Metro Palaces",
    ru: "Моско́вское метро́",
    fact: "Built in the 1930s as 'palaces for the people', many central stations feature chandeliers, mosaics, and marble arches. Trains arrive every 90 seconds during peak hours.",
    gradient: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 55%, #172554 100%)",
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 52V28a20 20 0 0 1 40 0v24"/><path d="M22 52V32a10 10 0 0 1 20 0v20"/><line x1="8" y1="52" x2="56" y2="52"/><circle cx="32" cy="18" r="2.5" fill="rgba(255,255,255,0.85)"/></svg>`
  },
  {
    id: "tradition-tea",
    tag: "Tradition",
    title: "Tea Culture & Samovar",
    ru: "Чаепи́тие",
    fact: "Russian tea is traditionally brewed strong as a concentrate (zavarka) and diluted with hot water to taste, often served with jam, honey, or small sweet biscuits.",
    gradient: "linear-gradient(135deg, #78350f 0%, #d97706 55%, #451a03 100%)",
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 26h26v14a13 13 0 0 1-26 0V26Z"/><path d="M42 29h4a5 5 0 0 1 0 10h-4"/><line x1="12" y1="54" x2="46" y2="54"/><path d="M24 18c0-3 3-3 3-6M33 18c0-3 3-3 3-6"/></svg>`
  },
  {
    id: "etiquette-threshold",
    tag: "Etiquette",
    title: "Threshold Rule",
    ru: "Че́рез поро́г",
    fact: "Shaking hands or handing items directly across a doorway threshold is considered bad luck. Step fully inside (or outside) first before greeting someone.",
    gradient: "linear-gradient(135deg, #064e3b 0%, #059669 55%, #022c22 100%)",
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="10" width="32" height="44" rx="3"/><line x1="10" y1="54" x2="54" y2="54"/><circle cx="40" cy="33" r="2.2" fill="rgba(255,255,255,0.9)"/><path d="M26 10v44"/></svg>`
  },
  {
    id: "culture-matryoshka",
    tag: "Heritage",
    title: "Matryoshka Dolls",
    ru: "Матрёшка",
    fact: "The iconic nesting doll symbolizes family and continuity. Each set is traditionally carved from a single block of linden wood, starting with the smallest doll first.",
    gradient: "linear-gradient(135deg, #581c87 0%, #9333ea 55%, #2e1065 100%)",
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="21" r="9"/><path d="M18 52c0-13 5-22 14-22s14 9 14 22c0 3-3 4-14 4s-14-1-14-4Z"/><circle cx="32" cy="40" r="4" fill="rgba(255,255,255,0.28)"/></svg>`
  },
  {
    id: "fact-language",
    tag: "Quick Fact",
    title: "33 Letters, 6 Cases",
    ru: "Ру́сский язы́к",
    fact: "Russian has no articles ('a' or 'the') and only three verb tenses (past, present, future). Once you learn the 33 Cyrillic letters, you can sound out almost every word.",
    gradient: "linear-gradient(135deg, #0f172a 0%, #334155 55%, #020617 100%)",
    svg: `<svg viewBox="0 0 64 64" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18h18a4 4 0 0 1 4 4v28a4 4 0 0 0-4-4H12V18Z"/><path d="M52 18H34a4 4 0 0 0-4 4v28a4 4 0 0 1 4-4h18V18Z"/></svg>`
  }
];

const LEVELS = [
  {
    id: "beginner",
    title: "Complete Beginner",
    subtitle: "New to Cyrillic and stress rules",
    startWeek: 1,
    badge: "Start Week 1"
  },
  {
    id: "cyrillic",
    title: "Knows Cyrillic",
    subtitle: "Can read letters, learning basic grammar & verbs",
    startWeek: 3,
    badge: "Start Week 3"
  },
  {
    id: "intermediate",
    title: "Academic / Review",
    subtitle: "Comfortable with basics, jumping to motion & academic terms",
    startWeek: 9,
    badge: "Start Week 9"
  }
];

let showLevelModal = false;

export function renderHome(container, ctx) {
  const { state, activeWeek, onStartLearning, onStateChange } = ctx;
  const isReturning = Boolean(state.settings?.proficiency);

  container.innerHTML = `
    <div class="stack home-wrapper">
      <div class="home-hero">
        <div class="home-hero-badge">Provida · Russian Prep</div>
        <h2 class="home-hero-title">Discover Russia.<br />Master the Language.</h2>
        <p class="home-hero-subtitle">
          Explore culture, food, and everyday etiquette, then jump straight into your structured 12-week study path.
        </p>
        <div class="row" style="margin-top:1.1rem;gap:0.6rem;">
          <button id="home-cta-btn" class="btn btn-primary home-cta-btn">
            ${isReturning ? "Continue Learning" : "Start Learning Russian Now"}
          </button>
        </div>
        ${
          isReturning
            ? `<div class="muted small" style="margin-top:0.55rem;">Current focus: Week ${activeWeek} · ${state.streak.count}d streak</div>`
            : ""
        }
      </div>

      <div>
        <div class="row" style="justify-content:space-between;margin-bottom:0.55rem;">
          <h3 class="card-title" style="margin:0;">Culture, Food & Traditions</h3>
          <span class="muted small">Hover or hold to pause</span>
        </div>

        <div class="culture-scroll">
          <div class="culture-track">
            ${[...CULTURE_CARDS, ...CULTURE_CARDS]
              .map(
                (card, idx) => `
                  <article class="culture-card" style="background:${card.gradient};"${idx >= CULTURE_CARDS.length ? ' aria-hidden="true"' : ""}>
                    <div class="culture-card-top">
                      <span class="culture-tag">${card.tag}</span>
                      <div class="culture-icon">${card.svg}</div>
                    </div>
                    <div class="culture-card-body">
                      <div class="culture-ru">${card.ru}</div>
                      <h4 class="culture-title">${card.title}</h4>
                      <p class="culture-fact">${card.fact}</p>
                    </div>
                  </article>
                `
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">How Provida Works</h3>
        <p class="muted small" style="margin:0.25rem 0 0;">
          Short daily sessions combining stressed flashcards, sentence pattern builders, audio readers with talkback pronunciation checks, and a full 12-week English/Russian dictionary.
        </p>
      </div>
    </div>

    ${
      showLevelModal
        ? `
        <div id="level-modal-overlay" class="modal-overlay">
          <div class="modal-card stack">
            <div class="row" style="justify-content:space-between;">
              <h3 class="card-title" style="margin:0;">Select Your Proficiency</h3>
              <button id="close-modal-btn" class="btn btn-sm btn-ghost">Close</button>
            </div>
            <p class="muted small" style="margin:0;">
              Choose your starting point. You can switch weeks anytime inside the Learn hub.
            </p>
            <div class="stack" style="gap:0.65rem;">
              ${LEVELS.map(
                (lvl) => `
                  <button class="level-option" data-level="${lvl.id}" data-week="${lvl.startWeek}">
                    <div>
                      <strong>${lvl.title}</strong>
                      <div class="muted small">${lvl.subtitle}</div>
                    </div>
                    <span class="badge">${lvl.badge}</span>
                  </button>
                `
              ).join("")}
            </div>
          </div>
        </div>
      `
        : ""
    }
  `;

  container.querySelector("#home-cta-btn").addEventListener("click", () => {
    if (isReturning) {
      onStartLearning(activeWeek);
    } else {
      showLevelModal = true;
      renderHome(container, ctx);
    }
  });

  if (showLevelModal) {
    const close = () => {
      showLevelModal = false;
      renderHome(container, ctx);
    };

    container.querySelector("#close-modal-btn").addEventListener("click", close);
    container.querySelector("#level-modal-overlay").addEventListener("click", (e) => {
      if (e.target.id === "level-modal-overlay") close();
    });

    container.querySelectorAll(".level-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        const levelId = btn.dataset.level;
        const startWeek = Number(btn.dataset.week);
        state.settings.proficiency = levelId;
        const saved = saveState(state);
        showLevelModal = false;
        onStateChange(saved);
        onStartLearning(startWeek);
      });
    });
  }
}