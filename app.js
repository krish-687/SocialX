/* SocialX v1.1
   All v1.0 features are preserved (feed, posts, likes, comments, search, views, localStorage).
   GSAP (loaded from the CDN in index.html) powers the motion layer. If it fails to load, or the
   visitor prefers reduced motion, the app works exactly the same with the motion switched off. */

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const gsap = window.gsap;
const hasGSAP = typeof gsap !== "undefined";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const motion = hasGSAP && !reduceMotion;
if (!hasGSAP) document.documentElement.classList.add("no-gsap");

/* ---------- Data ---------- */
const starterPosts = [
  { id: 1, name: "Aarav Mehta", handle: "aarav.creates", initial: "A", time: "12 min ago", text: "Finally finished a little 3D experiment I've been working on. The best part of creating is seeing an idea become real. ✨", likes: 28, liked: false, comments: ["This looks amazing!", "Keep building 🔥"], art: "A NEW DIMENSION", artClass: "" },
  { id: 2, name: "Mira Shah", handle: "mira.codes", initial: "M", time: "38 min ago", text: "Small reminder: you don't need to have everything figured out. Start curious, stay consistent, and learn as you go. 💜", likes: 46, liked: false, comments: ["Needed this today."], art: "BUILD YOUR IDEAS", artClass: "art-blue" },
  { id: 3, name: "Dev Patel", handle: "dev.afterdark", initial: "D", time: "1 hour ago", text: "What are you all learning or building this week? Drop your projects below. Let's inspire each other.", likes: 19, liked: false, comments: [], art: "CREATE • SHARE • GROW", artClass: "art-green" }
];
const people = [["A", "Aarav"], ["M", "Mira"], ["D", "Dev"], ["S", "Sana"], ["R", "Rohan"], ["I", "Isha"]];
const trends = [["#BuildInPublic", "2.4k posts"], ["#CreativeMind", "1.8k posts"], ["#TechCommunity", "986 posts"], ["#DesignInspo", "742 posts"]];

const STORAGE_KEY = "socialx_posts";
function loadPosts() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(parsed)) return parsed;
  } catch (_) { /* private mode or corrupted data: fall back to the demo posts */ }
  return JSON.parse(JSON.stringify(starterPosts));
}
let posts = loadPosts();
let view = "home";
let searchQuery = "";

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(posts)); } catch (_) { /* storage unavailable */ }
}

