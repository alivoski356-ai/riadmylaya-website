/* ==========================================================================
   Riad Mylaya - Ambient Background Music Player
   --------------------------------------------------------------------------
   Features:
     1. Floating toggle button (speaker icon) — bottom-left corner
     2. Music does NOT autoplay (respects browser policies)
     3. Starts at low volume (~25%) with a gentle fade-in
     4. Remembers user preference via localStorage
     5. Multi-language tooltip (FR / EN / ES)
     6. Fully responsive & mobile-friendly
   --------------------------------------------------------------------------
   INTEGRATION: add this before </body> on every page:
     <script src="/ambient-music.js" defer></script>

   AUDIO FILE: place your MP3 at /assets/audio/ambient-riad.mp3
   or change AUDIO_SRC below.

   RECOMMENDED FREE TRACKS (Pixabay — no copyright):
     • "Medina Lights – Soft Oud & Kanun" by djovan (1:29)
       https://pixabay.com/music/search/medina%20lights%20oud/
     • "Night in Marrakech – Oud & Percussions Soft" by djovan (2:50)
       https://pixabay.com/music/search/night%20marrakech%20oud/
   ========================================================================== */

(function () {
  "use strict";

  // ==================== CONFIGURATION ====================
  var CONFIG = {
    AUDIO_SRC: "/assets/audio/ambient-riad.mp3",
    MAX_VOLUME: 0.25,          // 25 % — soft & discreet
    FADE_DURATION: 2000,       // ms for fade-in / fade-out
    FADE_STEPS: 40,            // smoothness of the fade
    STORAGE_KEY: "rm_ambient_pref",  // localStorage key
    BUTTON_POSITION: "left"    // "left" or "right"
  };
  // ========================================================

  var I18N = {
    fr: { play: "Activer la musique d'ambiance", pause: "Couper la musique d'ambiance" },
    en: { play: "Enable ambient music", pause: "Mute ambient music" },
    es: { play: "Activar música ambiental", pause: "Silenciar música ambiental" }
  };

  // ---- Language detection (same logic as common-ui.js) ----
  function detectLang() {
    var path = window.location.pathname || "";
    if (path.indexOf("/en") === 0) return "en";
    if (path.indexOf("/es") === 0) return "es";
    var htmlLang = (document.documentElement.lang || "").toLowerCase();
    if (htmlLang.indexOf("en") === 0) return "en";
    if (htmlLang.indexOf("es") === 0) return "es";
    return "fr";
  }

  // ---- State ----
  var audio = null;
  var isPlaying = false;
  var fadeTimer = null;
  var btn = null;
  var lang = detectLang();
  var t = I18N[lang] || I18N.fr;

  // ---- Preference persistence ----
  function getPref() {
    try { return localStorage.getItem(CONFIG.STORAGE_KEY); } catch (e) { return null; }
  }
  function setPref(val) {
    try { localStorage.setItem(CONFIG.STORAGE_KEY, val); } catch (e) { /* noop */ }
  }

  // ---- Create <audio> lazily ----
  function getAudio() {
    if (audio) return audio;
    audio = new Audio(CONFIG.AUDIO_SRC);
    audio.loop = true;
    audio.volume = 0;
    audio.preload = "none";
    return audio;
  }

  // ---- Fade helpers ----
  function fadeIn() {
    clearInterval(fadeTimer);
    var a = getAudio();
    var step = CONFIG.MAX_VOLUME / CONFIG.FADE_STEPS;
    var interval = CONFIG.FADE_DURATION / CONFIG.FADE_STEPS;
    a.volume = 0;
    fadeTimer = setInterval(function () {
      var next = a.volume + step;
      if (next >= CONFIG.MAX_VOLUME) {
        a.volume = CONFIG.MAX_VOLUME;
        clearInterval(fadeTimer);
      } else {
        a.volume = next;
      }
    }, interval);
  }

  function fadeOut(cb) {
    clearInterval(fadeTimer);
    var a = getAudio();
    var step = a.volume / CONFIG.FADE_STEPS;
    var interval = CONFIG.FADE_DURATION / CONFIG.FADE_STEPS;
    if (step === 0) { if (cb) cb(); return; }
    fadeTimer = setInterval(function () {
      var next = a.volume - step;
      if (next <= 0.001) {
        a.volume = 0;
        clearInterval(fadeTimer);
        if (cb) cb();
      } else {
        a.volume = next;
      }
    }, interval);
  }

  // ---- Play / Pause ----
  function play() {
    var a = getAudio();
    var promise = a.play();
    if (promise && promise.catch) {
      promise.catch(function () { /* browser blocked — silently ignore */ });
    }
    fadeIn();
    isPlaying = true;
    setPref("on");
    updateButton();
  }

  function pause() {
    fadeOut(function () {
      var a = getAudio();
      a.pause();
    });
    isPlaying = false;
    setPref("off");
    updateButton();
  }

  function toggle() {
    if (isPlaying) { pause(); } else { play(); }
  }

  // ---- SVG icons ----
  var ICON_ON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

  var ICON_OFF = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

  // ---- Inject styles ----
  function injectStyles() {
    if (document.getElementById("rm-ambient-style")) return;
    var side = CONFIG.BUTTON_POSITION === "right" ? "right" : "left";
    var css = [
      ".rm-ambient-btn{",
      "  position:fixed;bottom:20px;" + side + ":20px;z-index:9998;",
      "  width:48px;height:48px;border-radius:50%;border:none;cursor:pointer;",
      "  background:rgba(201,151,82,0.9);color:#fff;",
      "  display:flex;align-items:center;justify-content:center;",
      "  box-shadow:0 3px 12px rgba(0,0,0,0.25);",
      "  transition:transform 0.3s,background 0.3s,box-shadow 0.3s;",
      "  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);",
      "  outline:none;padding:0;",
      "}",
      ".rm-ambient-btn:hover{",
      "  transform:scale(1.1);",
      "  background:rgba(176,127,56,0.95);",
      "  box-shadow:0 5px 18px rgba(0,0,0,0.35);",
      "}",
      ".rm-ambient-btn:active{transform:scale(0.95);}",
      ".rm-ambient-btn[aria-pressed='false']{",
      "  animation:rmAmbientPulse 3s ease-in-out infinite;",
      "}",
      ".rm-ambient-btn[aria-pressed='true']{animation:none;}",
      "@keyframes rmAmbientPulse{",
      "  0%,100%{box-shadow:0 3px 12px rgba(0,0,0,0.25);}",
      "  50%{box-shadow:0 3px 20px rgba(201,151,82,0.6);}",
      "}",
      ".rm-ambient-btn .rm-ambient-tooltip{",
      "  position:absolute;bottom:calc(100% + 8px);" + side + ":0;",
      "  background:#2a2a2a;color:#fff;padding:6px 12px;border-radius:6px;",
      "  font-size:12px;white-space:nowrap;pointer-events:none;",
      "  opacity:0;transition:opacity 0.25s;font-family:inherit;",
      "}",
      ".rm-ambient-btn:hover .rm-ambient-tooltip{opacity:0.95;}",
      /* On mobile — shift above WhatsApp button if present */
      "@media(max-width:991px){",
      "  .rm-ambient-btn{bottom:90px;width:44px;height:44px;}",
      "}"
    ].join("\n");
    var s = document.createElement("style");
    s.id = "rm-ambient-style";
    s.appendChild(document.createTextNode(css));
    document.head.appendChild(s);
  }

  // ---- Build button ----
  function createButton() {
    btn = document.createElement("button");
    btn.className = "rm-ambient-btn";
    btn.setAttribute("type", "button");
    btn.setAttribute("aria-label", t.play);
    btn.setAttribute("aria-pressed", "false");
    btn.title = t.play;

    var tooltip = document.createElement("span");
    tooltip.className = "rm-ambient-tooltip";
    tooltip.textContent = t.play;
    btn.appendChild(tooltip);

    updateButton();

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      toggle();
    });

    document.body.appendChild(btn);
  }

  function updateButton() {
    if (!btn) return;
    var tooltip = btn.querySelector(".rm-ambient-tooltip");
    if (isPlaying) {
      btn.innerHTML = ICON_ON;
      btn.setAttribute("aria-pressed", "true");
      btn.setAttribute("aria-label", t.pause);
      btn.title = t.pause;
    } else {
      btn.innerHTML = ICON_OFF;
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", t.play);
      btn.title = t.play;
    }
    // Re-add tooltip after innerHTML replacement
    if (!btn.querySelector(".rm-ambient-tooltip")) {
      var tip = document.createElement("span");
      tip.className = "rm-ambient-tooltip";
      tip.textContent = isPlaying ? t.pause : t.play;
      btn.appendChild(tip);
    } else {
      tooltip.textContent = isPlaying ? t.pause : t.play;
    }
  }

  // ---- Init ----
  function init() {
    injectStyles();
    createButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
