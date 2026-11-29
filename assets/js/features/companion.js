// Companion (default "Sara"): mood from today's real progress, lines per personality,
// optional custom images per mood stored ONLY on this device (IndexedDB), never uploaded.
import { $, escapeHtml } from "../core/dom.js";
import { state, save, todayKey } from "../core/state.js";
import { onShow } from "../core/router.js";
import { toast } from "../ui/toast.js";

export const MOODS = ["radiant", "happy", "content", "neutral", "worried", "sleepy"];
const MOOD_LABEL = { radiant: "Radiant", happy: "Happy", content: "Content", neutral: "Waiting for you", worried: "A little worried", sleepy: "Sleepy" };

const LINES = {
  warm: {
    radiant: ["Look at you. This is exactly the day you wanted. I'm so proud.", "Everything on time today. You make this look easy."],
    happy: ["You're doing really well today. Keep the rhythm.", "That's another one done. I'm smiling over here."],
    content: ["Good, steady progress. One more step and we're golden.", "Calm and on track. I like this version of today."],
    neutral: ["I'm here. What's the first small thing we start with?", "Nothing done yet, and that's fine. Pick one tiny step."],
    worried: ["Hey, the day's slipping a bit. Five minutes on the first task?", "I'm a little worried. Let's do one small thing together, now."],
    sleepy: ["It's late. The best thing for tomorrow is sleep tonight.", "Phone in the hallway, lights out. I'll be here in the morning."]
  },
  tease: {
    radiant: ["W-well... I guess you were amazing today. Don't let it go to your head.", "All on time? Who are you and what did you do with my lazy one?"],
    happy: ["Not bad. Not bad at all. Keep going, okay?", "Hmph, you're actually doing it. I'm... a little impressed."],
    content: ["Decent. I expected more, but decent.", "You're on track. Don't make me say it twice."],
    neutral: ["Staring at your phone again? Start the first task. Now.", "Zero done so far. I'm waiting, you know."],
    worried: ["You promised me a good day. Was that a lie? Five minutes, go.", "Doom-scrolling again? Put it down and do one thing for me."],
    sleepy: ["Go to sleep, idiot. Tomorrow-you needs you.", "If you're still scrolling at this hour I'm going to be mad."]
  },
  calm: {
    radiant: ["The work is done. Rest in it.", "Today you were the person you meant to be."],
    happy: ["Step by step, the path appears.", "Good. Keep walking."],
    content: ["Steady water carves stone.", "Enough for now is enough."],
    neutral: ["Begin with the smallest thing.", "The day is still open."],
    worried: ["Notice where the time went. Then return.", "One breath. One task. Start."],
    sleepy: ["Night is for rest. Let the day go.", "Sleep is also practice."]
  },
  coach: {
    radiant: ["Every target hit, on time. That's the standard. Repeat it tomorrow.", "Clean day. This is what progress looks like in data."],
    happy: ["Good pace. Don't coast; finish the next one.", "Ahead of yesterday. Keep the gap."],
    content: ["Acceptable. Close one more item before you stop.", "On track, not ahead. Push one more block."],
    neutral: ["No wins logged yet. First task, 25 minutes, start now.", "Plans don't count. Done counts. Go."],
    worried: ["You're behind. No excuses; one block, right now.", "The data says drift. Prove it wrong in the next 25 minutes."],
    sleepy: ["Sleep is part of the plan. Phone away, lights out.", "Late scrolling costs tomorrow's first block. Bed."]
  }
};

export const PERSONALITIES = { warm: "Warm & encouraging", tease: "Teasing (tsundere)", calm: "Calm & wise", coach: "Strict coach" };

// ---------- device-only image store (IndexedDB) ----------
const DB = "carl-companion", STORE = "images";
function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(out?.result);
    tx.onerror = () => reject(tx.error);
  });
}
const putImage = (mood, blob) => idb("readwrite", (s) => s.put(blob, mood));
const delImage = (mood) => idb("readwrite", (s) => s.delete(mood));
const getImage = (mood) => idb("readonly", (s) => s.get(mood));