/* ---------- Helpers ---------- */
const isMine = (p) => p.handle === "krish";
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const icon = (name) => `<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const hueOf = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function escapeHTML(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}

function countTo(el, to, delay = 0) {
  if (!motion) { el.textContent = to; return; }
  const o = { v: Number(el.textContent) || 0 };
  gsap.to(o, { v: to, duration: 1.1, delay, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.v); } });
}

/* ---------- Templates ---------- */
function renderPeople() {
  $("#peopleStrip").innerHTML = people.map(([initial, name]) =>
    `<button class="story" data-person="${name}" style="--h:${hueOf(name)}"><span class="story-ring"><span class="story-inner">${initial}</span></span><span class="story-name">${name}</span></button>`).join("");
}
function renderTrends() {
  $("#trendsList").innerHTML = trends.map(([tag, count]) =>
    `<div class="trend-item"><div><strong>${tag}</strong><small>Popular in SocialX</small></div><span class="trend-count">${count}</span></div>`).join("");
  $("#trendChips").innerHTML = trends.map(([tag, count]) =>
    `<span class="trend-chip">${tag}<small>${count.replace(" posts", "")}</small></span>`).join("");
}
function commentTemplate(c) {
  return `<div class="comment"><strong>Community member</strong><span>${escapeHTML(c)}</span></div>`;
}
function postTemplate(p) {
  const mine = isMine(p);
  return `<article class="post-card glass spot" data-id="${escapeHTML(p.id)}">
    <div class="post-header">
      <div class="avatar${mine ? " avatar-you" : ""}" style="--h:${hueOf(p.handle)}">${escapeHTML(p.initial)}</div>
      <div class="post-author"><strong>${escapeHTML(p.name)}</strong><small>@${escapeHTML(p.handle)} · ${escapeHTML(p.time)}</small></div>
      <span class="post-menu" aria-hidden="true">${icon("more")}</span>
    </div>
    <p class="post-text">${escapeHTML(p.text)}</p>
    ${p.art ? `<div class="post-art ${escapeHTML(p.artClass || "")}"><span>${escapeHTML(p.art)}</span></div>` : ""}
    <div class="post-stats"><span data-stat="likes">${plural(p.likes, "like")}</span><span aria-hidden="true">·</span><span data-stat="comments">${plural(p.comments.length, "comment")}</span></div>
    <div class="post-actions">
      <button class="post-action${p.liked ? " liked" : ""}" data-action="like" aria-pressed="${p.liked}">${icon("heart")}<span>${p.liked ? "Liked" : "Like"}</span></button>
      <button class="post-action" data-action="comment">${icon("comment")}<span>Comment</span></button>
      <button class="post-action" data-action="share">${icon("share")}<span>Share</span></button>
    </div>
    <div class="comments">${p.comments.map(commentTemplate).join("")}</div>
    <div class="comment-box"><input aria-label="Write a comment" placeholder="Write a comment..." maxlength="180"><button data-action="send-comment">Send</button></div>
  </article>`;
}
function emptyState(title, copy, iconName = "sparkle") {
  return `<div class="empty-state"><div class="empty-orb">${icon(iconName)}</div><strong>${title}</strong>${copy}</div>`;
}

/* ---------- Visible posts for the current view/search ---------- */
function visiblePosts() {
  if (view === "profile") return posts.filter(isMine);
  if (view === "explore") {
    if (searchQuery) return posts.filter((p) => (p.name + " " + p.handle + " " + p.text).toLowerCase().includes(searchQuery));
    return [...posts].reverse();
  }
  return view === "home" ? posts : [];
}

/* ---------- Scroll reveal for post cards ---------- */
let revealObserver = null;
let revealToken = 0;
function revealCards(cards, baseDelay = 0) {
  if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
  if (!motion || !cards.length || !("IntersectionObserver" in window)) return;
  const token = ++revealToken;
  const show = (el, delay) => gsap.to(el, { autoAlpha: 1, y: 0, scale: 1, duration: .85, delay, ease: "power3.out", clearProps: "opacity,visibility,transform" });
  gsap.set(cards, { autoAlpha: 0, y: 34, scale: .975 });
  revealObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      revealObserver.unobserve(e.target);
      show(e.target, baseDelay + i * .09);
    });
  }, { threshold: .06, rootMargin: "0px 0px -4% 0px" });
  cards.forEach((c) => revealObserver.observe(c));
  // Safety net: never leave a card hidden if the observer is slow.
  setTimeout(() => { if (token === revealToken) cards.forEach((c) => { if (c.style.visibility === "hidden") show(c, 0); }); }, 2600 + baseDelay * 1000);
}

function renderFeed(list = visiblePosts(), { mode = "none", delay = 0 } = {}) {
  const feed = $("#feed");
  if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
  feed.innerHTML = list.length ? list.map(postTemplate).join("") : emptyState("Nothing here yet", "Try another search or create the first post.");

  const countEl = $("#myPostCount");
  const mineCount = posts.filter(isMine).length;
  if (Number(countEl.textContent) !== mineCount) countTo(countEl, mineCount); else countEl.textContent = mineCount;

  if (!motion) return;
  const cards = $$(".post-card", feed);
  if (mode === "stagger") {
    if (cards.length) revealCards(cards, delay);
    else gsap.from(".empty-state", { y: 22, autoAlpha: 0, scale: .97, duration: .7, ease: "power3.out", clearProps: "opacity,visibility,transform" });
  } else if (mode === "first" && cards[0]) {
    gsap.from(cards[0], { y: -26, scale: .96, autoAlpha: 0, duration: .8, ease: "back.out(1.5)", clearProps: "opacity,visibility,transform" });
    gsap.fromTo(cards[0], { boxShadow: "0 0 0 2px rgba(169,138,255,.9), 0 0 70px rgba(169,138,255,.55)" }, { boxShadow: "0 18px 50px rgba(0,0,0,.28)", duration: 1.6, ease: "power2.out", clearProps: "boxShadow" });
  }
}

/* ---------- Views ---------- */
const titles = { home: "Home feed", explore: "Explore community", notifications: "Notifications", messages: "Messages", profile: "My profile", settings: "Settings" };
const headings = {
  home: ["For you", "A little inspiration from your community"],
  explore: ["Explore", "Discover posts from the community"],
  profile: ["Your posts", "Everything you've shared"],
  notifications: ["Notifications", "New activity and updates"],
  messages: ["Messages", "Private conversations"],
  settings: ["Settings", "Profile and account"]
};
const placeholders = {
  notifications: ["You're all caught up", "New activity and updates will appear here as the community grows.", "bell"],
  messages: ["Messages are coming soon", "Private conversations will be part of a future SocialX release.", "mail"],
  settings: ["Your settings", "Profile customization, privacy and account settings are on the roadmap.", "sliders"]
};

function setTitle(text, animateIt) {
  const h = $("#pageTitle");
  h.textContent = text;
  if (motion && animateIt) gsap.fromTo(h, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .55, ease: "power3.out", clearProps: "opacity,visibility,transform" });
}

function moveIndicator(instant = false) {
  const ind = $(".nav-indicator");
  if (!ind || !hasGSAP) return;
  const active = $(".main-nav .nav-link.active");
  if (!active || !active.offsetHeight) { gsap.to(ind, { autoAlpha: 0, duration: .25 }); return; }
  const vars = { y: active.offsetTop, height: active.offsetHeight, autoAlpha: 1 };
  if (instant || reduceMotion) gsap.set(ind, vars);
  else gsap.to(ind, { ...vars, duration: .6, ease: "power3.out" });
}

function setView(next, { fromSearch = false, mode } = {}) {
  const changed = next !== view;
  view = next;
  if (!fromSearch) {
    searchQuery = "";
    const gs = $("#globalSearch");
    if (gs.value) gs.value = "";
    if (document.activeElement !== gs) $("#topbar").classList.remove("search-open");
  }

  setTitle(titles[next] || "SocialX", changed);
  $$(".nav-link[data-view], .mobile-nav [data-view]").forEach((b) => {
    const on = b.dataset.view === next;
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  moveIndicator();
  if (motion && changed) gsap.fromTo(".mobile-nav button.active .ico", { y: 5, scale: .8 }, { y: 0, scale: 1, duration: .55, ease: "back.out(2.4)" });

  const [h, sub] = headings[next] || headings.home;
  const animMode = mode || (changed ? "stagger" : "none");

  if (next === "home" || next === "explore" || next === "profile") {
    const list = visiblePosts();
    $("#feedHeading").textContent = searchQuery ? "Search results" : h;
    $("#feedSubheading").textContent = searchQuery ? `${plural(list.length, "match")} for “${searchQuery}”` : sub;
    renderFeed(list, { mode: animMode });
  } else {
    const copy = placeholders[next];
    $("#feedHeading").textContent = h;
    $("#feedSubheading").textContent = sub;
    if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
    $("#feed").innerHTML = emptyState(copy[0], copy[1], copy[2]);
    if (motion && changed) {
      gsap.from(".empty-state", { y: 24, autoAlpha: 0, scale: .97, duration: .75, ease: "power3.out", clearProps: "opacity,visibility,transform" });
      gsap.from(".empty-orb", { scale: 0, rotation: -90, duration: .9, delay: .1, ease: "back.out(2)" });
    }
  }
}

/* ---------- Post card updates (in place, no full re-render) ---------- */
function updateLike(card, p) {
  const btn = $('[data-action="like"]', card);
  btn.classList.toggle("liked", p.liked);
  btn.setAttribute("aria-pressed", String(p.liked));
  $("span", btn).textContent = p.liked ? "Liked" : "Like";
  const stat = $('[data-stat="likes"]', card);
  stat.textContent = plural(p.likes, "like");
  if (!motion) return;
  gsap.fromTo(stat, { y: p.liked ? 7 : -7, autoAlpha: .3 }, { y: 0, autoAlpha: 1, duration: .4, ease: "power3.out", clearProps: "opacity,visibility,transform" });
  gsap.fromTo($(".ico", btn), { scale: p.liked ? .3 : 1.3 }, { scale: 1, duration: .75, ease: "elastic.out(1, .45)" });
  if (p.liked) burst(btn);
}
function burst(btn) {
  const colors = ["#f58ad0", "#b6a0ff", "#6fe0ed", "#ffffff"];
  for (let i = 0; i < 9; i++) {
    const dot = document.createElement("i");
    dot.className = "burst";
    dot.style.background = colors[i % colors.length];
    btn.appendChild(dot);
    const angle = (i / 9) * Math.PI * 2 + Math.random() * .5;
    const dist = gsap.utils.random(26, 46);
    gsap.fromTo(dot, { x: 0, y: 0, scale: 1, autoAlpha: 1 }, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, scale: 0, autoAlpha: 0, duration: .75, ease: "power2.out", onComplete: () => dot.remove() });
  }
}
function addComment(card, p, value) {
  p.comments.push(value);
  save();
  const wrap = $(".comments", card);
  wrap.insertAdjacentHTML("beforeend", commentTemplate(value));
  const node = wrap.lastElementChild;
  const stat = $('[data-stat="comments"]', card);
  stat.textContent = plural(p.comments.length, "comment");
  if (motion) {
    gsap.from(node, { y: 14, scale: .96, autoAlpha: 0, duration: .55, ease: "back.out(1.6)", clearProps: "opacity,visibility,transform" });
    gsap.fromTo(stat, { y: 7, autoAlpha: .3 }, { y: 0, autoAlpha: 1, duration: .4, ease: "power3.out", clearProps: "opacity,visibility,transform" });
  }
}

/* ---------- Composer dialog ---------- */
const dialog = $("#postDialog");
function openComposer() {
  if (dialog.open) return;
  dialog.classList.remove("closing");
  dialog.showModal();
  if (motion) {
    gsap.fromTo(dialog, { y: 34, scale: .94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .55, ease: "power3.out", clearProps: "transform,opacity" });
    gsap.from(["#postForm .modal-head", "#postForm .modal-user", "#postText", "#postForm .modal-bottom"], { y: 16, autoAlpha: 0, duration: .5, stagger: .06, delay: .08, ease: "power2.out", clearProps: "opacity,visibility,transform" });
  }
  $("#postText").focus({ preventScroll: true });
}
function closeComposer(after) {
  if (!dialog.open || dialog.classList.contains("closing")) return;
  if (!motion) { dialog.close(); if (after) after(); return; }
  dialog.classList.add("closing");
  gsap.to(dialog, {
    y: 22, scale: .96, opacity: 0, duration: .24, ease: "power2.in",
    onComplete: () => { dialog.close(); dialog.classList.remove("closing"); gsap.set(dialog, { clearProps: "transform,opacity" }); if (after) after(); }
  });
}

$("#openComposer").addEventListener("click", openComposer);
$("#openComposerMedia").addEventListener("click", openComposer);
$("#mobileCreate").addEventListener("click", openComposer);
$(".close-modal").addEventListener("click", () => closeComposer());
dialog.addEventListener("cancel", (e) => { e.preventDefault(); closeComposer(); });

let downOnBackdrop = false;
const outsideDialog = (e) => { const r = dialog.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
dialog.addEventListener("pointerdown", (e) => { downOnBackdrop = e.target === dialog && outsideDialog(e); });
dialog.addEventListener("click", (e) => { if (downOnBackdrop && e.target === dialog && outsideDialog(e)) closeComposer(); downOnBackdrop = false; });

$("#postText").addEventListener("input", (e) => {
  const n = e.target.value.length;
  const counter = $("#charCount");
  counter.textContent = `${n} / 500`;
  counter.classList.toggle("warn", n >= 450);
});
$("#postText").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $("#postForm").requestSubmit(); }
});

$("#postForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("#postText").value.trim();
  if (!text) {
    if (motion) gsap.fromTo("#postText", { x: -8 }, { x: 0, duration: .6, ease: "elastic.out(1, .25)", clearProps: "transform" });
    $("#postText").focus();
    return;
  }
  posts.unshift({ id: Date.now(), name: "Krish", handle: "krish", initial: "K", time: "just now", text, likes: 0, liked: false, comments: [], art: "" });
  save();
  $("#postText").value = "";
  $("#charCount").textContent = "0 / 500";
  $("#charCount").classList.remove("warn");
  closeComposer(() => {
    setView("home", { mode: "first" });
    window.scrollTo({ top: 0, behavior: motion ? "smooth" : "auto" });
    toast("Your post is live on this device!");
  });
});

/* ---------- Global interactions ---------- */
document.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-view]");
  if (nav) { e.preventDefault(); setView(nav.dataset.view); return; }

  const person = e.target.closest("[data-person]");
  if (person) { toast(`${person.dataset.person}'s profile preview coming soon`); return; }

  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const card = btn.closest("[data-id]");
  const p = posts.find((x) => String(x.id) === card?.dataset.id);
  if (!p) return;

  const action = btn.dataset.action;
  if (action === "like") {
    p.liked = !p.liked;
    p.likes += p.liked ? 1 : -1;
    save();
    updateLike(card, p);
  } else if (action === "comment") {
    $(".comment-box input", card).focus();
  } else if (action === "send-comment") {
    const input = $(".comment-box input", card);
    const value = input.value.trim();
    if (value) {
      addComment(card, p, value);
      input.value = "";
      toast("Comment added");
    } else if (motion) {
      gsap.fromTo(input, { x: -6 }, { x: 0, duration: .5, ease: "elastic.out(1, .25)", clearProps: "transform" });
    }
  } else if (action === "share") {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(location.href).then(() => toast("Page link copied")).catch(() => toast("Share this page using your browser menu"));
    else toast("Share this page using your browser menu");
  }
});

