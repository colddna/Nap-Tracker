/* ==========================================================
   Little Gunner Tracking Site — main.js
   ========================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initPageTransitions();
  initTreats();
  initTyping();
  initNapTracker();
  initContactForm();
  fetchChihuahua();
  initSecretPage();
});

/* ---------- Secret page: a new HTTP status dog on every refresh ---------- */

// Each refresh shows a random code from this list (no repeats until all 30 show).
// Titles are kept here too: http.dog sends no CORS header, so browsers may
// block fetch() from reading its JSON — the page still works if that happens.
// Each entry: [code, title, alt text describing that code's photo]
const STATUS_CODES = [
  [100, "Continue", "A tricolor border collie sits in an autumn park holding a blue ball toy on a rope in its mouth."],
  [101, "Switching Protocols", "A dachshund in a hot dog costume, topped with red felt ketchup, looks up at a string of sausages on a sidewalk."],
  [200, "OK", "A smiling yellow Labrador puppy with its tongue out, against a blurry green background."],
  [201, "Created", "Three newborn husky puppies, one black and white and two cream, asleep side by side on a beige blanket."],
  [202, "Accepted", "A ginger cat snuggles against a sleeping German shepherd, both lying on a white floor."],
  [204, "No Content", "A yellow Labrador in a kitchen holds an empty steel food bowl in its mouth."],
  [206, "Partial Content", "A thin tan dog with large upright ears stands on a tiled walkway in front of a market stall."],
  [301, "Moved Permanently", "A golden dog lies stretched out on a sandy beach, panting happily, with the sea and hills behind it."],
  [302, "Found", "A tan dog with a chain collar carries a plastic pack of hot dogs in its mouth on a grassy lawn."],
  [304, "Not Modified", "Two fluffy brown dogs lie tangled together on dusty ground, one resting its head on the other."],
  [307, "Temporary Redirect", "A brindle dog naps in a children's sandbox surrounded by colorful plastic toys."],
  [308, "Permanent Redirect", "A reddish-brown Vizsla lies on a white sand beach under a wooden shade frame, with palm trees behind."],
  [400, "Bad Request", "A black dog stands on the very peak of a house roof against a clear blue sky."],
  [401, "Unauthorized", "A tiny cream long-haired chihuahua stands on top of a large black and tan dog lying on its back in the grass."],
  [402, "Payment Required", "A Rottweiler looks eagerly at a strip of dried meat treat held up in front of it."],
  [403, "Forbidden", "A fluffy white dog sits on the grass beside a sign forbidding dogs from pooping there."],
  [404, "Not Found", "A golden retriever stands over a freshly dug patch of dirt in a green lawn."],
  [405, "Method Not Allowed", "A small Jack Russell terrier sits inside a frying pan on a kitchen stove, next to oil, an onion and a pepper mill."],
  [408, "Request Timeout", "A Rottweiler sleeps with its chin resting on a wooden beam under a table."],
  [409, "Conflict", "A white dog and a golden retriever play-fight on a garden lawn, mouths open."],
  [410, "Gone", "A dog's nose peeks out from under a striped knitted blanket."],
  [418, "I'm a teapot", "A small black and tan Brussels griffon puppy rests a paw on a brown clay teapot."],
  [422, "Unprocessable Entity", "A black chihuahua in the grass watches a red and black butterfly flutter near its face."],
  [429, "Too Many Requests", "A huge crowded pack of tricolor foxhounds fills a field, with people standing behind them."],
  [451, "Unavailable For Legal Reasons", "A black and tan dog peeks over the top of a wooden fence in front of a house."],
  [500, "Internal Server Error", "A small dog in a red knit sweater on a leash stumbles nose-first into the grass beside a wooden post."],
  [501, "Not Implemented", "A grey Weimaraner lies on a bed covered in shredded toilet paper, looking pleased with itself."],
  [502, "Bad Gateway", "A brown puppy bites at a chain-link fence with its mouth wide open."],
  [503, "Service Unavailable", "A chihuahua sprawls on its back on a couch with its legs in the air and its tongue sticking out, fast asleep."],
  [504, "Gateway Timeout", "A Dogue de Bordeaux puppy sleeps with its head on a stack of books on a blue blanket."],
];