const urls = {}; // mood -> object URL for custom images
async function loadCustom() {
  for (const m of MOODS) {
    if (urls[m]) { URL.revokeObjectURL(urls[m]); delete urls[m]; }
    try {
      const blob = await getImage(m);
      if (blob) urls[m] = URL.createObjectURL(blob);
    } catch { /* IndexedDB unavailable: defaults only */ }
  }
}
const imageFor = (mood) => urls[mood] || urls.neutral || `assets/companion/sara-${mood}.svg`;

// ---------- mood ----------
function cfg() {
  if (!state.companion) state.companion = { name: "Sara", personality: "warm" };
  return state.companion;
}

/** Score today's progress 0–100 from what the app knows; pick a mood. */
export function computeMood(ctx = {}) {
  const now = new Date();
  const h = now.getHours();
  const wins = state.wins.byDay[todayKey()] || 0;
  const plan = ctx.plan;
  const total = plan?.items?.length || 0;
  const done = plan?.items?.filter((i) => i.done).length || 0;
  if (h >= 23 || h < 5) return "sleepy";
  let score = 0;
  if (total) score += (done / total) * 60;
  score += Math.min(wins, 4) * 10;
  // Expectation rises through the day: nothing done by afternoon is a worry.
  const expected = h < 10 ? 5 : h < 14 ? 25 : h < 19 ? 45 : 60;
  const ratio = score / expected;
  if (score >= 85 || (total && done === total)) return "radiant";
  if (ratio >= 1.3) return "happy";
  if (ratio >= 0.9) return "content";
  if (score === 0 && h < 12) return "neutral";
  if (ratio >= 0.5) return "neutral";
  return "worried";
}

let lastMood = null, lineIdx = 0, ctxCache = {};
export function renderCompanion(ctx = ctxCache) {
  ctxCache = ctx;
  const c = cfg();
  const mood = computeMood(ctx);
  if (mood !== lastMood) lineIdx = Math.floor(Math.random() * 2);
  lastMood = mood;
  const lines = (LINES[c.personality] || LINES.warm)[mood];
  $("companionImg").src = imageFor(mood);
  $("companionImg").alt = `${c.name}, ${MOOD_LABEL[mood].toLowerCase()}`;
  $("companionName").textContent = c.name;
  $("companionMood").textContent = MOOD_LABEL[mood];
  $("companionLine").textContent = lines[lineIdx % lines.length];
  $("companionCard").dataset.mood = mood;
}

// ---------- settings ----------
function renderSettings() {
  const c = cfg();
  $("companionNameInput").value = c.name;
  $("companionPersonality").value = c.personality;
  $("companionUploads").innerHTML = MOODS.map((m) => `
    <div class="upload-cell">
      <img src="${escapeHtml(imageFor(m))}" alt="${m}">
      <span>${MOOD_LABEL[m]}</span>
      <label class="btn btn-sm btn-secondary">Choose<input type="file" accept="image/*" data-mood="${m}" hidden></label>
      ${urls[m] ? `<button class="btn btn-sm btn-quiet" type="button" data-reset="${m}">Reset</button>` : ""}
    </div>`).join("");
}

export function initCompanion() {
  cfg();
  $("companionPersonality").innerHTML = Object.entries(PERSONALITIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  loadCustom().then(() => renderCompanion());

  $("companionCard").addEventListener("click", () => { lineIdx++; renderCompanion(); });
  window.addEventListener("carl:win", () => renderCompanion());
  setInterval(() => renderCompanion(), 10 * 60000);

  $("companionNameInput").addEventListener("input", () => { cfg().name = $("companionNameInput").value.trim() || "Sara"; save(); renderCompanion(); });
  $("companionPersonality").addEventListener("change", () => { cfg().personality = $("companionPersonality").value; save(); lineIdx = 0; renderCompanion(); });
  $("companionUploads").addEventListener("change", async (e) => {
    const input = e.target.closest("input[type=file]");
    const file = input?.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast("That image is over 8 MB. Pick a smaller one.", "error"); return; }
    try {
      await putImage(input.dataset.mood, file);
      await loadCustom();
      renderSettings(); renderCompanion();
      toast("Saved on this device only.", "success");
    } catch { toast("Couldn't save the image on this device.", "error"); }
  });
  $("companionUploads").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-reset]");
    if (!b) return;
    await delImage(b.dataset.reset).catch(() => {});
    await loadCustom();
    renderSettings(); renderCompanion();
  });
  onShow("settings", renderSettings);
}
