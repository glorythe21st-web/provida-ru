import { loadManifest, loadWeek } from "./loader.js";
import { loadState, saveState } from "./state.js";
import { createLocalCode, findLocalAccount, saveLocalAccount } from "./auth.js";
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
const accountBtn = document.getElementById("account-btn");
const authDialog = document.getElementById("auth-dialog");
const authCloseBtn = document.getElementById("auth-close-btn");
const authSignupModeBtn = document.getElementById("auth-signup-mode");
const authLoginModeBtn = document.getElementById("auth-login-mode");
const authNameField = document.getElementById("auth-name-field");
const authNameInput = document.getElementById("auth-name");
const authEmailInput = document.getElementById("auth-email");
const authCodeInput = document.getElementById("auth-code");
const authSendForm = document.getElementById("auth-send-form");
const authVerifyForm = document.getElementById("auth-verify-form");
const authFormPanel = document.getElementById("auth-form-panel");
const authSessionPanel = document.getElementById("auth-session-panel");
const authSessionLabel = document.getElementById("auth-session-label");
const authStatus = document.getElementById("auth-status");
const authSendBtn = document.getElementById("auth-send-btn");
const authResendBtn = document.getElementById("auth-resend-btn");
const authSignoutBtn = document.getElementById("auth-signout-btn");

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
let authMode = "signup";
let currentLocalAccount = null;
let pendingAuthCode = null;
let pendingAuthEmail = "";
let pendingAuthMode = null;
let pendingAuthAttempts = 0;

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

function setAuthMode(mode) {
  authMode = mode;
  pendingAuthCode = null;
  pendingAuthEmail = "";
  pendingAuthMode = null;
  pendingAuthAttempts = 0;
  const isSignup = mode === "signup";
  authNameField.classList.toggle("hidden", !isSignup);
  authNameInput.required = isSignup;
  if (!isSignup) authNameInput.value = "";
  authSignupModeBtn.classList.toggle("btn-primary", isSignup);
  authSignupModeBtn.setAttribute("aria-pressed", String(isSignup));
  authLoginModeBtn.classList.toggle("btn-primary", !isSignup);
  authLoginModeBtn.setAttribute("aria-pressed", String(!isSignup));
  authSendBtn.textContent = "Generate local code";
  authVerifyForm.classList.add("hidden");
  authSendForm.classList.remove("hidden");
  authCodeInput.value = "";
  authStatus.textContent = "";
}

function showSignedInUser(user) {
  authSessionLabel.textContent = `Signed in locally as ${user.firstName} (${user.email}).`;
  authFormPanel.classList.add("hidden");
  authSessionPanel.classList.remove("hidden");
  accountBtn.textContent = "Account";
  authStatus.textContent = "This local profile does not verify email ownership or protect access from other users of this browser.";
}

function showAuthForms() {
  authSessionPanel.classList.add("hidden");
  authFormPanel.classList.remove("hidden");
  accountBtn.textContent = "Create local profile / Sign in";
}

function openAuthDialog() {
  authDialog.showModal();
  if (currentLocalAccount) {
    showSignedInUser(currentLocalAccount);
    return;
  }
  showAuthForms();
  setAuthMode("signup");
  authStatus.textContent = "Local profiles are stored only in this browser. The code is not emailed and does not verify your address.";
}

function generateAuthCode() {
  const email = authEmailInput.value.trim();
  const firstName = authNameInput.value.trim();
  if (!authEmailInput.checkValidity() || (authMode === "signup" && !firstName)) {
    authStatus.textContent = "Enter a valid email address and the required first name.";
    return;
  }

  try {
    pendingAuthCode = createLocalCode();
    pendingAuthEmail = email.toLowerCase();
    pendingAuthMode = authMode;
    pendingAuthAttempts = 0;
    authSendForm.classList.add("hidden");
    authVerifyForm.classList.remove("hidden");
    authStatus.textContent = `Local code: ${pendingAuthCode}. It was not emailed and does not verify email ownership.`;
    authCodeInput.focus();
  } catch (error) {
    authStatus.textContent = `Could not generate a local code: ${error.message}`;
  }
}

function verifyAuthCode(event) {
  event.preventDefault();
  const email = authEmailInput.value.trim();
  const token = authCodeInput.value.trim();
  if (!/^\d{6}$/.test(token)) {
    authStatus.textContent = "Enter the six-digit local code shown in the message.";
    authCodeInput.focus();
    return;
  }

  try {
    if (!pendingAuthCode || !pendingAuthEmail || !pendingAuthMode) {
      throw new Error("Generate a new local code before confirming.");
    }
    if (email.toLowerCase() !== pendingAuthEmail) {
      throw new Error("The email changed. Generate a new local code.");
    }
    if (token !== pendingAuthCode) {
      pendingAuthAttempts += 1;
      if (pendingAuthAttempts >= 5) {
        setAuthMode(authMode);
        authStatus.textContent = "Too many incorrect attempts. Generate a new local code.";
      } else {
        authStatus.textContent = `Incorrect code. ${5 - pendingAuthAttempts} attempts remain.`;
      }
      return;
    }

    const account =
      pendingAuthMode === "signup"
        ? saveLocalAccount(authNameInput.value, pendingAuthEmail)
        : findLocalAccount(pendingAuthEmail);
    if (!account) {
      throw new Error("No local profile exists for this email. Create one first.");
    }

    pendingAuthCode = null;
    currentLocalAccount = account;
    showSignedInUser(account);
  } catch (error) {
    authStatus.textContent = `Could not confirm the local code: ${error.message}`;
  }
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

  accountBtn.addEventListener("click", openAuthDialog);
  authCloseBtn.addEventListener("click", () => authDialog.close());
  authSignupModeBtn.addEventListener("click", () => setAuthMode("signup"));
  authLoginModeBtn.addEventListener("click", () => setAuthMode("login"));
  authSendForm.addEventListener("submit", (event) => {
    event.preventDefault();
    generateAuthCode();
  });
  authVerifyForm.addEventListener("submit", verifyAuthCode);
  authResendBtn.addEventListener("click", generateAuthCode);
  authSignoutBtn.addEventListener("click", () => {
    currentLocalAccount = null;
    showAuthForms();
    setAuthMode("signup");
    authStatus.textContent = "You have signed out of this local profile.";
  });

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