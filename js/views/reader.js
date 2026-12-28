import { saveState } from "../state.js";

const SPEEDS = [0.5, 0.75, 1, 1.5];

let currentPassageIdx = 0;
let activeTokenIdx = null;
let speechRate = 1;
let speechState = "idle"; // "idle" | "playing" | "paused"
let talkbackTarget = "passage"; // "passage" | "word"
let talkbackResult = null;
let recognition = null;
let isListening = false;

function normalizeRu(str = "") {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stopSpeech() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  speechState = "idle";
}

function speakText(text, rate, onEnd) {
  if (!("speechSynthesis" in window)) {
    alert("Audio playback is not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "ru-RU";
  utter.rate = rate;
  utter.onend = () => {
    speechState = "idle";
    if (onEnd) onEnd();
  };
  utter.onerror = () => {
    speechState = "idle";
    if (onEnd) onEnd();
  };
  speechState = "playing";
  window.speechSynthesis.speak(utter);
}

function scorePronunciation(targetText, spokenText) {
  const targetWords = normalizeRu(targetText).split(" ").filter(Boolean);
  const spokenWords = normalizeRu(spokenText).split(" ").filter(Boolean);
  const spokenSet = new Set(spokenWords);

  const checks = targetWords.map((word) => ({
    word,
    matched: spokenSet.has(word)
  }));

  const hitCount = checks.filter((c) => c.matched).length;
  const score = targetWords.length ? Math.round((hitCount / targetWords.length) * 100) : 0;

  return { checks, hitCount, total: targetWords.length, score };
}

export function renderReader(container, ctx) {
  const { weekData, state, onStateChange } = ctx;
  const readings = weekData.readings || [];

  if (!readings.length) {
    container.innerHTML = `
      <div class="card">
        <h2 class="card-title">Clickable Reader</h2>
        <p class="muted">No reading passages available for this week yet.</p>
      </div>
    `;
    return;
  }

  if (currentPassageIdx >= readings.length) currentPassageIdx = 0;
  const passage = readings[currentPassageIdx];
  const isDone = state.completed.readings.includes(passage.id);
  const showStress = state.settings.showStressMarks;
  const tokens = passage.tokens || [];
  const selectedToken =
    activeTokenIdx !== null && tokens[activeTokenIdx] && !tokens[activeTokenIdx].isPunct
      ? tokens[activeTokenIdx]
      : null;

  const targetTextForTalkback =
    talkbackTarget === "word" && selectedToken
      ? selectedToken.plain || selectedToken.text
      : passage.audioText || tokens.filter((t) => !t.isPunct).map((t) => t.plain || t.text).join(" ");

  const hasRecognition = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  container.innerHTML = `
    <div class="stack">
      <div class="row" style="justify-content:space-between;">
        <h2 class="card-title" style="margin:0;font-size:1.2rem;">Clickable Reader</h2>
        <div class="row" style="gap:0.4rem;">
          ${readings
            .map(
              (_, i) => `
              <button class="btn btn-sm ${i === currentPassageIdx ? "btn-primary" : ""}" data-passage="${i}">
                Passage ${i + 1}
              </button>
            `
            )
            .join("")}
        </div>
      </div>

      <div class="card stack">
        <div>
          <h3 class="card-title">${passage.title}</h3>
          <span class="badge">${passage.level || "A1"}</span>
          ${isDone ? `<span class="badge badge-done" style="margin-left:0.35rem;">Read</span>` : ""}
        </div>

        <div class="row" style="gap:0.45rem;">
          <button id="play-audio-btn" class="btn btn-sm btn-primary">
            ${speechState === "paused" ? "Restart" : "Play Audio"}
          </button>
          <button id="pause-audio-btn" class="btn btn-sm" ${speechState === "idle" ? "disabled" : ""}>
            ${speechState === "paused" ? "Resume" : "Pause"}
          </button>
          <button id="stop-audio-btn" class="btn btn-sm btn-ghost" ${speechState === "idle" ? "disabled" : ""}>
            Stop
          </button>
        </div>

        <div class="row" style="gap:0.35rem;">
          <span class="muted small">Speed:</span>
          ${SPEEDS.map(
            (spd) => `
              <button class="btn btn-sm ${speechRate === spd ? "btn-primary" : ""}" data-speed="${spd}">
                ${spd}x
              </button>
            `
          ).join("")}
        </div>

        <div class="reader-text">
          ${tokens
            .map((tok, i) => {
              if (tok.isPunct) {
                return `<span>${tok.text}</span>`;
              }
              const display = showStress ? tok.text : tok.plain || tok.text;
              const activeClass = activeTokenIdx === i ? "active" : "";
              return `<button class="token-btn ${activeClass}" data-token="${i}">${display}</button>`;
            })
            .join(" ")}
        </div>

        ${
          selectedToken
            ? `
            <div class="feedback" style="background:var(--surface-alt);border:1px solid var(--border);">
              <div class="row" style="justify-content:space-between;">
                <strong>${showStress ? selectedToken.text : selectedToken.plain || selectedToken.text}</strong>
                <button id="speak-word-btn" class="btn btn-sm">Listen</button>
              </div>
              <div style="margin-top:0.25rem;">${selectedToken.en || ""}</div>
              <div class="muted small" style="margin-top:0.15rem;">
                ${selectedToken.pos ? `[${selectedToken.pos}] ` : ""}${selectedToken.note || ""}
              </div>
            </div>
          `
            : `<p class="muted small" style="margin:0;">Tap any Russian word above to see its meaning and grammar note.</p>`
        }

        <div class="row">
          <button id="mark-read-btn" class="btn ${isDone ? "btn-success" : "btn-primary"}">
            ${isDone ? "Passage Completed" : "Mark Passage Read"}
          </button>
        </div>
      </div>

      <div class="card stack">
        <div class="row" style="justify-content:space-between;">
          <h3 class="card-title" style="margin:0;">Talkback Pronunciation</h3>
          <div class="row" style="gap:0.35rem;">
            <button class="btn btn-sm ${talkbackTarget === "passage" ? "btn-primary" : ""}" data-target="passage">
              Full Passage
            </button>
            <button class="btn btn-sm ${talkbackTarget === "word" ? "btn-primary" : ""}" data-target="word" ${selectedToken ? "" : "disabled"}>
              Selected Word
            </button>
          </div>
        </div>

        <p class="muted small" style="margin:0;">
          Target: <strong>${talkbackTarget === "word" && selectedToken ? selectedToken.text : "Current passage"}</strong>
        </p>

        ${
          hasRecognition
            ? `
            <div class="row" style="gap:0.5rem;">
              <button id="talkback-btn" class="btn btn-sm ${isListening ? "btn-danger" : "btn-primary"}">
                ${isListening ? "Stop Listening" : "Start Speaking"}
              </button>
              <button id="talkback-clear-btn" class="btn btn-sm btn-ghost" ${talkbackResult ? "" : "disabled"}>
                Clear
              </button>
            </div>
          `
            : `<p class="muted small" style="margin:0;">Speech recognition is not supported in this browser. Chrome or Edge on desktop and Android work best.</p>`
        }

        ${
          talkbackResult
            ? `
            <div class="feedback ${talkbackResult.score >= 70 ? "feedback-ok" : "feedback-bad"}">
              <div class="row" style="justify-content:space-between;">
                <strong>Score: ${talkbackResult.score}% (${talkbackResult.hitCount}/${talkbackResult.total} words)</strong>
              </div>
              <div class="small" style="margin-top:0.35rem;">
                <span class="muted">You said:</span> ${talkbackResult.transcript}
              </div>
              <div class="row" style="margin-top:0.5rem;gap:0.3rem;">
                ${talkbackResult.checks
                  .map(
                    (c) => `
                    <span class="badge ${c.matched ? "badge-done" : "badge-false"}">${c.word}</span>
                  `
                  )
                  .join("")}
              </div>
            </div>
          `
            : ""
        }
      </div>
    </div>
  `;

  container.querySelectorAll("[data-passage]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopSpeech();
      if (recognition && isListening) recognition.stop();
      currentPassageIdx = Number(btn.dataset.passage);
      activeTokenIdx = null;
      talkbackResult = null;
      renderReader(container, ctx);
    });
  });

  container.querySelectorAll("[data-speed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      speechRate = Number(btn.dataset.speed);
      if (speechState === "playing" || speechState === "paused") {
        speakText(passage.audioText || "", speechRate, () => renderReader(container, ctx));
      }
      renderReader(container, ctx);
    });
  });

  container.querySelector("#play-audio-btn").addEventListener("click", () => {
    const text =
      passage.audioText || tokens.filter((t) => !t.isPunct).map((t) => t.plain || t.text).join(" ");
    speakText(text, speechRate, () => renderReader(container, ctx));
    renderReader(container, ctx);
  });

  container.querySelector("#pause-audio-btn").addEventListener("click", () => {
    if (!("speechSynthesis" in window)) return;
    if (speechState === "playing") {
      window.speechSynthesis.pause();
      speechState = "paused";
    } else if (speechState === "paused") {
      window.speechSynthesis.resume();
      speechState = "playing";
    }
    renderReader(container, ctx);
  });

  container.querySelector("#stop-audio-btn").addEventListener("click", () => {
    stopSpeech();
    renderReader(container, ctx);
  });

  container.querySelectorAll("[data-token]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTokenIdx = Number(btn.dataset.token);
      renderReader(container, ctx);
    });
  });

  const speakWordBtn = container.querySelector("#speak-word-btn");
  if (speakWordBtn && selectedToken) {
    speakWordBtn.addEventListener("click", () => {
      speakText(selectedToken.plain || selectedToken.text, speechRate, () => renderReader(container, ctx));
    });
  }

  container.querySelector("#mark-read-btn").addEventListener("click", () => {
    if (!state.completed.readings.includes(passage.id)) {
      state.completed.readings.push(passage.id);
      onStateChange(saveState(state));
    }
  });

  container.querySelectorAll("[data-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      talkbackTarget = btn.dataset.target;
      talkbackResult = null;
      renderReader(container, ctx);
    });
  });

  const talkbackBtn = container.querySelector("#talkback-btn");
  if (talkbackBtn) {
    talkbackBtn.addEventListener("click", () => {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) return;

      if (isListening && recognition) {
        recognition.stop();
        isListening = false;
        renderReader(container, ctx);
        return;
      }

      stopSpeech();
      recognition = new SpeechRec();
      recognition.lang = "ru-RU";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListening = true;
        renderReader(container, ctx);
      };

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        const scored = scorePronunciation(targetTextForTalkback, transcript);
        talkbackResult = { transcript, ...scored };
      };

      recognition.onerror = (event) => {
        isListening = false;
        talkbackResult = {
          transcript: `Could not capture speech (${event.error}). Try again.`,
          checks: [],
          hitCount: 0,
          total: 0,
          score: 0
        };
        renderReader(container, ctx);
      };

      recognition.onend = () => {
        isListening = false;
        renderReader(container, ctx);
      };

      recognition.start();
    });
  }

  const clearBtn = container.querySelector("#talkback-clear-btn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      talkbackResult = null;
      renderReader(container, ctx);
    });
  }
}