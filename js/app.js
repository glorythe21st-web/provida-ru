import { loadManifest, loadWeek } from "./loader.js";
import { loadState, saveState } from "./state.js";
import { renderHome } from "./views/home.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderCyrillic } from "./views/cyrillic.js";
import { renderFlashcards } from "./views/flashcards.js";
import { renderBuilder } from "./views/builder.js";
import { renderReader } from "./views/reader.js";
import { renderDictionary } from "./views/dictionary.js";

const viewEl = document.getElementById("app-view");
const subtitleEl = document.getElementById("header-subtitle");
const streakEl = document.getElementById("streak-badge");
const stressBtn = document.getElementById("stress-toggle-btn");
const themeBtn = document.getElementById("theme-toggle-btn");
const updateBanner = document.getElementById("update-banner");
const refreshBtn = document.getElementById("refresh-app-btn");
const navEl = document.querySelector(".app-nav");

const views = {
  home: renderHome,
  dashboard: renderDashboard,
  cyrillic: renderCyrillic,
  flashcards: renderFlashcards,
  builder: renderBuilder,
  reader: renderReader,
  dictionary: renderDictionary
};

let state = loadState();
let manifest = null;
let weekData = null;
let activeWeek = 1;
let activeView = "home";

function hasCyrillic(data) {
  return Array.isArray(data?.cyrillic) && data.cyrillic.length > 0;
}

function applyTheme(theme) {
  const mode = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", mode);
  if (themeBtn) {
    themeBtn.textContent = mode === "light" ? "Dark" : "Light";
  }
}

function updateHeader() {
  if (activeView === "home") {
    subtitleEl.textContent = "Russian Culture & Language Prep";
  } else {
    subtitleEl.textContent = weekData ? `Week ${weekData.week}: ${weekData.title}` : "Loading...";
  }
  streakEl.textContent = `${state.streak.count}d`;
  stressBtn.textContent = `Stress: ${state.settings.showStressMarks ? "ON" : "OFF"}`;
}

function updateNav() {
  if (navEl) {
    navEl.classList.toggle("hidden-nav", activeView === "home");
  }

  const showCyrillic = hasCyrillic(weekData);
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    if (btn.dataset.view === "cyrillic") {
      btn.hidden = !showCyrillic;
      btn.style.display = showCyrillic ? "" : "none";
    }
    btn.classList.toggle("active", btn.dataset.view === activeView);
  });
}

function navigate(viewName) {
  let target = views[viewName] ? viewName : "home";
  if (target === "cyrillic" && !hasCyrillic(weekData)) {
    target = "flashcards";
  }
  activeView = target;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function render() {
  if (!manifest || !weekData) return;

  if (activeView === "cyrillic" && !hasCyrillic(weekData)) {
    activeView = "flashcards";
  }

  updateHeader();
  updateNav();

  const ctx = {
    manifest,
    weekData,
    state,
    activeWeek,
    onNavigate: navigate,
    onStartLearning: async (weekNum) => {
      activeWeek = weekNum;
      weekData = await loadWeek(weekNum);
      navigate("dashboard");
    },
    onSelectWeek: async (weekNum) => {
      activeWeek = weekNum;
      weekData = await loadWeek(weekNum);
      navigate(hasCyrillic(weekData) ? "cyrillic" : "flashcards");
    },
    onStateChange: (nextState) => {
      state = nextState;
      render();
    }
  };

  views[activeView](viewEl, ctx);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register("./sw.js")
    .then((reg) => {
      reg.addEventListener("updatefound", () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            updateBanner.classList.remove("hidden");
          }
        });
      });
    })
    .catch((err) => console.warn("SW registration skipped:", err));
}

async function init() {
  applyTheme(state.settings?.theme || "dark");

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      navigate(btn.dataset.view);
    });
  });

  stressBtn.addEventListener("click", () => {
    state.settings.showStressMarks = !state.settings.showStressMarks;
    state = saveState(state);
    render();
  });

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const current = state.settings?.theme === "light" ? "light" : "dark";
      const next = current === "light" ? "dark" : "light";
      state.settings.theme = next;
      state = saveState(state);
      applyTheme(next);
    });
  }

  refreshBtn.addEventListener("click", () => window.location.reload());

  try {
    manifest = await loadManifest();
    weekData = await loadWeek(activeWeek);
    render();
    registerServiceWorker();
  } catch (err) {
    viewEl.innerHTML = `
      <div class="card">
        <h2 class="card-title">Could not load lesson data</h2>
        <p class="muted">${err.message}</p>
        <p class="muted small">Check that data/manifest.json and data/week-01.json exist and contain valid JSON.</p>
      </div>
    `;
  }
}

init();