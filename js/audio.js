let cachedRussianVoice = null;

function resolveRussianVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang && v.lang.toLowerCase() === "ru-ru") ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ru")) ||
    null
  );
}

if ("speechSynthesis" in window) {
  window.speechSynthesis.addEventListener("voiceschanged", () => {
    cachedRussianVoice = resolveRussianVoice();
  });
}

export function isAudioSupported() {
  return "speechSynthesis" in window;
}

export function speakRussian(plainText, rate = 0.9) {
  if (!isAudioSupported() || !plainText) return false;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(plainText);
  utterance.lang = "ru-RU";
  utterance.rate = rate;

  cachedRussianVoice = cachedRussianVoice || resolveRussianVoice();
  if (cachedRussianVoice) {
    utterance.voice = cachedRussianVoice;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopAudio() {
  if (isAudioSupported()) {
    window.speechSynthesis.cancel();
  }
}