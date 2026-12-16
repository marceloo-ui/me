
class Stars {
  constructor() {
    this.container = document.querySelector(".stars-container");
    if (!this.container) return;
    this.phrases = [
      "ruskian",
      "vel",
      "fefe",
      "seef",
    ];
    this.init();
  }

  init() {
    for (let i = 0; i < 80; i++) {
      this.createStar();
    }
    this.schedulePhrase();
  }

  createStar() {
    const star = document.createElement("span");
    star.className = "star";
    star.textContent = "✦";
    star.setAttribute("aria-hidden", "true");

    const size = 6 + Math.random() * 14;
    star.style.fontSize = size.toFixed(1) + "px";
    star.style.left = Math.random() * 100 + "%";
    star.style.top = Math.random() * 100 + "%";
    star.style.setProperty("--dur", (2 + Math.random() * 4).toFixed(2) + "s");
    star.style.setProperty("--delay", (-Math.random() * 6).toFixed(2) + "s");
    star.style.setProperty(
      "--max-opacity",
      (0.25 + Math.random() * 0.55).toFixed(2)
    );

    this.container.appendChild(star);
  }

  schedulePhrase() {
    const delay = 1500 + Math.random() * 3500;
    setTimeout(() => {
      this.spawnPhrase();
      this.schedulePhrase();
    }, delay);
  }

  spawnPhrase() {
    if (!this.container || !this.phrases.length) return;
    const el = document.createElement("span");
    el.className = "float-text";
    el.textContent = this.phrases[Math.floor(Math.random() * this.phrases.length)];
    el.setAttribute("aria-hidden", "true");

    const pad = 6;
    el.style.left = pad + Math.random() * 75 + "%";
    el.style.top = pad + Math.random() * 85 + "%";
    const dur = 6 + Math.random() * 5;
    el.style.setProperty("--fdur", dur.toFixed(2) + "s");
    el.style.setProperty("--fmax", (0.3 + Math.random() * 0.35).toFixed(2));

    this.container.appendChild(el);
    setTimeout(() => el.remove(), dur * 1000 + 200);
  }
}

new Stars();

// ---- visitor counter (Firebase Realtime Database) ----
// The apiKey is not a secret; access is controlled by your database rules.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDfPjPjaekeD6S67BDYbOsSXWHIi_5xgF0",
  authDomain: "visitors-b8da3.firebaseapp.com",
  databaseURL: "https://visitors-b8da3-default-rtdb.firebaseio.com",
  projectId: "visitors-b8da3",
  storageBucket: "visitors-b8da3.firebasestorage.app",
  messagingSenderId: "1090709479897",
  appId: "1:1090709479897:web:c90046e947095f856eb9c8",
};

const FIREBASE_SDK_VERSION = "13.5.0";

function localVisitorCount() {
  const STORAGE_KEY = "etti-visitors";
  const count = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) + 1;
  localStorage.setItem(STORAGE_KEY, String(count));
  return count;
}

async function initVisitorCounter() {
  const el = document.getElementById("visitor-count");
  if (!el) return;

  if (!FIREBASE_CONFIG.apiKey || !FIREBASE_CONFIG.databaseURL) {
    el.textContent = `visitors: ${localVisitorCount()}`;
    return;
  }

  el.textContent = "visitors: …";
  try {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    const [{ initializeApp }, { getDatabase, ref, get, runTransaction }] =
      await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-database.js`),
      ]);

    const db = getDatabase(initializeApp(FIREBASE_CONFIG));
    const countRef = ref(db, "visitors/count");
    const result = await runTransaction(countRef, (current) => (current || 0) + 1);
    const count = result.snapshot ? result.snapshot.val() : (await get(countRef)).val() || 0;

    el.textContent = `visitors: ${count}`;
  } catch (err) {
    console.error("Firebase visitor counter failed, using local fallback:", err);
    el.textContent = `visitors: ${localVisitorCount()}`;
  }
}
initVisitorCounter();

// ---- discord presence via Lanyard ----
// 1. Put your Discord user ID below (enable Developer Mode in Discord,
//    right-click yourself -> Copy User ID).
// 2. Join the Lanyard Discord server (https://discord.gg/lanyard) so the
//    API is allowed to read your presence. Nothing else is needed.
const DISCORD_USER_ID = "812147370221502474";

const STATUS_COLORS = {
  online: "lime",
  idle: "#ffac00",
  dnd: "red",
  offline: "#747f8d",
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function initDiscordPresence() {
  const statusEl = document.getElementById("status");
  if (!statusEl || !DISCORD_USER_ID) return;

  const nowText = document.getElementById("nowText");
  const nowLabel = document.getElementById("nowLabel");
  const art = document.getElementById("art");

  const fallbackNow = nowText ? nowText.textContent : "";
  const fallbackLabel = nowLabel ? nowLabel.textContent : "currently";
  const fallbackArt = art ? art.getAttribute("src") : "";

  async function refresh() {
    try {
      const res = await fetch(
        `https://api.lanyard.rest/v1/users/${encodeURIComponent(DISCORD_USER_ID)}`
      );
      if (!res.ok) return;
      const json = await res.json();
      if (!json.success) return;
      const data = json.data;

      const status = data.discord_status || "offline";
      document.documentElement.style.setProperty(
        "--status-color",
        STATUS_COLORS[status] || "#747f8d"
      );
      statusEl.textContent = status;

      const user = data.discord_user;
      if (user) {
        const nameEl = document.getElementById("username");
        if (nameEl) {
          nameEl.textContent = user.display_name || user.global_name || user.username;
        }
        const avatarEl = document.getElementById("userAvatar");
        if (avatarEl && user.avatar) {
          avatarEl.src = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
        }
      }

      if (data.listening_to_spotify && data.spotify) {
        if (nowText) {
          nowText.innerHTML = `<strong>${escapeHtml(data.spotify.song)}</strong> — ${escapeHtml(
            data.spotify.artist
          )}`;
        }
        if (nowLabel) nowLabel.textContent = "currently playing";
        if (art && data.spotify.album_art_url) art.src = data.spotify.album_art_url;
      } else {
        if (nowText) nowText.textContent = fallbackNow;
        if (nowLabel) nowLabel.textContent = fallbackLabel;
        if (art) art.src = fallbackArt;
      }
    } catch (err) {

    }
  }

  refresh();
  setInterval(refresh, 30000);
}
initDiscordPresence();
