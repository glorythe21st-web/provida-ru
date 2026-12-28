# Provida

An offline-first, zero-build Progressive Web App (PWA) for structured Russian language learning over a 12-week curriculum.

**Live App:** [https://glorythe21st-web.github.io/provida-ru/](https://glorythe21st-web.github.io/provida-ru/)

## Features

* **Cultural Home Feed:** A distraction-free landing page with continuously auto-scrolling cards covering Russian food, culture, traditions, etiquette, and quick facts (pauses on hover or hold).
* **Proficiency Onboarding:** First-time learners choose a starting point (Complete Beginner, Knows Cyrillic, or Academic / Review) and jump straight into Week 1, Week 3, or Week 9. Returning users see a **Continue Learning** button tied to their saved week and streak.
* **Learn Hub (`dashboard.js`):** Central overview for navigating weeks and tracking progress.
* **Cyrillic View:** Dedicated alphabet reference that automatically hides on weeks without Cyrillic items.
* **Spaced Repetition Flashcards:** Stressed Russian vocabulary cards with a 4-point SRS rating system.
* **Pattern Builder:** Interactive fill-in-the-slot sentence practice.
* **Clickable Reader:** Tap any word in a passage for inline inspection and audio practice.
* **Dictionary:** Searchable 12-week English/Russian dictionary.
* **Global Controls:** Toggle vowel stress marks (`Stress: ON/OFF`), switch between **Light** and **Dark** mode (saved locally), and track daily streaks.
* **Offline Ready:** Service Worker (`sw.js`) caches the app shell and lesson data for reliable offline study on mobile and desktop.
* **Local Profiles:** Create a browser-local profile and sign in with a locally generated confirmation code.

## Privacy and Saved Data

Provida stores study progress and preferences in this browser's local storage (`provida_state_v1`), including reviewed-card history, completed activities, streak, theme, stress-mark, and audio settings. Local profiles are stored separately in (`provida_accounts_v1`). No profile or study data is sent to a server. The service worker separately caches the app shell and lesson files for offline use.

Account creation asks for a first name and email; sign-in asks for email only. The six-digit code is generated and displayed locally. It is not emailed and does not prove control of the address. This is a local profile convenience, not secure authentication: anyone using this browser can create or access a profile for an arbitrary email. The active profile is held only in memory; local profile records remain in browser storage until site data is cleared. Pronunciation uses the browser's speech-synthesis feature, whose voice processing depends on the browser and operating system.

Use **Learn → Reset Progress** to clear reviewed-card history, completed activities, and the streak. This keeps display and audio preferences and does not clear local profiles. To erase the profiles, preferences, and offline app cache too, clear this site's stored data in your browser. You can also sign out from the account dialog. Exported JSON backups contain your saved progress; keep them private. The static hosting provider may process ordinary request metadata under its own privacy policy.

## Tech Stack

* Vanilla HTML5, CSS3 (custom properties for theming), and ES Modules JavaScript
* Zero build step and zero external runtime dependencies
* Web App Manifest (`manifest.webmanifest`) + Service Worker (`sw.js`)
* Deployed via GitHub Pages using relative `./` paths

## Project Structure

```text
provida-ru/
├── index.html
├── manifest.webmanifest
├── sw.js
├── assets/
│   ├── favicon.svg
│   └── icons/
│       ├── icon-192.png
│       └── icon-512.png
├── css/
│   ├── tokens.css
│   ├── layout.css
│   └── components.css
├── data/
│   ├── manifest.json
│   └── week-01.json ... week-12.json
└── js/
    ├── app.js
    ├── auth.js
    ├── audio.js
    ├── config.js
    ├── loader.js
    ├── srs.js
    ├── state.js
    └── views/
        ├── builder.js
        ├── cyrillic.js
        ├── dashboard.js
        ├── dictionary.js
        ├── flashcards.js
        ├── home.js
        └── reader.js
```

## Run Locally

Because ES Modules and Service Workers require HTTP, serve the folder locally with Python:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Install as a Mobile App

* **Android (Chrome):** Open the live link, tap the three-dot menu, and select **Add to Home screen** or **Install app**.
* **iPhone (Safari):** Open the live link in Safari, tap **Share**, and select **Add to Home Screen**.