const SECRET_DECK_KEY = "gunnerSecretDeck";

// Shuffle a copy of an array (Fisher–Yates)
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Deal codes in a random order, like a shuffled deck: every code shows once
// before any repeats, then the deck is reshuffled. Returns { index, position }.
function nextStatusIndex() {
  const allIndexes = STATUS_CODES.map((_, i) => i);
  let deck = null;

  try {
    deck = JSON.parse(localStorage.getItem(SECRET_DECK_KEY));
  } catch {
    /* storage unavailable or corrupt */
  }

  // Only trust a saved deck that's fully intact: right length, every entry a
  // real index into STATUS_CODES, and a position inside the deck
  const valid =
    deck &&
    Array.isArray(deck.order) &&
    deck.order.length === STATUS_CODES.length &&
    deck.order.every((i) => Number.isInteger(i) && i >= 0 && i < STATUS_CODES.length) &&
    Number.isInteger(deck.pos) &&
    deck.pos >= 0 &&
    deck.pos < deck.order.length;

  if (!valid) {
    deck = { order: shuffled(allIndexes), pos: 0 };
  } else {
    deck.pos += 1;
    if (deck.pos >= deck.order.length) {
      // Deck finished: reshuffle, avoiding a repeat of the last code shown
      const last = deck.order[deck.order.length - 1];
      let order = shuffled(allIndexes);
      if (order[0] === last) order.push(order.shift());
      deck = { order, pos: 0 };
    }
  }

  let saved = true;
  try {
    localStorage.setItem(SECRET_DECK_KEY, JSON.stringify(deck));
  } catch {
    saved = false; // storage unavailable — each visit just picks a random code
  }
  return { index: deck.order[deck.pos], position: deck.pos, saved };
}

/* ---------- API helpers: shared error handling ---------- */

const API_ERROR_MESSAGE = "Something went wrong, come back later or refresh.";