// Press Enter in a comment box to send it
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing) return;
  const input = e.target.closest?.(".comment-box input");
  if (input) { e.preventDefault(); $('[data-action="send-comment"]', input.closest(".comment-box")).click(); }
});

/* Search (collapses to an icon on phones and expands on focus) */
const topbar = $("#topbar");
const searchInput = $("#globalSearch");
const narrow = window.matchMedia("(max-width: 620px)");
searchInput.addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase().trim();
  searchQuery = q;
  if (q) setView("explore", { fromSearch: true });
  else setView("home", { fromSearch: true });
});
searchInput.addEventListener("focus", () => { if (narrow.matches) topbar.classList.add("search-open"); });
searchInput.addEventListener("blur", () => { if (narrow.matches && !searchInput.value) topbar.classList.remove("search-open"); });
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { searchInput.value = ""; searchInput.dispatchEvent(new Event("input")); searchInput.blur(); topbar.classList.remove("search-open"); }
});
narrow.addEventListener("change", () => { if (!narrow.matches) topbar.classList.remove("search-open"); });

$("#profileShortcut").addEventListener("click", () => setView("profile"));
$("#topAvatar").addEventListener("click", () => setView("profile"));

window.addEventListener("scroll", () => topbar.classList.toggle("scrolled", window.scrollY > 12), { passive: true });
window.addEventListener("resize", () => moveIndicator(true));

