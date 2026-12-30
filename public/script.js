// Each .binary-col shows one word from the .binary data-words list, written in
// binary with one bit per line. When a word has slid out, the column picks a
// random word from the list and starts a new pass at a new random speed.
const binary = document.querySelector(".binary");

if (binary) {
  const words = binary.dataset.words.split(",").map((w) => w.trim()).filter(Boolean);
  const MIN_SPEED = 26; // px per second
  const MAX_SPEED = 40;
  const showing = new Map(); // track -> word it is currently showing

  // Pick a random word, avoiding ones other columns are showing when possible.
  const pickWord = (track) => {
    const taken = new Set([...showing].filter(([t]) => t !== track).map(([, w]) => w));
    const free = words.filter((w) => !taken.has(w));
    const pool = free.length ? free : words;
    const word = pool[Math.floor(Math.random() * pool.length)];
    showing.set(track, word);
    return word;
  };

  const toBinary = (word) =>
    [...word]
      .map((ch) => ch.charCodeAt(0).toString(2).padStart(8, "0"))
      .map((byte) => [...byte].join("\n"))
      .join("\n\n");

  const startPass = (track, isFirst) => {
    track.textContent = toBinary(pickWord(track));

    const speed = MIN_SPEED + Math.random() * (MAX_SPEED - MIN_SPEED);
    const duration = (track.offsetHeight + binary.clientHeight) / speed;
    track.style.setProperty("--dur", `${duration}s`);

    // On page load the columns start from the top, staggered so they don't fall in unison.
    const delay = isFirst ? Math.random() * 0.8 : 0;
    track.style.setProperty("--delay", `${delay}s`);

    // Restart the animation with the new duration.
    track.style.animation = "none";
    void track.offsetWidth;
    track.style.animation = "";
  };

  binary.querySelectorAll(".binary-col").forEach((col) => {
    const track = document.createElement("div");
    track.className = "binary-track";
    col.append(track);

    track.addEventListener("animationend", () => startPass(track, false));
    startPass(track, true);
  });
}

// The hero tagline types a phrase, pauses, deletes it and types the next one.
// The phrases live in data attributes on .tagline in index.html:
//   data-first   always typed first
//   data-second  the second phrase is picked at random from these
//   data-phrases the pool everything after that is drawn from
const TYPE_DELAY = 60; // ms per character while typing
const TYPE_JITTER = 25; // ± ms of random variation per typed character
const HOLD_DELAY = 2000; // ms a finished phrase stays on screen
const DELETE_DELAY = 30; // ms per character while deleting
const NEXT_DELAY = 400; // ms of empty line before the next phrase

const tagline = document.querySelector(".tagline");
const typer = tagline?.querySelector(".typer");
const typerText = typer?.querySelector(".typer-text");

// With reduced motion the first phrase from the HTML just stays, like the other animations.
if (typerText && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const split = (list) => (list || "").split("|").map((p) => p.trim()).filter(Boolean);

  const first = tagline.dataset.first.trim();
  const seconds = split(tagline.dataset.second);
  const pool = [...new Set(split(tagline.dataset.phrases))].filter((p) => p !== first);

  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  const second = seconds.length ? seconds[Math.floor(Math.random() * seconds.length)] : null;

  // The first round skips the second phrase, since it was just shown.
  let queue = shuffle(pool.filter((p) => p !== second));
  let last = second;

  const nextPhrase = () => {
    if (!queue.length) {
      queue = shuffle(pool);
      // Never the same phrase twice in a row, even across a reshuffle.
      if (queue.length > 1 && queue[0] === last) {
        const j = 1 + Math.floor(Math.random() * (queue.length - 1));
        [queue[0], queue[j]] = [queue[j], queue[0]];
      }
    }
    last = queue.shift();
    return last;
  };

  // An invisible copy of each phrase (and the cursor) in the same grid cell
  // reserves the height of the longest one, so nothing below moves.
  [first, ...seconds, ...pool].forEach((phrase) => {
    const ghost = document.createElement("span");
    ghost.className = "typer-ghost";
    ghost.textContent = phrase;
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    ghost.append(cursor);
    typer.prepend(ghost);
  });

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const type = async (phrase) => {
    const chars = Array.from(phrase);
    for (let i = 1; i <= chars.length; i++) {
      typerText.textContent = chars.slice(0, i).join("");
      await wait(TYPE_DELAY + (Math.random() * 2 - 1) * TYPE_JITTER);
    }
  };

  const erase = async () => {
    const chars = Array.from(typerText.textContent);
    while (chars.length) {
      chars.pop();
      typerText.textContent = chars.join("");
      await wait(DELETE_DELAY);
    }
  };

  const run = async () => {
    let phrase = first;
    let index = 0;
    for (;;) {
      await type(phrase);
      await wait(HOLD_DELAY);
      await erase();
      await wait(NEXT_DELAY);
      index++;
      phrase = index === 1 && second ? second : nextPhrase();
      if (!phrase) phrase = first; // Only possible if the pool is empty.
    }
  };

  // Start with an empty line and begin typing once the hero intro has finished.
  typerText.textContent = "";

  const intro = [...document.querySelectorAll(".hero > *")]
    .flatMap((el) => (el.getAnimations ? el.getAnimations() : []))
    .filter((a) => a.animationName === "hero-in");

  Promise.all(intro.map((a) => a.finished))
    .catch(() => {})
    .then(run);
}

// Switch between dark (the default) and light, and remember the choice.
// theme.js applies the saved theme on load, before the page draws.
const themeToggle = document.querySelector(".theme-toggle");

if (themeToggle) {
  const root = document.documentElement;
  const isLight = () => root.dataset.theme === "light";

  const updateLabel = () => {
    themeToggle.setAttribute("aria-label", `Switch to ${isLight() ? "dark" : "light"} mode`);
  };

  const glitch = document.querySelector(".tv-glitch");

  // Easter egg: the screen twitches like an old TV as the theme changes.
  const playGlitch = () => {
    if (!glitch || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Restart the animation if the button is clicked again mid-glitch.
    root.classList.remove("glitching");
    void root.offsetWidth;
    root.classList.add("glitching");
  };

  glitch?.addEventListener("animationend", (event) => {
    if (event.target === glitch && event.pseudoElement === "") {
      root.classList.remove("glitching");
    }
  });

  themeToggle.addEventListener("click", () => {
    playGlitch();

    if (isLight()) {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = "light";
    }

    try {
      localStorage.setItem("theme", isLight() ? "light" : "dark");
    } catch {
      // Storage can be blocked; the switch still works for this visit.
    }

    updateLabel();
  });

  updateLabel();
}

// Keep the footer year current.
const year = document.querySelector(".year");

if (year) {
  year.textContent = new Date().getFullYear();
}