// Fetch JSON, treating bad statuses and slow responses (10s) as errors
async function fetchJSON(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

// Show the friendly error message in a status element
function showApiError(el) {
  if (!el) return;
  el.textContent = API_ERROR_MESSAGE;
  el.classList.add("api-error");
  el.hidden = false;
}

async function initSecretPage() {
  const codeEl = document.getElementById("secret-code");
  if (!codeEl) return; // only the secret page has this
  const titleEl = document.getElementById("secret-title");
  const img = document.getElementById("secret-dog");
  const countEl = document.getElementById("secret-count");
  const errorEl = document.getElementById("secret-error");

  const { index, position, saved } = nextStatusIndex();
  const [code, fallbackTitle, description] = STATUS_CODES[index];

  let title = fallbackTitle;
  let imageUrl = `https://http.dog/${code}.jpg`;

  // http.dog blocks browser reads (no CORS header), so a failure here is
  // expected and quietly falls back to the built-in data
  try {
    const data = await fetchJSON(`https://http.dog/${code}.json`);
    console.log("http.dog response:", data);
    title = data.title || title;
    imageUrl = data.image?.jpg || imageUrl;
  } catch (err) {
    console.warn("http.dog fetch blocked or failed, using built-in data:", err);
  }

  codeEl.textContent = code;
  titleEl.textContent = title;

  // The photo is what visitors came for — if it can't load, say so
  img.addEventListener("error", () => {
    console.error("http.dog image failed to load:", imageUrl);
    img.hidden = true;
    showApiError(errorEl);
  });
  img.src = imageUrl;
  // Describe the photo, plus the caption printed under it
  img.alt = `${description} Captioned "${code} ${title}".`;
  img.hidden = false;
  // Without storage the deck can't be tracked, so don't show a count that never moves
  countEl.textContent = saved
    ? `Dog ${position + 1} of ${STATUS_CODES.length} — refresh for a new one`
    : "Refresh for a new dog";
}

/* ---------- Dog API: fetch Chihuahua breed info ---------- */

// Dog API v2 (https://dogapi.dog/docs/api-v2) — allows browser requests (CORS)
const CHIHUAHUA_URL =
  "https://dogapi.dog/api/v2/breeds/092dae18-86f4-4b41-a3f8-f57fab2f6f2c";

async function fetchChihuahua() {
  const container = document.getElementById("breed-list");
  if (!container) return; // only the breed info page shows this data
  const status = document.getElementById("breed-status");

  try {
    const data = await fetchJSON(CHIHUAHUA_URL);
    console.log("Chihuahua API response:", data);
    if (!data?.data?.attributes) {
      throw new Error("Unexpected response shape from Dog API");
    }

    // The API returns one breed object, so wrap it in an array to use .map()
    const Facts = [data.data].map(({ attributes }) => ({
      breed: attributes.name,
      temperament: attributes.traits.temperament,
      origin: attributes.origin.country,
      lifespan: `${attributes.life.min}–${attributes.life.max} years`,
      // Size as a weight range covering both males and females
      size: weightRange(attributes.male_weight, attributes.female_weight),
    }));
    console.log("Facts:", Facts);

    renderBreeds(Facts, container);
    if (status) status.hidden = true;
  } catch (err) {
    console.error("Chihuahua API request failed:", err);
    showApiError(status);
  }
}

// Combine male and female weight ranges into one "min–max kg" string
function weightRange(male, female) {
  const ranges = [male, female].filter(
    (r) => r && Number.isFinite(r.min) && Number.isFinite(r.max)
  );
  if (!ranges.length) return "Unknown";
  const min = Math.min(...ranges.map((r) => r.min));
  const max = Math.max(...ranges.map((r) => r.max));
  return `${min}–${max} kg`;
}

// Render each breed as a list item showing its temperament, origin, lifespan and size
function renderBreeds(facts, container) {
  container.innerHTML = "";

  facts.forEach((fact) => {
    const item = document.createElement("li");
    item.className = "breed-card";

    const name = document.createElement("h2"); // page h1 -> card h2 (no skipped level)
    name.className = "breed-name";
    name.textContent = fact.breed;

    const details = document.createElement("dl");
    details.className = "breed-details";

    const rows = [
      ["Temperament", fact.temperament.join(", ")],
      ["Origin", fact.origin],
      ["Lifespan", fact.lifespan],
      ["Weight", fact.size],
    ];

    rows.forEach(([label, value]) => {
      const term = document.createElement("dt");
      term.textContent = label;
      const desc = document.createElement("dd");
      desc.textContent = value;
      details.append(term, desc);
    });

    item.append(name, details);
    container.append(item);
  });
}

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Page transition: paw prints trot across the screen ---------- */

const PAW_SVG = `
  <svg class="paw-print" viewBox="0 0 64 64" aria-hidden="true">
    <ellipse cx="32" cy="44" rx="15" ry="12"/>
    <ellipse cx="13" cy="27" rx="6" ry="8"/>
    <ellipse cx="25" cy="16" rx="6" ry="8"/>
    <ellipse cx="39" cy="16" rx="6" ry="8"/>
    <ellipse cx="51" cy="27" rx="6" ry="8"/>
  </svg>`;

function initPageTransitions() {
  const STEPS = 7;
  const STEP_DELAY = 80; // ms between paw prints

  const overlay = document.createElement("div");
  overlay.className = "paw-overlay";
  overlay.setAttribute("aria-hidden", "true");

  for (let i = 0; i < STEPS; i++) {
    overlay.insertAdjacentHTML("beforeend", PAW_SVG);
    const paw = overlay.lastElementChild;
    // Walk left-to-right, alternating left/right feet
    paw.style.left = `${8 + i * (84 / (STEPS - 1))}%`;
    paw.style.top = `${i % 2 === 0 ? 44 : 56}%`;
    paw.style.animationDelay = `${i * STEP_DELAY}ms`;
  }

  document.body.append(overlay);

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;

    // Let the browser handle new tabs, modified clicks, and external/anchor links
    const url = new URL(link.href, window.location.href);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ||
      link.target === "_blank" ||
      url.origin !== window.location.origin ||
      !url.pathname.endsWith(".html") ||
      prefersReducedMotion()
    ) {
      return;
    }

    if (url.pathname === window.location.pathname) {
      // Same page with a #section or ?query: let the browser scroll/navigate
      if (url.hash || url.search !== window.location.search) return;
      // Exactly this page — no need to go anywhere
      e.preventDefault();
      return;
    }

    e.preventDefault();
    overlay.classList.add("active");
    setTimeout(() => {
      window.location.href = url.href;
    }, STEPS * STEP_DELAY + 250);
  });

  // When returning with the Back button, the page may be restored mid-transition
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) overlay.classList.remove("active");
  });
}