/* ---------- Pointer effects: cursor spotlight, card tilt, magnetic buttons ---------- */
function initPointerEffects() {
  if (!finePointer) return;
  let frame = 0, last = null, tiltEl = null;

  const untilt = (el) => {
    if (!motion) return;
    gsap.to(el, { rotationX: 0, rotationY: 0, y: 0, duration: .7, ease: "power3.out", overwrite: "auto", onComplete: () => gsap.set(el, { clearProps: "transform" }) });
  };

  function onFrame() {
    frame = 0;
    const e = last;
    if (!e || !e.target || !e.target.closest) return;

    const spot = e.target.closest(".spot");
    if (spot) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
      spot.style.setProperty("--my", `${e.clientY - r.top}px`);
    }

    if (!motion) return;
    let card = e.target.closest(".post-card");
    if (card && card.contains(document.activeElement) && document.activeElement.matches("input, textarea")) card = null;
    if (card !== tiltEl) { if (tiltEl) untilt(tiltEl); tiltEl = card; }
    if (card) {
      const r = card.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - .5;
      const ny = (e.clientY - r.top) / r.height - .5;
      gsap.to(card, { rotationY: nx * 5, rotationX: -ny * 4, y: -3, transformPerspective: 1000, duration: .5, ease: "power2.out", overwrite: "auto" });
    }
  }
  document.addEventListener("pointermove", (e) => { last = e; if (!frame) frame = requestAnimationFrame(onFrame); }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { if (tiltEl) { untilt(tiltEl); tiltEl = null; } });

  if (motion) {
    $$(".magnetic, .primary-button").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: .5, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: .5, ease: "power3.out" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * .3);
        yTo((e.clientY - (r.top + r.height / 2)) * .3);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }
}

