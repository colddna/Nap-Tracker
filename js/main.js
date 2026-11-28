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
});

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

    // Already on this page — no need to go anywhere
    if (url.pathname === window.location.pathname) {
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
      if (treat.disabled) return;
      treat.disabled = true;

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
        treat.disabled = false;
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
    if (window.innerWidth > 700) setOpen(false);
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

function loadNaps() {
  try {
    return JSON.parse(localStorage.getItem(NAP_STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveNaps(naps) {
  localStorage.setItem(NAP_STORAGE_KEY, JSON.stringify(naps));
}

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

  let naps = loadNaps();
  let activeFilter = "all";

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
        saveNaps(naps);
        render();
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
    saveNaps(naps);

    form.reset();
    render();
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
  });

  clearBtn.addEventListener("click", () => {
    if (confirm("Clear every logged nap?")) {
      naps = [];
      saveNaps(naps);
      render();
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