/* ---------- Dog treat: click to crumble ---------- */

const TREAT_STORAGE_KEY = "gunnerTreatsEaten";

// Storage can be blocked (private mode, some file:// setups) — fall back to
// an in-memory count so the treat keeps working either way.
let treatCountFallback = 0;

const toCount = (value) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// window.name belongs to the browser tab and survives navigating between
// pages, even when pages are opened from disk (file://) and some browsers
// give every file its own separate localStorage.
function readTabState() {
  try {
    const state = JSON.parse(window.name || "{}");
    return state && typeof state === "object" ? state : {};
  } catch {
    return {};
  }
}

function getTreatCount() {
  let stored = 0;
  try {
    stored = toCount(localStorage.getItem(TREAT_STORAGE_KEY));
  } catch {
    /* storage unavailable */
  }
  const fromTab = toCount(readTabState()[TREAT_STORAGE_KEY]);
  // Use whichever source has the latest (highest) total
  return Math.max(stored, fromTab, treatCountFallback);
}

function setTreatCount(n) {
  treatCountFallback = n;
  window.name = JSON.stringify({ ...readTabState(), [TREAT_STORAGE_KEY]: n });
  try {
    localStorage.setItem(TREAT_STORAGE_KEY, String(n));
  } catch {
    /* storage unavailable — the tab copy still carries the count */
  }
}

function renderTreatCount(n) {
  document.querySelectorAll("[data-treat-count]").forEach((el) => {
    el.textContent = n;
  });
}

function initTreats() {
  const treats = document.querySelectorAll(".treat");
  if (!treats.length) return;

  // Add a persistent counter under each treat and show the saved total
  treats.forEach((treat) => {
    const counter = document.createElement("p");
    counter.className = "treat-count";
    counter.innerHTML = 'Treats given: <strong data-treat-count>0</strong>';
    treat.parentElement.append(counter);
  });
  // Sync every copy to the highest known total, so a page whose own storage
  // was behind catches up as soon as you land on it
  const startCount = getTreatCount();
  setTreatCount(startCount);
  renderTreatCount(startCount);

  // Keep the count in sync if another tab gives Gunner a treat
  window.addEventListener("storage", (e) => {
    if (e.key === TREAT_STORAGE_KEY) renderTreatCount(getTreatCount());
  });

  // Refresh the count when the page is restored with the Back button
  window.addEventListener("pageshow", () => renderTreatCount(getTreatCount()));

  const lines = [
    "Crunch! Gunner approves.",
    "Gone in one bite.",
    "Gunner demands another.",
    "Very good boy.",
    "Nom nom nom.",
  ];

  treats.forEach((treat) => {
    const msg = treat.parentElement.querySelector(".treat-msg");

    treat.addEventListener("click", () => {
      // aria-disabled (not .disabled) keeps keyboard focus on the button
      if (treat.getAttribute("aria-disabled") === "true") return;
      treat.setAttribute("aria-disabled", "true");

      const eaten = getTreatCount() + 1;
      setTreatCount(eaten);
      renderTreatCount(eaten);

      treat.classList.add("crumbling");
      // Let the treat wobble first, then burst into crumbs
      if (!prefersReducedMotion()) {
        const bone = treat.querySelector(".bone");
        setTimeout(() => spawnCrumbs(bone), 220);
      }

      const line = lines[Math.floor(Math.random() * lines.length)];
      if (msg) msg.textContent = line;

      // Hide the treat, then bake a fresh one
      setTimeout(() => {
        treat.classList.remove("crumbling");
        treat.classList.add("eaten");
      }, 450);

      setTimeout(() => {
        treat.classList.remove("eaten");
        treat.classList.add("respawn");
        treat.removeAttribute("aria-disabled");
        setTimeout(() => treat.classList.remove("respawn"), 400);
      }, 2500);
    });
  });
}