/* ---------- 3D hero scene ---------- */
function initHero() {
  if (!motion) return;
  const panel = $(".welcome-panel");
  const idle = $(".scene-idle"), scene = $(".scene"), cube = $(".cube"), shadow = $(".cube-shadow");
  if (!panel || !idle || !scene || !cube) return;

  gsap.set(cube, { rotationX: -20, rotationY: 34 });
  gsap.set(".chip-a", { z: 70 });
  gsap.set(".chip-b", { z: 110 });
  gsap.set(".chip-c", { z: 50 });

  const loops = [];
  const spin = gsap.to(cube, { rotationY: "+=360", duration: 18, ease: "none", repeat: -1 });
  loops.push(spin,
    gsap.to(cube, { rotationX: -8, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    gsap.to(cube, { y: -14, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    gsap.fromTo(shadow, { scale: 1, opacity: .9 }, { scale: .8, opacity: .55, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    gsap.to(".orbit-a .orbit-spin", { rotation: 360, duration: 12, ease: "none", repeat: -1 }),
    gsap.to(".orbit-b .orbit-spin", { rotation: -360, duration: 8.5, ease: "none", repeat: -1 }),
    gsap.to(".chip-a", { y: -10, duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    gsap.to(".chip-b", { y: 12, duration: 3.3, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    gsap.to(".chip-c", { y: -8, duration: 2.5, ease: "sine.inOut", yoyo: true, repeat: -1 })
  );

  // Gentle idle sway (also gives touch devices some depth)
  gsap.to(idle, { rotationY: -7, rotationX: 3, duration: 1.8, ease: "sine.inOut", delay: 1.2,
    onComplete: () => gsap.to(idle, { rotationY: 7, rotationX: -3, duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1 }) });

  // Pause everything while the hero is off screen
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => loops.forEach((t) => t.paused(!entry.isIntersecting)), { threshold: 0 }).observe(panel);
  }

  if (finePointer) {
    const rx = gsap.quickTo(scene, "rotationX", { duration: .9, ease: "power3.out" });
    const ry = gsap.quickTo(scene, "rotationY", { duration: .9, ease: "power3.out" });
    panel.addEventListener("pointermove", (e) => {
      const r = panel.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - .5) * 34);
      rx(-((e.clientY - r.top) / r.height - .5) * 26);
    });
    panel.addEventListener("pointerenter", () => gsap.to(spin, { timeScale: 2.6, duration: .8, ease: "power2.out" }));
    panel.addEventListener("pointerleave", () => { ry(0); rx(0); gsap.to(spin, { timeScale: 1, duration: 1.2, ease: "power2.out" }); });
  }
}

/* ---------- Background: drifting stars with pointer parallax ---------- */
function initStars() {
  const canvas = $("#fx");
  const ctx = canvas && canvas.getContext("2d");
  if (!ctx) return;
  let w = 0, h = 0, dpr = 1, stars = [], mx = 0, my = 0, tx = 0, ty = 0, raf = 0, prev = 0;
  const hues = [255, 290, 190];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(28, Math.min(90, Math.round((w * h) / 22000)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, z: .25 + Math.random() * .75,
      r: .5 + Math.random() * 1.3, t: Math.random() * 6.28, hue: hues[Math.floor(Math.random() * hues.length)]
    }));
    draw(0);
  }
  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    for (const s of stars) {
      const px = (s.x + mx * 26 * s.z + w) % w;
      const py = (s.y + my * 26 * s.z + h) % h;
      const a = (.2 + .6 * s.z) * (.65 + .35 * Math.sin(s.t + time * .0012));
      ctx.beginPath();
      ctx.fillStyle = `hsla(${s.hue}, 90%, 80%, ${a})`;
      ctx.shadowColor = `hsla(${s.hue}, 90%, 70%, ${a})`;
      ctx.shadowBlur = s.r * 5 * s.z;
      ctx.arc(px, py, s.r * s.z, 0, 6.283);
      ctx.fill();
    }
  }
  function tick(time) {
    const dt = Math.min(time - prev, 50); prev = time;
    for (const s of stars) { s.y -= dt * .008 * s.z; if (s.y < -4) s.y += h + 8; }
    draw(time);
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  if (reduceMotion) return;
  window.addEventListener("pointermove", (e) => { tx = e.clientX / w - .5; ty = e.clientY / h - .5; }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { prev = performance.now(); raf = requestAnimationFrame(tick); }
  });
  prev = performance.now();
  raf = requestAnimationFrame(tick);
  if (hasGSAP) {
    gsap.to(".ambient-one", { x: 90, y: 70, duration: 16, ease: "sine.inOut", yoyo: true, repeat: -1 });
    gsap.to(".ambient-two", { x: -80, y: -60, duration: 19, ease: "sine.inOut", yoyo: true, repeat: -1 });
  }
}

/* ---------- Page-load sequence ---------- */
function intro() {
  const root = document.documentElement;
  if (!motion) { root.classList.remove("is-loading"); return; }

  const clear = "opacity,visibility,transform";
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(["#fx", ".ambient"], { opacity: 0, duration: 1.6, ease: "power1.out", clearProps: "opacity" }, 0)
    .from(".sidebar", { x: -44, autoAlpha: 0, duration: .9, clearProps: clear }, .05)
    .from([".brand", ".sidebar-label", ".nav-link", ".sidebar-card", ".mini-user"], { x: -18, autoAlpha: 0, duration: .6, stagger: .05, clearProps: clear }, .25)
    .from(".topbar", { y: -24, autoAlpha: 0, duration: .8, clearProps: clear }, .1)
    .from(".welcome-panel", { y: 36, autoAlpha: 0, scale: .97, duration: 1.05, clearProps: clear }, .2)
    .from(".welcome-copy .pill", { y: 16, autoAlpha: 0, duration: .7, clearProps: clear }, .5)
    .from(".welcome-panel h2 .line-inner", { yPercent: 115, duration: 1.1, stagger: .13, ease: "power4.out", clearProps: "transform" }, .55)
    .from(".welcome-copy p", { y: 16, autoAlpha: 0, duration: .8, clearProps: clear }, .85)
    .from(".scene-idle", { scale: .4, autoAlpha: 0, duration: 1.5, ease: "expo.out" }, .45)
    .from(".float-chip", { scale: 0, autoAlpha: 0, duration: .8, stagger: .12, ease: "back.out(2.2)" }, 1.0)
    .from([".stories-section .section-heading", ".story"], { y: 22, scale: .9, autoAlpha: 0, duration: .65, stagger: .06, clearProps: clear }, .85)
    .from([".trend-chips-wrap", ".composer", ".feed-toolbar"], { y: 24, autoAlpha: 0, duration: .7, stagger: .1, clearProps: clear }, 1.0)
    .from([".right-card", ".side-footer"], { x: 44, autoAlpha: 0, duration: .8, stagger: .1, clearProps: clear }, .7)
    .from(".mobile-nav", { y: 90, autoAlpha: 0, duration: .8, clearProps: clear }, 1.0);

  root.classList.remove("is-loading");
  revealCards($$("#feed .post-card"), 1.0);
  $$("[data-count]").forEach((el) => { const to = Number(el.dataset.count); el.textContent = 0; countTo(el, to, 1.2); });
}

/* ---------- Boot ---------- */
renderPeople();
renderTrends();
renderFeed(posts, { mode: "none" });
moveIndicator(true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(true));
initStars();
initHero();
initPointerEffects();
intro();