function spawnCrumbs(bone) {
  const rect = bone.getBoundingClientRect();
  const COUNT = 26;

  for (let i = 0; i < COUNT; i++) {
    const crumb = document.createElement("span");
    crumb.className = Math.random() < 0.35 ? "crumb dark" : "crumb";

    const size = 3 + Math.random() * 7;
    crumb.style.width = `${size}px`;
    crumb.style.height = `${size * (0.7 + Math.random() * 0.5)}px`;

    // Start somewhere along the bone
    crumb.style.left = `${rect.left + Math.random() * rect.width}px`;
    crumb.style.top = `${rect.top + Math.random() * rect.height}px`;

    // Burst outward, with most crumbs falling downward
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 60;
    crumb.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    crumb.style.setProperty("--dy", `${Math.sin(angle) * distance * 0.6 + 40 + Math.random() * 50}px`);
    crumb.style.setProperty("--rot", `${Math.random() * 720 - 360}deg`);
    document.body.append(crumb);
    setTimeout(() => crumb.remove(), 1000);
  }
}

/* ---------- Navigation: active link + hamburger ---------- */

function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!links) return;

  // Highlight the current page
  let current = window.location.pathname.split("/").pop();
  if (current === "") current = "index.html";

  links.querySelectorAll("a").forEach((link) => {
    if (link.getAttribute("href") === current) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  if (!toggle) return;

  const setOpen = (open) => {
    links.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => {
    setOpen(!links.classList.contains("open"));
  });

  // Close the menu after picking a link, pressing Escape, or resizing to desktop
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) setOpen(false);
  });
}

/* ---------- Homepage: typing animation ---------- */

function initTyping() {
  const el = document.getElementById("typed-text");
  if (!el) return;

  const text = el.dataset.text || "";

  if (prefersReducedMotion()) {
    el.textContent = text;
    return;
  }

  let i = 0;
  const type = () => {
    el.textContent = text.slice(0, i);
    if (i < text.length) {
      i++;
      // Pause slightly longer after punctuation for a natural rhythm
      const prev = text[i - 2];
      const delay = prev === "." ? 400 : 55;
      setTimeout(type, delay);
    }
  };

  setTimeout(type, 500);
}

/* ---------- Nap Tracker: form, cards, filter ---------- */

const NAP_STORAGE_KEY = "gunnerNaps";

// A saved nap must have a "HH:MM" time and a location, or it's skipped
const isValidNap = (nap) =>
  nap &&
  typeof nap === "object" &&
  typeof nap.time === "string" &&
  /^\d{2}:\d{2}$/.test(nap.time) &&
  typeof nap.location === "string";

function loadNaps() {
  try {
    const saved = JSON.parse(localStorage.getItem(NAP_STORAGE_KEY));
    // Anything that isn't a list (old or corrupted data) starts fresh
    return Array.isArray(saved) ? saved.filter(isValidNap) : [];
  } catch {
    return [];
  }
}

// Returns true if the naps were saved, false if storage is blocked or full
function saveNaps(naps) {
  try {
    localStorage.setItem(NAP_STORAGE_KEY, JSON.stringify(naps));
    return true;
  } catch (err) {
    console.warn("Couldn't save naps:", err);
    return false;
  }
}

const SAVE_FAILED_MESSAGE =
  "Couldn't save your naps — changes will be lost when you leave this page.";

function formatTime(value) {
  const [h, m] = value.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function initNapTracker() {
  const form = document.getElementById("nap-form");
  if (!form) return;

  const timeInput = document.getElementById("nap-time");
  const locationInput = document.getElementById("nap-location");
  const notesInput = document.getElementById("nap-notes");
  const errorEl = document.getElementById("nap-form-error");
  const grid = document.getElementById("nap-grid");
  const emptyState = document.getElementById("empty-state");
  const filterBar = document.getElementById("filter-bar");
  const clearBtn = document.getElementById("clear-naps");
  const announcer = document.getElementById("nap-announce");

  let naps = loadNaps();
  let activeFilter = "all";

  // Save, and warn the user if the browser wouldn't let us
  const persist = () => {
    if (!saveNaps(naps)) errorEl.textContent = SAVE_FAILED_MESSAGE;
  };

  // Short screen-reader update, instead of re-reading every card
  const announce = (message) => {
    if (announcer) announcer.textContent = message;
  };

  const render = () => {
    grid.innerHTML = "";

    const visible = naps.filter(
      (nap) => activeFilter === "all" || nap.location === activeFilter
    );

    visible.forEach((nap) => {
      const card = document.createElement("article");
      card.className = "nap-card";
      card.dataset.category = nap.location;

      const time = document.createElement("p");
      time.className = "nap-time";
      time.textContent = formatTime(nap.time);

      const location = document.createElement("span");
      location.className = "nap-location";
      location.textContent = nap.location;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete-nap";
      del.setAttribute("aria-label", `Delete ${formatTime(nap.time)} nap`);
      del.textContent = "×";
      del.addEventListener("click", () => {
        naps = naps.filter((n) => n.id !== nap.id);
        persist();
        render();
        announce(`Deleted the ${formatTime(nap.time)} nap.`);
      });

      card.append(del, time, location);

      if (nap.notes) {
        const notes = document.createElement("p");
        notes.className = "nap-notes";
        notes.textContent = nap.notes;
        card.append(notes);
      }

      grid.append(card);
    });

    emptyState.hidden = visible.length > 0;
    clearBtn.hidden = naps.length === 0;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const missing = [];
    timeInput.classList.toggle("invalid", !timeInput.value);
    locationInput.classList.toggle("invalid", !locationInput.value);
    if (!timeInput.value) missing.push("a time");
    if (!locationInput.value) missing.push("a location");

    if (missing.length) {
      errorEl.textContent = `Please choose ${missing.join(" and ")}.`;
      return;
    }

    errorEl.textContent = "";

    naps.push({
      id: Date.now(),
      time: timeInput.value,
      location: locationInput.value,
      notes: notesInput.value.trim(),
    });

    // Keep cards ordered by time of day
    naps.sort((a, b) => a.time.localeCompare(b.time));
    persist();

    form.reset();
    render();
    announce(`Nap added. ${naps.length} ${naps.length === 1 ? "nap" : "naps"} logged.`);
    timeInput.focus();
  });

  [timeInput, locationInput].forEach((input) => {
    input.addEventListener("change", () => input.classList.remove("invalid"));
  });

  filterBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;

    activeFilter = btn.dataset.filter;
    filterBar.querySelectorAll(".filter-btn").forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    render();
    const shown = grid.children.length;
    announce(`Showing ${shown} ${shown === 1 ? "nap" : "naps"}.`);
  });

  clearBtn.addEventListener("click", () => {
    if (confirm("Clear every logged nap?")) {
      naps = [];
      persist();
      render();
      announce("All naps cleared.");
    }
  });

  render();
}

/* ---------- Contact: client-side validation ---------- */

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const success = document.getElementById("form-success");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const rules = {
    name: (v) => {
      if (!v) return "Please enter your name.";
      if (v.length < 2) return "Name must be at least 2 characters.";
      return "";
    },
    email: (v) => {
      if (!v) return "Please enter your email.";
      if (!emailPattern.test(v)) return "Please enter a valid email address.";
      return "";
    },
    message: (v) => {
      if (!v) return "Please enter a message.";
      if (v.length < 10) return "Message must be at least 10 characters.";
      return "";
    },
  };

  const validateField = (field) => {
    const input = form.elements[field];
    const errorEl = document.getElementById(`${field}-error`);
    const error = rules[field](input.value.trim());

    errorEl.textContent = error;
    input.classList.toggle("invalid", Boolean(error));
    input.classList.toggle("valid", !error);
    input.setAttribute("aria-invalid", String(Boolean(error)));
    return !error;
  };

  Object.keys(rules).forEach((field) => {
    const input = form.elements[field];
    // Validate on blur, then re-check live once a field has been flagged
    input.addEventListener("blur", () => validateField(field));
    input.addEventListener("input", () => {
      success.textContent = "";
      if (input.classList.contains("invalid")) validateField(field);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const results = Object.keys(rules).map(validateField);
    if (results.every(Boolean)) {
      const name = form.elements.name.value.trim();
      success.textContent = `Thanks, ${name}! Gunner will bark back soon. 🐾`;
      form.reset();
      form.querySelectorAll(".valid").forEach((el) => el.classList.remove("valid"));
    } else {
      const firstInvalid = form.querySelector(".invalid");
      if (firstInvalid) firstInvalid.focus();
    }
  });
}
