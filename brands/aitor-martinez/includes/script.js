(function () {
  "use strict";

  // brand.config.js
  const BRAND = {
    namespace: "ARE",
    seriesStore: "are.series.visited",
  };

  // components/faq.js
  function Faq(item) {
    const summary = item.querySelector("summary");
    const panel = item.querySelector(".faq--panel");

    if (!summary || !panel) {
      return;
    }

    function open() {
      item.open = true;
      item.classList.add("is-open");

      panel.style.height = "0px";
      panel.getBoundingClientRect();

      const target = panel.scrollHeight;

      panel.style.height = target + "px";

      function onEnd(e) {
        if (e.propertyName !== "height") {
          return;
        }

        panel.style.height = "auto";
        panel.removeEventListener("transitionend", onEnd);
      }

      panel.addEventListener("transitionend", onEnd);
    }

    function close() {
      const start = panel.scrollHeight;

      panel.style.height = start + "px";
      panel.getBoundingClientRect();

      panel.style.height = "0px";
      item.classList.remove("is-open");

      function onEnd(e) {
        if (e.propertyName !== "height") {
          return;
        }

        item.open = false;
        panel.style.height = "";
        panel.removeEventListener("transitionend", onEnd);
      }

      panel.addEventListener("transitionend", onEnd);
    }

    summary.addEventListener("click", (e) => {
      e.preventDefault();

      if (item.open) {
        close();
      } else {
        open();
      }
    });

    if (item.open) {
      item.classList.add("is-open");
      panel.style.height = "auto";
    }
  }

  // components/reveal-on-scroll.js
  function reveal(el) {
    el.classList.add("is-visible");
  }

  function RevealOnScroll() {
    const targets = document.querySelectorAll(".reveal");

    if (!targets.length) {
      return;
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              reveal(e.target);
              io.unobserve(e.target);
            }
          });
        },
        { rootMargin: "0px 0px -60px 0px", threshold: 0.15 },
      );

      requestAnimationFrame(() =>
        requestAnimationFrame(() => targets.forEach((t) => io.observe(t))),
      );
    } else {
      targets.forEach(reveal);

      return;
    }

    function sweep() {
      const vh = window.innerHeight || document.documentElement.clientHeight;

      targets.forEach((t) => {
        if (t.classList.contains("is-visible")) {
          return;
        }

        const r = t.getBoundingClientRect();

        if (r.top < vh && r.bottom > 0) {
          reveal(t);
        }
      });
    }

    if (document.readyState === "complete") {
      setTimeout(sweep, 50);
    } else {
      window.addEventListener("load", () => setTimeout(sweep, 50), { once: true });
    }
  }

  // components/header.js
  function Header(header) {
    let ticking = false;

    function check() {
      header.classList.toggle("is-scrolled", window.scrollY > 40);
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(check);
          ticking = true;
        }
      },
      { passive: true },
    );

    check();
  }

  // components/scroll-direction.js
  function ScrollDirection() {
    let lastY = window.scrollY;
    let ticking = false;

    function check() {
      const y = window.scrollY;
      const delta = y - lastY;

      if (Math.abs(delta) > 4) {
        document.body.classList.toggle("scroll-down", delta > 0);
        document.body.classList.toggle("scroll-up", delta < 0);
        lastY = y;
      }

      ticking = false;
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(check);
          ticking = true;
        }
      },
      { passive: true },
    );
  }

  // components/back-to-top.js
  function BackToTop(btn) {
    const fill = btn.querySelector(".back-to-top--ring-fill");

    const CIRC = 138.23;

    const shownAt = getComputedStyle(btn).getPropertyValue("--btt-threshold");
    const SHOW_AT = parseFloat(shownAt) || 480;

    let ticking = false;

    function update() {
      const y = window.scrollY;

      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );

      const ratio = Math.max(0, Math.min(1, y / max));

      btn.classList.toggle("is-visible", y > SHOW_AT);

      if (fill) {
        fill.style.strokeDashoffset = (CIRC * (1 - ratio)).toFixed(2);
      }

      ticking = false;
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true },
    );

    window.addEventListener("resize", update, { passive: true });
    update();

    btn.addEventListener("click", () => {
      const reduce = window.matchMedia("(prefers-reduced-motion:reduce)").matches;

      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  // components/smooth-scroll.js
  let bound = false;

  // A quick visible glide (0.6-1.1 s) so the visitor sees the page travel down with them.
  function glide(target) {
    const root = document.documentElement;
    const head = document.querySelector(".site-header");
    const from = window.scrollY;
    const start = performance.now();
    const cancel = ["wheel", "touchstart", "keydown"];

    function dest() {
      const under = head ? Math.max(0, head.getBoundingClientRect().bottom) : 0;
      const max = root.scrollHeight - window.innerHeight;

      return Math.min(max, Math.max(0, target.getBoundingClientRect().top + window.scrollY - under));
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo(0, dest());

      return;
    }

    const time = Math.min(1100, Math.max(600, 400 + Math.abs(dest() - from) * 0.15));
    let done = false;

    // Any wheel, touch or key from the visitor takes the scroll back at once.
    function halt() {
      done = true;
      cancel.forEach((type) => window.removeEventListener(type, halt));
      root.style.scrollBehavior = "";
    }

    cancel.forEach((type) => window.addEventListener(type, halt, { passive: true }));
    root.style.scrollBehavior = "auto";

    function step(now) {
      if (done) {
        return;
      }

      const t = Math.min(1, (now - start) / time);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      window.scrollTo(0, from + (dest() - from) * ease);

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        halt();
      }
    }

    requestAnimationFrame(step);
  }

  function SmoothScroll() {
    if (bound) {
      return;
    }

    bound = true;

    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');

      if (!a) {
        return;
      }

      const id = a.getAttribute("href");

      if (!id || id.length < 2) {
        return;
      }

      const target = document.querySelector(id);

      if (!target) {
        return;
      }

      e.preventDefault();
      glide(target);
    });
  }

  BRAND.glide = glide;

  // merge-fields.js
  function rightNow(field) {
    const d = new Date();

    function p2(n) {
      return String(n).padStart(2, "0");
    }

    switch (field) {
      case "second":  return p2(d.getSeconds());
      case "minute":  return p2(d.getMinutes());
      case "hour":    return p2(d.getHours());
      case "hour_ampm": return String(d.getHours() % 12 || 12);
      case "ampm":    return d.getHours() < 12 ? "am" : "pm";
      case "day":     return p2(d.getDate());
      case "month":   return p2(d.getMonth() + 1);
      case "year":    return String(d.getFullYear());
      case "day_of_week": return d.toLocaleDateString("es-ES", { weekday: "long" });
      case "month_name":  return d.toLocaleDateString("es-ES", { month: "long" });
      case "middle_endian_date":
        return `${p2(d.getMonth() + 1)}/${p2(d.getDate())}/${d.getFullYear()}`;
      case "little_endian_date":
        return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
      default: return undefined;
    }
  }

  function lookupMergeField(path, values) {
    const segs = path.split(".");

    if (segs[0] === "right_now") {
      return rightNow(segs[1]);
    }

    if (segs[0] === "now" && segs[1] === "year") {
      return rightNow("year");
    }

    if (segs[0] === "custom_values") {
      const key = segs.slice(1).join(".");

      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : undefined;
    }

    let cur = values;

    for (const seg of segs) {
      if (!cur || typeof cur !== "object"
          || !Object.prototype.hasOwnProperty.call(cur, seg)) {
        return undefined;
      }

      cur = cur[seg];
    }

    return cur !== null && typeof cur === "object" ? undefined : cur;
  }

  const RE_MERGE_TOKEN =
    /\{\{\s*([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)+)\s*\}\}/g;

  function resolveMergeFields(value) {
    if (typeof value !== "string") {
      return value;
    }

    const values = window.GLOBAL_VARS;

    if (!values) {
      return value;
    }

    return value.replace(RE_MERGE_TOKEN, (full, path) => {
      const resolved = lookupMergeField(path, values);

      return resolved === undefined ? full : resolved;
    });
  }

  // config.js
  const DEFAULTS = {
    waBtnUrl: "",
    priceSwitchAt: "",
  };

  const user =
    (typeof window[BRAND.namespace] === "object" && window[BRAND.namespace]) || {};

  const CFG = {};

  for (const k of Object.keys(DEFAULTS)) {
    CFG[k] = typeof user[k] === "string" ? resolveMergeFields(user[k]) : DEFAULTS[k];
  }

  window[BRAND.namespace] = CFG;
  window.SERIES_STORE = BRAND.seriesStore;

  // components/whatsapp-float.js
  function WhatsappFloat(element) {
    let url = (element.dataset.url || CFG.waBtnUrl || "").trim();

    if (!url || /^\{\{/.test(url)) {
      return;
    }

    if (/^\+?[\d\s().-]+$/.test(url)) {
      url = "https://wa.me/" + url.replace(/\D/g, "");
    }

    const a = document.createElement("a");

    a.href = url;
    a.className = "wa-btn";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "Contactar por WhatsApp");
    a.innerHTML = '<span class="wa-icon" aria-hidden="true"></span>';
    document.body.appendChild(a);
  }

  // components/tab-visibility.js
  function sync() {
    document.body.classList.toggle("anim-paused", document.hidden);
  }

  function TabVisibility() {
    document.addEventListener("visibilitychange", sync);
    sync();
  }

  // components/hero-visibility.js
  function HeroVisibility(hero) {
    if (!("IntersectionObserver" in window)) {
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[0];

        hero.classList.toggle("is-out", !e.isIntersecting);
      },
      { threshold: 0 },
    );

    io.observe(hero);
  }

  // components/form-loader.js
  function FormLoader(loader) {
    const wrap = loader.closest(".form-embed");
    let hidden = false;

    function hide() {
      if (hidden) {
        return;
      }

      hidden = true;

      if (wrap) {
        wrap.classList.add("is-ready");
      }

      loader.classList.add("is-out");
      setTimeout(() => {
        if (loader.parentNode) {
          loader.parentNode.removeChild(loader);
        }
      }, 450);
    }

    const iframe = document.querySelector('iframe[src*="widget/form"]');

    if (iframe) {
      iframe.addEventListener("load", () => setTimeout(hide, 200));
    }

    setTimeout(hide, 6000);
  }

  // components/optional.js
  function isBlank(value) {
    if (value === null || value === undefined) {
      return true;
    }

    const text = String(value).trim();

    return text === "" || text === "-" || /^\{\{/.test(text);
  }

  function optionalLoad(node) {
    const src = node.getAttribute("data-src");

    if (src === null) {
      return;
    }

    node.setAttribute("src", src);
    node.removeAttribute("data-src");
  }

  function Optional(element) {
    const value = element.hasAttribute("data-optional")
      ? element.getAttribute("data-optional")
      : element.textContent;

    if (isBlank(value)) {
      return;
    }

    element.removeAttribute("hidden");
    optionalLoad(element);
    element.querySelectorAll("[data-src]").forEach(optionalLoad);
  }

  // track-client.js
  const TRACK_ANON_KEY = "lp-track-anon";
  const TRACK_IDENTITY_KEY = "lp-track-identity";
  const TRACK_IDENTITY_PARAMS = ["contact_id", "email"];
  const TRACK_IDENTITY_DAYS = 30;
  const TRACK_UTM_KEY = "lp-track-utm";
  const TRACK_UTM_NAME = /^utm_[a-z0-9_]{1,40}$/;
  const TRACK_UTM_EMAIL = /[^@\s]+@[^@\s]+\.[^@\s]+/;
  const TRACK_UTM_MAX = 20;
  const TRACK_UTM_VALUE_MAX = 150;
  const TRACK_UTM_BYTES = 1024;

  function trackUuid() {
    if (typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }

    const bytes = crypto.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
  }

  function trackIdentityParam(search) {
    const params = new URLSearchParams(search);
    const contact = params.get("contact_id");

    if (!isBlank(contact)) {
      return contact.trim();
    }

    const email = params.get("email");

    if (isBlank(email)) {
      return null;
    }

    return email.trim().replace(/ /g, "+").toLowerCase();
  }

  function trackRemember(getLasting, identity, now) {
    try {
      getLasting().setItem(TRACK_IDENTITY_KEY, JSON.stringify({ identity, at: now }));
    } catch (_) {
      return;
    }
  }

  function trackRecall(getLasting, now) {
    try {
      const saved = JSON.parse(getLasting().getItem(TRACK_IDENTITY_KEY));

      if (!saved || typeof saved.identity !== "string" || isBlank(saved.identity) || !(now - saved.at < TRACK_IDENTITY_DAYS * 86400000)) {
        return null;
      }

      return saved.identity;
    } catch (_) {
      return null;
    }
  }

  function trackIdentity(search, getStorage, getLasting = null, now = Date.now()) {
    const found = trackIdentityParam(search);

    if (!getStorage) {
      return found;
    }

    try {
      const storage = getStorage();

      if (found !== null) {
        storage.setItem(TRACK_IDENTITY_KEY, found);

        if (getLasting) {
          trackRemember(getLasting, found, now);
        }

        return found;
      }

      const saved = storage.getItem(TRACK_IDENTITY_KEY);

      if (!isBlank(saved)) {
        return saved;
      }

      const lasting = getLasting ? trackRecall(getLasting, now) : null;

      if (lasting !== null) {
        storage.setItem(TRACK_IDENTITY_KEY, lasting);
      }

      return lasting;
    } catch (_) {
      return found;
    }
  }

  function trackStripIdentity(href) {
    const url = new URL(href);

    if (!TRACK_IDENTITY_PARAMS.some((name) => url.searchParams.has(name))) {
      return null;
    }

    TRACK_IDENTITY_PARAMS.forEach((name) => url.searchParams.delete(name));

    return url.pathname + url.search + url.hash;
  }

  function trackUtmControl(value) {
    return Array.from(value).some((char) => char < " " || char.charCodeAt(0) === 127);
  }

  function trackUtmParam(search) {
    const encoder = new TextEncoder();
    const found = {};
    let count = 0;
    let bytes = 0;

    for (const [name, raw] of new URLSearchParams(search)) {
      const key = name.trim().toLowerCase();
      const value = raw.trim();

      if (!TRACK_UTM_NAME.test(key) || key in found || isBlank(value) || value.length > TRACK_UTM_VALUE_MAX || trackUtmControl(value)) {
        continue;
      }

      const kept = TRACK_UTM_EMAIL.test(value) ? "[email]" : value;
      const size = encoder.encode(key + kept).length;

      if (count === TRACK_UTM_MAX || bytes + size > TRACK_UTM_BYTES) {
        break;
      }

      found[key] = kept;
      count += 1;
      bytes += size;
    }

    return count > 0 ? found : null;
  }

  function trackUtmSaved(storage, identity) {
    try {
      const saved = JSON.parse(storage.getItem(TRACK_UTM_KEY));
      const utm = saved && saved.identity === identity ? saved.utm : null;

      return utm && typeof utm === "object" && !Array.isArray(utm) ? utm : null;
    } catch (_) {
      return null;
    }
  }

  function trackUtm(search, getStorage, identity) {
    const found = trackUtmParam(search);

    try {
      const storage = getStorage();
      const saved = trackUtmSaved(storage, identity);

      if (found !== null && saved === null) {
        storage.setItem(TRACK_UTM_KEY, JSON.stringify({ identity, utm: found }));
      }

      return found || saved;
    } catch (_) {
      return found;
    }
  }

  function trackAnonId(getStorage) {
    try {
      const storage = getStorage();
      const saved = storage.getItem(TRACK_ANON_KEY);

      if (saved) {
        return saved;
      }

      const fresh = trackUuid();

      storage.setItem(TRACK_ANON_KEY, fresh);

      return fresh;
    } catch (_) {
      return trackUuid();
    }
  }

  function trackPiece(raw) {
    const parts = String(raw || "")
      .split("|")
      .map((part) => (isBlank(part) ? "" : part.trim()));

    while (parts.length < 3) {
      parts.push("");
    }

    return parts.join("|");
  }

  function trackConfig(element, search = "") {
    if (new URLSearchParams(search).get("test") === "1") {
      return null;
    }

    const root = element.closest("[data-track-api]");

    if (!root) {
      return null;
    }

    const { trackApi, trackKey, trackBrand, trackPage, trackPiece: rawPiece } = root.dataset;

    if ([trackApi, trackKey, trackBrand, trackPage].some(isBlank)) {
      return null;
    }

    const heading = root.querySelector("[data-track-title]");
    const title = heading && !isBlank(heading.textContent) ? heading.textContent.trim() : "";
    const piece = trackPiece(rawPiece);

    if (piece === "||" && title === "") {
      return null;
    }

    return {
      api: trackApi.trim(),
      key: trackKey.trim(),
      brand: trackBrand.trim(),
      page: trackPage.trim(),
      piece,
      title,
    };
  }

  function trackPost(config, name, args) {
    return fetch(config.api + "/rest/v1/rpc/" + name, {
      method: "POST",
      keepalive: true,
      headers: { apikey: config.key, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    }).then((response) => {
      if (!response.ok) {
        throw new Error("track " + name + ": " + response.status);
      }

      return response.status === 204 ? null : response.json();
    });
  }

  // components/bdd-blocks.js
  const BDD_TIMEOUT_MS = 10000;
  const BDD_CATALOG_HOST = "localhost";
  const BDD_LOCAL_ORIGIN = /^http:\/\/localhost(:\d+)?$/;
  const BDD_VIDEO_ID = /^\d+\/[0-9a-f-]{36}$/;
  const BDD_EMBED_URL = "https://player.mediadelivery.net/embed/";
  const BDD_EMBED_QUERY = "?autoplay=false&loop=false&muted=false&preload=true&responsive=true&lang=es";
  const BDD_SINGLE = ["video", "audio", "rating"];
  const BDD_SHOWN = ["title", "text", "cta"];
  const BDD_ATTRIBUTES = { size: "data-size", optional: "data-optional", src: "data-src", alt: "alt", href: "href" };

  // Slots
  function bddFilled(value) {
    return typeof value === "string" && value !== "";
  }

  function bddHttps(value) {
    if (!bddFilled(value)) {
      return false;
    }

    try {
      return new URL(value).protocol === "https:";
    } catch (_) {
      return false;
    }
  }

  function bddOr(value) {
    return typeof value === "string" ? value : "";
  }

  const BDD_SLOTS = {
    title: (block) => bddFilled(block.text) && { text: block.text, size: bddOr(block.size) },
    video: (block) => bddFilled(block.videoId) && BDD_VIDEO_ID.test(block.videoId) && { optional: block.videoId, src: BDD_EMBED_URL + block.videoId + BDD_EMBED_QUERY },
    audio: (block) => bddHttps(block.url) && { optional: block.url, src: block.url },
    image: (block) => bddHttps(block.url) && { optional: block.url, src: block.url, alt: bddOr(block.alt) },
    text: (block) => bddFilled(block.text) && { text: block.text },
    cta: (block) => bddFilled(block.label) && bddHttps(block.url) && { label: block.label, href: block.url },
    rating: () => ({}),
  };

  function bddSlots(block) {
    if (!block || typeof block.type !== "string" || !Object.keys(BDD_SLOTS).includes(block.type)) {
      return null;
    }

    return BDD_SLOTS[block.type](block) || null;
  }

  function bddUsable(blocks) {
    const usable = [];

    for (const block of Array.isArray(blocks) ? blocks : []) {
      const slots = bddSlots(block);

      if (slots === null) {
        continue;
      }

      if (BDD_SINGLE.includes(block.type) && usable.some((kept) => kept.type === block.type)) {
        continue;
      }

      usable.push({ type: block.type, slots });
    }

    return usable;
  }

  function bddPiece(blocks) {
    const usable = bddUsable(blocks);

    return ["video", "audio", "image"]
      .map((type) => usable.find((kept) => kept.type === type)?.slots.optional ?? "")
      .join("|");
  }

  function bddCtaHref(usable) {
    return usable.find((kept) => kept.type === "cta")?.slots.href ?? "";
  }

  // Preview
  function bddPreviewing(hostname, framed) {
    return framed === true && (hostname === BDD_CATALOG_HOST || hostname === "localhost");
  }

  function bddAcceptDraft({ hostname, framed, origin, previewOrigin, data }) {
    const trusted = (bddFilled(previewOrigin) && origin === previewOrigin) || BDD_LOCAL_ORIGIN.test(origin);
    const draft = Boolean(data) && typeof data === "object" && data.type === "bdd-draft" && Array.isArray(data.blocks);

    return bddPreviewing(hostname, framed) && trusted && draft ? data.blocks : null;
  }

  function bddRace(promise, ms, timer = setTimeout) {
    return new Promise((resolve) => {
      timer(() => resolve({ ok: false }), ms);
      promise.then((value) => resolve({ ok: true, value }), () => resolve({ ok: false }));
    });
  }

  // Rendering
  function bddShow(element, shown) {
    if (element) {
      element.hidden = !shown;
    }
  }

  function bddFill(target, slots) {
    for (const name of target.getAttribute("data-bdd-slot").split(/\s+/)) {
      const value = slots[name];

      if (typeof value !== "string") {
        continue;
      }

      if (name === "text" || name === "label") {
        target.textContent = value;
      } else {
        target.setAttribute(BDD_ATTRIBUTES[name], value);
      }
    }
  }

  function bddHeading(title) {
    const heading = document.createElement("h2");

    for (const { name, value } of Array.from(title.attributes)) {
      if (name !== "data-track-title") {
        heading.setAttribute(name, value);
      }
    }

    heading.append(...title.childNodes);

    return heading;
  }

  function bddNode(template, slots, later) {
    const first = template.content.cloneNode(true).firstElementChild;
    const node = later ? bddHeading(first) : first;

    [node, ...node.querySelectorAll("[data-bdd-slot]")]
      .filter((target) => target.hasAttribute("data-bdd-slot"))
      .forEach((target) => bddFill(target, slots));

    return node;
  }

  function bddLink(node, href) {
    const media = node.querySelector("picture, img");

    if (!media) {
      return;
    }

    const link = document.createElement("a");

    link.className = "lp-bdd--figure-link";
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    link.tabIndex = -1;
    link.setAttribute("aria-hidden", "true");
    link.setAttribute("data-track-cta", "");
    media.replaceWith(link);
    link.append(media);
  }

  function BddBlocks(root, mount) {
    const container = root.querySelector("[data-bdd-blocks]");
    const loader = root.querySelector(".lp-bdd--loader");
    const fallback = root.querySelector(".lp-bdd--fallback");
    const { trackApi, trackKey, trackBrand, bddPreviewOrigin } = root.dataset;

    function fail() {
      bddShow(loader, false);
      bddShow(fallback, true);
    }

    function render(blocks) {
      const nodes = [];
      const usable = bddUsable(blocks);
      const ctaHref = bddCtaHref(usable);
      let titles = 0;

      for (const { type, slots } of usable) {
        const template = root.querySelector(`template[data-bdd-type="${type}"]`);

        if (!template || !template.content.firstElementChild) {
          continue;
        }

        const node = bddNode(template, slots, type === "title" && titles > 0);

        if (type === "image" && ctaHref) {
          bddLink(node, ctaHref);
        }

        if (type === "title") {
          titles += 1;
        }

        if (BDD_SHOWN.includes(type)) {
          node.removeAttribute("hidden");
        }

        nodes.push(node);
      }

      container.replaceChildren(...nodes);
      bddShow(loader, false);
      bddShow(fallback, false);

      const names = (root.getAttribute("data-component") || "").split(/\s+/).filter(Boolean);

      root.dataset.trackPiece = bddPiece(blocks);

      if (!names.includes("media-track")) {
        root.setAttribute("data-component", names.concat("media-track").join(" "));
      }

      mount(root);
    }

    root.querySelectorAll("[data-bdd-reload]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        window.location.reload();
      });
    });

    bddShow(fallback, false);
    bddShow(loader, true);

    if (!container) {
      fail();

      return;
    }

    const framed = window.parent !== window;

    if (bddPreviewing(window.location.hostname, framed)) {
      window.addEventListener("message", (event) => {
        if (event.source !== window.parent) {
          return;
        }

        const blocks = bddAcceptDraft({
          hostname: window.location.hostname,
          framed,
          origin: event.origin,
          previewOrigin: bddPreviewOrigin,
          data: event.data,
        });

        if (blocks !== null) {
          render(blocks);
        }
      });

      window.parent.postMessage({ type: "bdd-ready" }, bddPreviewOrigin);

      return;
    }

    if ([trackApi, trackKey, trackBrand].some(isBlank)) {
      fail();

      return;
    }

    const config = { api: trackApi.trim(), key: trackKey.trim() };

    bddRace(trackPost(config, "bdd_page", { brand: trackBrand.trim() }), BDD_TIMEOUT_MS).then((result) => {
      if (result.ok && result.value && Array.isArray(result.value.blocks)) {
        render(result.value.blocks);
      } else {
        fail();
      }
    });
  }

  // player-track.js
  const PLAYER_QUIET_MS = 1000;
  const PLAYER_LISTEN_MAX = 60;
  const PLAYER_COVER_MAX = 50;
  const PLAYER_END_SLACK = 2;
  const PLAYER_HEARD_TYPES = ["heartbeat", "pause", "leave", "complete"];
  const RESUME_PREFIX = "lp-player-resume:";
  const RESUME_COVER_END = 86400;

  function playerRound(value) {
    return Math.round(value * 10) / 10;
  }

  function playerInterval(duration) {
    return Number.isFinite(duration) ? Math.min(60, Math.max(15, duration / 200)) : 15;
  }

  function playerJump(prev, next, speed) {
    const dp = next.pos - prev.pos;
    const dw = (next.at - prev.at) / 1000;

    return dp < -1 || dp > dw * speed + 2;
  }

  // Coverage
  function playerCover(parts, from, to) {
    let merged = [playerRound(from), playerRound(to)];

    if (!(merged[1] > merged[0])) {
      return parts;
    }

    const kept = [];

    for (const part of parts) {
      if (part[1] < merged[0] || part[0] > merged[1]) {
        kept.push(part);
      } else {
        merged = [Math.min(part[0], merged[0]), Math.max(part[1], merged[1])];
      }
    }

    const all = kept.concat([merged]).sort((a, b) => a[0] - b[0]);

    if (all.length > PLAYER_COVER_MAX) {
      const others = all.filter((part) => part !== merged);
      const shortest = others.reduce((min, part) => (part[1] - part[0] < min[1] - min[0] ? part : min));

      all.splice(all.indexOf(shortest), 1);
    }

    return all;
  }

  function playerHeard(parts, duration) {
    const heard = parts.reduce((sum, [start, end]) => sum + Math.max(0, Math.min(end, duration) - Math.max(start, 0)), 0);

    return heard > 0 && heard >= duration - PLAYER_END_SLACK ? 100 : Math.floor((100 * heard) / duration + 1e-9);
  }

  function playerTracker(send, options = {}) {
    const now = options.now || (() => Date.now());
    const later = options.later || ((fn, ms) => setTimeout(fn, ms));
    let cover = options.cover || [];
    let base = null;
    let position = 0;
    let duration = null;
    let playing = false;
    let started = false;
    let armed = false;
    let pending = 0;
    let span = null;
    let signal = false;
    let expected = null;
    let rate = 1;
    let token = 0;

    function emit(type, payload) {
      const body = {};

      for (const key of Object.keys(payload)) {
        body[key] = playerRound(payload[key]);
      }

      if (duration !== null) {
        body.duration_s = playerRound(duration);

        if (PLAYER_HEARD_TYPES.includes(type)) {
          body.percent = playerHeard(cover, duration);
        }
      }

      send(type, body);
    }

    function take() {
      const listened = pending;

      pending = 0;

      return listened;
    }

    function close() {
      token += 1;

      if (span === null) {
        return;
      }

      const { from, to } = span;

      span = null;

      if (Math.abs(to - from) >= 2) {
        emit("seek", { from_s: from, position_s: to });
      }
    }

    function arm() {
      token += 1;

      const mine = token;

      later(() => {
        if (mine === token) {
          close();
        }
      }, PLAYER_QUIET_MS);
    }

    function restamp() {
      if (base !== null) {
        base = { pos: base.pos, at: now() };
      }
    }

    function time(pos, dur) {
      if (!Number.isFinite(pos)) {
        return;
      }

      if (Number.isFinite(dur) && dur >= 1) {
        duration = dur;
      }

      const next = { pos, at: now() };
      const landing = signal;

      position = pos;
      signal = false;

      if (expected !== null && Math.abs(pos - expected) <= 2) {
        expected = null;
        base = next;

        return;
      }

      if (base === null) {
        base = next;

        return;
      }

      if (landing || playerJump(base, next, playing ? rate : 0)) {
        if (started) {
          span = span || { from: base.pos };
          span.to = pos;
          arm();
        }

        base = next;

        return;
      }

      if (playing && span === null) {
        pending += Math.max(0, pos - base.pos);
        cover = playerCover(cover, base.pos, pos);
      }

      base = next;

      const interval = playerInterval(duration);

      while (pending >= interval) {
        const listened = Math.min(pending, PLAYER_LISTEN_MAX);

        pending -= listened;
        emit("heartbeat", { position_s: pos, listened_s: listened });
      }
    }

    function seeking() {
      signal = true;
    }

    function play() {
      playing = true;
      started = true;
      armed = true;
      restamp();
      emit("play", { position_s: expected === null ? position : expected });
    }

    function pause() {
      close();
      playing = false;
      expected = null;
      restamp();

      if (duration !== null && position >= duration - 1) {
        return;
      }

      emit("pause", { position_s: position, listened_s: take() });
    }

    function speed(value) {
      if (Number.isFinite(value)) {
        rate = value;
      }
    }

    function ended() {
      close();
      playing = false;
      expected = null;
      position = duration === null ? position : duration;
      emit("complete", { position_s: position, listened_s: take() });
      position = 0;
      base = null;
    }

    function hidden() {
      close();

      if (pending >= 1) {
        emit("heartbeat", { position_s: position, listened_s: take() });
      }
    }

    function leave() {
      if (!armed) {
        return;
      }

      armed = false;
      close();
      expected = null;
      emit("leave", { position_s: position, listened_s: take() });
    }

    function expect(t) {
      expected = t;
      emit("resume", { position_s: t });
    }

    return { time, seeking, play, pause, speed, ended, hidden, leave, expect, parts: () => cover };
  }

  // Resume
  function resumeKey(config, media) {
    return RESUME_PREFIX + config.brand + ":" + config.page + ":" + media;
  }

  function resumeRead(getStorage, key, src) {
    try {
      const record = JSON.parse(getStorage().getItem(key));

      if (!record || record.src !== src || typeof record.t !== "number" || record.t < 1) {
        return null;
      }

      return record.d > 0 && record.t >= record.d - 2 ? null : record.t;
    } catch (_) {
      return null;
    }
  }

  function resumePair(pair) {
    return Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite) && pair[0] >= 0 && pair[0] < pair[1] && pair[1] <= RESUME_COVER_END;
  }

  function resumeCover(getStorage, key, src) {
    try {
      const record = JSON.parse(getStorage().getItem(key));

      if (!record || record.src !== src || !Array.isArray(record.c) || !record.c.every(resumePair)) {
        return [];
      }

      return record.c.reduce((all, [start, end]) => playerCover(all, start, end), []);
    } catch (_) {
      return [];
    }
  }

  function resumeSaver(getStorage, key, src) {
    let last = 0;

    function save(t, d, parts, force) {
      if (!Number.isFinite(t) || (!force && Math.abs(t - last) < 1)) {
        return;
      }

      last = t;

      const c = resumeCover(getStorage, key, src).reduce((all, [start, end]) => playerCover(all, start, end), parts);

      try {
        if (t < 1 && c.length === 0) {
          getStorage().removeItem(key);
        } else {
          getStorage().setItem(key, JSON.stringify({ src, t: playerRound(t), d: Number.isFinite(d) ? playerRound(d) : null, c }));
        }
      } catch (_) {
        return;
      }
    }

    return { save };
  }

  function resumeSrc(url, t) {
    const parsed = new URL(url);

    parsed.searchParams.set("t", String(Math.floor(t)));

    return parsed.toString();
  }

  // components/media-track.js
  const TRACK_PLAYERJS_SRC = "https://assets.mediadelivery.net/playerjs/player-0.1.0.min.js";
  const TRACK_PLAYERJS_TIMEOUT_MS = 8000;
  const TRACK_HOLD_MS = 400;

  function trackShouldHold(event, anchor) {
    return (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      !event.defaultPrevented &&
      anchor.target !== "_blank"
    );
  }

  function trackFollow(promise, ms, go) {
    let done = false;

    function once() {
      if (done) {
        return;
      }

      done = true;
      clearTimeout(timer);
      go();
    }

    const timer = setTimeout(once, ms);

    promise.then(once, once);
  }

  function trackCleanAddress(found) {
    try {
      const stripped = trackStripIdentity(window.location.href);
      const saved = trackIdentity("", () => window.sessionStorage);

      if (stripped !== null && (found === null || saved === found)) {
        window.history.replaceState(window.history.state, "", stripped);
      }
    } catch (_) {
      return;
    }
  }

  function MediaTrack(root) {
    const config = trackConfig(root, globalThis.location?.search);

    if (config === null) {
      return;
    }

    const found = trackIdentity(window.location.search);
    const identity = trackIdentity(window.location.search, () => window.sessionStorage, () => window.localStorage) || trackAnonId(() => window.localStorage);
    const utm = trackUtm(window.location.search, () => window.sessionStorage, identity);
    const loadId = trackUuid();
    const media = [];
    let seq = 0;

    trackCleanAddress(found);

    function trackEvent(medium, type, payload) {
      seq += 1;

      return trackPost(config, "track", {
        brand: config.brand,
        page: config.page,
        piece: config.piece,
        title: config.title,
        identity,
        media: medium,
        type,
        load_id: loadId,
        seq,
        ...payload,
      }).catch(() => null);
    }

    function watch(medium, src) {
      const key = resumeKey(config, medium);

      const entry = {
        tracker: playerTracker((type, payload) => trackEvent(medium, type, payload), { cover: resumeCover(() => window.localStorage, key, src) }),
        saver: resumeSaver(() => window.localStorage, key, src),
        restore: resumeRead(() => window.localStorage, key, src),
        played: false,
        pos: 0,
        dur: NaN,
      };

      entry.flush = () => {
        if (entry.played) {
          entry.saver.save(entry.pos, entry.dur, entry.tracker.parts(), true);
        }
      };

      entry.ended = () => {
        entry.tracker.ended();
        entry.saver.save(0, entry.dur, entry.tracker.parts(), true);
        entry.played = false;
      };

      media.push(entry);

      return entry;
    }

    function report(entry, pos, dur) {
      entry.pos = pos;
      entry.dur = dur;
      entry.tracker.time(pos, dur);

      if (entry.played) {
        entry.saver.save(pos, dur, entry.tracker.parts());
      }
    }

    // Bunny Video
    const pending = [];
    let released = false;

    function release() {
      if (released) {
        return false;
      }

      released = true;

      pending.forEach(({ iframe, saved, entry }) => {
        if (entry.restore === null) {
          iframe.src = saved;

          return;
        }

        iframe.src = resumeSrc(saved, entry.restore);
        entry.tracker.expect(Math.floor(entry.restore));
      });

      return true;
    }

    function bind({ iframe, entry }) {
      const player = new window.playerjs.Player(iframe);

      player.on("timeupdate", (data = {}) => {
        report(entry, data.seconds, data.duration);
      });

      player.on("seeked", () => {
        entry.tracker.seeking();
      });

      player.on("play", () => {
        entry.played = true;
        entry.tracker.play();
      });

      player.on("pause", () => {
        entry.tracker.pause();
        entry.flush();
      });

      player.on("playbackratechange", (rate) => {
        entry.tracker.speed(rate);
      });

      player.on("ended", entry.ended);
    }

    root.querySelectorAll("iframe[data-track-video]").forEach((iframe) => {
      const saved = iframe.getAttribute("data-src");
      const block = iframe.closest("[data-optional]");

      iframe.removeAttribute("data-src");

      if (isBlank(saved) || !block || isBlank(block.getAttribute("data-optional"))) {
        return;
      }

      pending.push({ iframe, saved, entry: watch("video", saved) });
    });

    if (pending.length > 0) {
      const script = document.createElement("script");
      const timer = setTimeout(release, TRACK_PLAYERJS_TIMEOUT_MS);

      script.src = TRACK_PLAYERJS_SRC;

      script.onerror = () => {
        clearTimeout(timer);
        release();
      };

      script.onload = () => {
        clearTimeout(timer);

        if (!release() || !window.playerjs || !window.playerjs.Player) {
          return;
        }

        pending.forEach(bind);
      };

      document.head.appendChild(script);
    }

    // Page View
    trackEvent("page", "view", utm === null ? {} : { utm });

    // Audio
    root.querySelectorAll(".audio-player--el").forEach((audio) => {
      const entry = watch("audio", audio.getAttribute("data-src") || audio.getAttribute("src"));

      function restore() {
        if (entry.restore === null) {
          return;
        }

        const t = entry.restore;

        entry.restore = null;
        entry.tracker.expect(t);
        audio.currentTime = t;
      }

      if (entry.restore !== null && audio.readyState >= 1) {
        restore();
      } else if (entry.restore !== null) {
        audio.addEventListener("loadedmetadata", restore, { once: true });
      }

      ["loadedmetadata", "timeupdate"].forEach((name) => {
        audio.addEventListener(name, () => {
          report(entry, audio.currentTime, audio.duration);
        });
      });

      audio.addEventListener("seeking", () => {
        entry.tracker.seeking();
      });

      audio.addEventListener("play", () => {
        restore();
        entry.played = true;
        entry.tracker.play();
      });

      audio.addEventListener("pause", () => {
        entry.tracker.pause();
        entry.flush();
      });

      audio.addEventListener("ratechange", () => {
        entry.tracker.speed(audio.playbackRate);
      });

      audio.addEventListener("ended", entry.ended);
    });

    // Leaving
    if (media.length > 0) {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "hidden") {
          return;
        }

        media.forEach((entry) => {
          entry.tracker.hidden();
          entry.flush();
        });
      });

      window.addEventListener("pagehide", () => {
        media.forEach((entry) => {
          entry.tracker.leave();
          entry.flush();
        });
      });
    }

    // Call to Action
    root.querySelectorAll("[data-track-cta]").forEach((anchor) => {
      anchor.addEventListener("click", (event) => {
        if (!trackShouldHold(event, anchor)) {
          trackEvent("page", "cta");

          return;
        }

        event.preventDefault();

        trackFollow(trackEvent("page", "cta"), TRACK_HOLD_MS, () => {
          window.location.href = anchor.href;
        });
      });
    });
  }

  // components/audio-player.js
  function format(sec) {
    if (!isFinite(sec)) {
      return "0:00";
    }

    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, "0");

    return `${m}:${s}`;
  }

  function clamp(ratio) {
    return Math.max(0, Math.min(1, ratio));
  }

  function AudioPlayer(fig) {
    const audio = fig.querySelector(".audio-player--el");
    const playBtn = fig.querySelector(".audio-player--play");
    const progress = fig.querySelector(".audio-player--progress");
    const fill = fig.querySelector(".audio-player--progress-fill");
    const current = fig.querySelector(".audio-player--current");
    const duration = fig.querySelector(".audio-player--duration");
    const muteBtn = fig.querySelector(".audio-player--volume");
    const volumeBar = fig.querySelector(".audio-player--volume-bar");
    const volumeFill = fig.querySelector(".audio-player--volume-fill");

    if (!audio || !playBtn || !progress || !fill) {
      return;
    }

    function updateDuration() {
      if (duration) {
        duration.textContent = format(audio.duration);
      }
    }

    audio.addEventListener("loadedmetadata", updateDuration);
    updateDuration();

    playBtn.addEventListener("click", () => {
      if (audio.paused) {
        audio.play();
      } else {
        audio.pause();
      }
    });

    audio.addEventListener("play", () => playBtn.classList.add("is-playing"));
    audio.addEventListener("pause", () => playBtn.classList.remove("is-playing"));
    audio.addEventListener("ended", () => playBtn.classList.remove("is-playing"));

    function paintProgress(ratio) {
      fill.style.width = `${ratio * 100}%`;
      progress.setAttribute("aria-valuenow", Math.round(ratio * 100));
    }

    audio.addEventListener("timeupdate", () => {
      paintProgress(audio.duration ? audio.currentTime / audio.duration : 0);

      if (current) {
        current.textContent = format(audio.currentTime);
      }
    });

    // Drag and Keys
    function slider(bar, read, apply) {
      function ratioAt(e) {
        const rect = bar.getBoundingClientRect();

        return clamp((e.clientX - rect.left) / rect.width);
      }

      function move(e) {
        apply(ratioAt(e));
      }

      function end(e) {
        fig.classList.remove("is-dragging");

        if (bar.hasPointerCapture(e.pointerId)) {
          bar.releasePointerCapture(e.pointerId);
        }

        bar.removeEventListener("pointermove", move);
        bar.removeEventListener("pointerup", end);
        bar.removeEventListener("pointercancel", end);
      }

      bar.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) {
          return;
        }

        e.preventDefault();
        bar.setPointerCapture(e.pointerId);
        fig.classList.add("is-dragging");
        apply(ratioAt(e));
        bar.addEventListener("pointermove", move);
        bar.addEventListener("pointerup", end);
        bar.addEventListener("pointercancel", end);
      });

      if (!bar.hasAttribute("tabindex")) {
        bar.tabIndex = 0;
      }

      bar.addEventListener("keydown", (e) => {
        const steps = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 };

        if (e.key in steps) {
          apply(clamp(read() + steps[e.key]));
        } else if (e.key === "Home") {
          apply(0);
        } else if (e.key === "End") {
          apply(1);
        } else {
          return;
        }

        e.preventDefault();
      });
    }

    slider(progress, () => (audio.duration ? audio.currentTime / audio.duration : 0), (ratio) => {
      if (!isFinite(audio.duration)) {
        return;
      }

      audio.currentTime = ratio * audio.duration;
      paintProgress(ratio);
    });

    function setVolumeFill() {
      const v = audio.muted ? 0 : audio.volume;

      if (volumeFill) {
        volumeFill.style.width = `${v * 100}%`;
      }

      if (volumeBar) {
        volumeBar.setAttribute("aria-valuenow", Math.round(v * 100));
      }
    }

    if (volumeBar) {
      slider(volumeBar, () => (audio.muted ? 0 : audio.volume), (ratio) => {
        audio.volume = ratio;
        audio.muted = ratio === 0;

        if (muteBtn) {
          muteBtn.classList.toggle("is-muted", audio.muted);
        }

        setVolumeFill();
      });
    }

    audio.addEventListener("volumechange", setVolumeFill);
    setVolumeFill();

    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        audio.muted = !audio.muted;
        muteBtn.classList.toggle("is-muted", audio.muted);
        setVolumeFill();
      });
    }
  }

  // components/media-toggle.js
  function pauseAllMedia() {
    document
      .querySelectorAll(".media-panel audio")
      .forEach((el) => {
        try {
          el.pause();
        } catch (_) { /* Ignore */ }
      });

    document
      .querySelectorAll(".media-panel iframe[data-bunny-pause]")
      .forEach((el) => {
        if (el.dataset.bunnyPaused === "true") {
          return;
        }
      });
  }

  function MediaToggle(toggle) {
    const buttons = toggle.querySelectorAll(".media-toggle--btn");
    const panels = document.querySelectorAll(".media-panel");

    if (!buttons.length || !panels.length) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("t");
    const initial = requested === "audio" ? "audio" : "video";

    function setActive(target) {
      buttons.forEach((b) =>
        b.classList.toggle("is-active", b.dataset.target === target),
      );

      panels.forEach((p) =>
        p.classList.toggle("is-active", p.dataset.media === target),
      );

      pauseAllMedia();

      const url = new URL(window.location.href);

      url.searchParams.set("t", target);
      window.history.replaceState({}, "", url);
    }

    buttons.forEach((b) =>
      b.addEventListener("click", () => setActive(b.dataset.target)),
    );

    setActive(initial);
  }

  // components/series.js
  const SERIES_SUFFIX = ".series.visited";
  const SERIES_LEGACY_SUFFIXES = [".pills.visited", ".pildoras.visited"];
  const SERIES_LOCKED_TEXT = "Se desbloqueará próximamente";
  const SERIES_TOOLTIP_MS = 2500;

  function readSeriesIndices(key) {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(key));

      return Array.isArray(parsed) ? parsed.filter((n) => Number.isInteger(n)) : [];
    } catch (_) {
      return [];
    }
  }

  function legacySeriesKeys(key) {
    if (!key.endsWith(SERIES_SUFFIX) || key === SERIES_SUFFIX) {
      return [];
    }

    const prefix = key.slice(0, -SERIES_SUFFIX.length);
    const found = [];

    for (const suffix of SERIES_LEGACY_SUFFIXES) {
      try {
        if (window.localStorage.getItem(prefix + suffix) !== null) {
          found.push(prefix + suffix);
        }
      } catch (_) { /* Ignore */ }
    }

    return found;
  }

  function seriesLockedText(...values) {
    for (const value of values) {
      const text = resolveMergeFields(value || "").trim();

      if (text && !/^\{\{/.test(text)) {
        return text;
      }
    }

    return SERIES_LOCKED_TEXT;
  }

  function bindSeriesTooltips(cards) {
    let openCard = null;
    let timer = 0;

    function closeTooltip() {
      clearTimeout(timer);

      if (openCard) {
        openCard.classList.remove("is-tooltip-open");
        openCard = null;
      }
    }

    function toggleTooltip(card) {
      const opening = openCard !== card;

      closeTooltip();
      card.classList.remove("is-tooltip-dismissed");

      if (opening) {
        openCard = card;
        card.classList.add("is-tooltip-open");
        timer = setTimeout(closeTooltip, SERIES_TOOLTIP_MS);
      }
    }

    function dismissTooltips() {
      closeTooltip();

      cards.forEach((card) => {
        if (card === document.activeElement || card.matches(":hover")) {
          card.classList.add("is-tooltip-dismissed");
        }
      });
    }

    cards.forEach((card) => {
      card.addEventListener("click", (e) => {
        e.preventDefault();
        toggleTooltip(card);
      });

      card.addEventListener("mouseleave", () => card.classList.remove("is-tooltip-dismissed"));
      card.addEventListener("blur", () => card.classList.remove("is-tooltip-dismissed"));
    });

    document.addEventListener("pointerdown", (e) => {
      if (openCard && !openCard.contains(e.target)) {
        closeTooltip();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        dismissTooltips();
      }
    });
  }

  function Series(nav) {
    const KEY =
      nav.getAttribute("data-series-store") ||
      (typeof window.SERIES_STORE === "string" && window.SERIES_STORE) ||
      "";

    if (!KEY) {
      return;
    }

    const legacy = legacySeriesKeys(KEY);
    const visited = readSeriesIndices(KEY);
    const current = parseInt(nav.dataset.seriesCurrent, 10);
    let mutated = legacy.length > 0;

    for (const key of legacy) {
      for (const n of readSeriesIndices(key)) {
        if (visited.indexOf(n) === -1) {
          visited.push(n);
        }
      }
    }

    if (Number.isInteger(current)) {
      for (let i = 1; i <= current; i++) {
        if (visited.indexOf(i) === -1) {
          visited.push(i);
          mutated = true;
        }
      }
    }

    if (mutated) {
      visited.sort((a, b) => a - b);

      try {
        window.localStorage.setItem(KEY, JSON.stringify(visited));
        legacy.forEach((key) => window.localStorage.removeItem(key));
      } catch (_) { /* Ignore */ }
    }

    if (!Number.isInteger(current)) {
      return;
    }

    const navText = nav.getAttribute("data-series-locked-text");
    const locked = [];

    nav.querySelectorAll(".series-progress--card").forEach((card) => {
      const idx = parseInt(card.dataset.seriesIndex, 10);

      if (!Number.isInteger(idx)) {
        return;
      }

      card.classList.remove(
        "is-current",
        "is-unlocked",
        "is-locked",
        "is-tooltip-open",
        "is-tooltip-dismissed",
      );

      card.removeAttribute("aria-current");
      card.removeAttribute("aria-disabled");

      if (card.hasAttribute("data-series-tooltip")) {
        card.removeAttribute("data-series-tooltip");
        card.removeAttribute("aria-label");
      }

      if (idx === current) {
        card.classList.add("is-current");
        card.setAttribute("aria-current", "page");
        card.addEventListener("click", (e) => e.preventDefault());
      } else if (visited.indexOf(idx) !== -1) {
        card.classList.add("is-unlocked");
      } else {
        const text = seriesLockedText(card.getAttribute("data-series-locked-text"), navText);
        const label = card.querySelector(".series-progress--label");
        const name = label ? label.textContent.trim() : "";

        card.classList.add("is-locked");
        card.setAttribute("aria-disabled", "true");
        card.setAttribute("data-series-tooltip", text);
        card.setAttribute("aria-label", name ? `${name}, ${text}` : text);
        locked.push(card);
      }
    });

    if (locked.length) {
      bindSeriesTooltips(locked);
    }
  }

  // components/countdown.js
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function set(el, value) {
    if (!el) {
      return;
    }

    let digit = el.firstElementChild;

    if (!digit || !digit.classList.contains("countdown--digit")) {
      el.textContent = "";
      digit = document.createElement("span");
      digit.className = "countdown--digit";
      el.appendChild(digit);
    }

    if (digit.textContent === value) {
      return;
    }

    digit.textContent = value;
    digit.classList.remove("is-tick");
    void digit.offsetWidth;
    digit.classList.add("is-tick");
  }

  function nextEvergreen(el) {
    const wd = parseInt(el.getAttribute("data-countdown-weekday"), 10);
    const hh = parseInt(el.getAttribute("data-countdown-hour"), 10);
    const mm = parseInt(el.getAttribute("data-countdown-minute"), 10);
    const weekday = Number.isInteger(wd) ? ((wd % 7) + 7) % 7 : 5; // Default Friday
    const hour = Number.isInteger(hh) ? hh : 23;
    const minute = Number.isInteger(mm) ? mm : 59;
    const now = new Date();

    const target = new Date(
      now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 59, 0
    );

    let add = (weekday - target.getDay() + 7) % 7;

    if (add === 0 && now.getTime() > target.getTime()) {
      add = 7;
    }

    target.setDate(target.getDate() + add);

    return target;
  }

  function resolveDeadline(el) {
    const explicit = el.getAttribute("data-deadline");

    if (explicit) {
      const d = new Date(explicit);

      if (!isNaN(d.getTime())) {
        return { date: d, fixed: true };
      }
    }

    return { date: nextEvergreen(el), fixed: false };
  }

  function Countdown(el) {
    let deadline = resolveDeadline(el);

    const out = {
      days: el.querySelector('[data-cd="days"]'),
      hours: el.querySelector('[data-cd="hours"]'),
      minutes: el.querySelector('[data-cd="minutes"]'),
      seconds: el.querySelector('[data-cd="seconds"]'),
    };

    function render() {
      let diff = deadline.date.getTime() - Date.now();

      if (diff <= 0) {
        if (!deadline.fixed) {
          deadline = resolveDeadline(el);
          diff = deadline.date.getTime() - Date.now();
        } else {
          diff = 0;
        }
      }

      const total = Math.max(0, Math.floor(diff / 1000));

      set(out.days, pad(Math.floor(total / 86400)));
      set(out.hours, pad(Math.floor((total % 86400) / 3600)));
      set(out.minutes, pad(Math.floor((total % 3600) / 60)));
      set(out.seconds, pad(total % 60));

      el.classList.toggle("is-expired", total === 0);
    }

    render();
    setInterval(render, 1000);
  }

  // components/price-switch.js
  function PriceSwitch() {
    const raw = CFG.priceSwitchAt;

    if (!raw) {
      return;
    }

    const at = new Date(raw);

    if (isNaN(at.getTime())) {
      return;
    }

    const root = document.documentElement;

    function apply() {
      const after = Date.now() >= at.getTime();

      root.classList.toggle("is-price-after", after);
      root.classList.toggle("is-price-now", !after);

      return after;
    }

    if (apply()) {
      return;
    }

    const timer = setInterval(() => {
      if (apply()) {
        clearInterval(timer);
      }
    }, 30000);
  }

  // components/timezone-rotator.js
  function applyFormat(tpl, vars) {
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ""));
  }

  function TimezoneRotator(el) {
    const iso = el.getAttribute("data-event-iso");

    if (!iso) {
      return;
    }

    const event = new Date(iso);

    if (isNaN(event.getTime())) {
      return;
    }

    const DEFAULT_TZ_LIST = [
      { code: "es", name: "España",    tz: "Europe/Madrid" },
      { code: "ar", name: "Argentina", tz: "America/Argentina/Buenos_Aires" },
      { code: "uy", name: "Uruguay",   tz: "America/Montevideo" },
      { code: "cl", name: "Chile",     tz: "America/Santiago" },
      { code: "us", name: "Miami",     tz: "America/New_York" },
      { code: "co", name: "Colombia",  tz: "America/Bogota" },
      { code: "pe", name: "Perú",      tz: "America/Lima" },
      { code: "ec", name: "Ecuador",   tz: "America/Guayaquil" },
      { code: "mx", name: "México",    tz: "America/Mexico_City" },
    ];

    const DEFAULT_TZ_FORMAT = {
      time:    "{time}",
      country: "({name})",
    };

    function fmtTime(date, tz) {
      try {
        return new Intl.DateTimeFormat("es", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: tz,
        }).format(date);
      } catch (_) {
        return "-";
      }
    }

    const list = window[BRAND.namespace + "_TZ_LIST"] || DEFAULT_TZ_LIST;
    const format = window[BRAND.namespace + "_TZ_FORMAT"] || DEFAULT_TZ_FORMAT;

    const flagEl = el.querySelector(".tz--flag");
    const countryEl = el.querySelector(".tz--country");
    const timeEl = el.querySelector(".tz--time");

    let idx = 0;

    function render(zone) {
      if (flagEl) {
        flagEl.src = "https://flagcdn.com/w40/" + zone.code + ".png";
        flagEl.alt = zone.name;
      }

      if (countryEl) {
        countryEl.textContent = applyFormat(format.country, { name: zone.name });
      }

      if (timeEl) {
        timeEl.textContent = applyFormat(format.time, { time: fmtTime(event, zone.tz) });
      }
    }

    render(list[idx]);

    setInterval(() => {
      idx = (idx + 1) % list.length;

      el.classList.add("is-changing");

      setTimeout(() => {
        render(list[idx]);
        el.classList.remove("is-changing");
      }, 350);
    }, 2000);
  }

  // components/carousel-loop.js
  function CarouselLoop(carousel) {
    const track = carousel.querySelector(".carousel--track");

    if (!track) {
      return;
    }

    if (track.dataset.cloned) {
      return;
    }

    const items = Array.from(track.children);

    if (!items.length) {
      return;
    }

    items.forEach((node) => {
      const clone = node.cloneNode(true);

      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });

    track.dataset.cloned = "1";
  }

  // components/carousel-lightbox.js
  let box, stage, active = null;

  function build() {
    box = document.createElement("div");
    box.className = "carousel-lightbox";
    box.setAttribute("aria-hidden", "true");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");

    stage = document.createElement("div");
    stage.className = "carousel-lightbox--stage";

    const btn = document.createElement("button");

    btn.type = "button";
    btn.className = "carousel-lightbox--close";
    btn.setAttribute("aria-label", "Cerrar");
    btn.innerHTML = "&times;";

    stage.appendChild(btn);
    box.appendChild(stage);
    document.body.appendChild(box);

    box.addEventListener("click", (e) => {
      if (e.target === box || e.target.closest(".carousel-lightbox--close")) {
        close();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && box.classList.contains("is-open")) {
        close();
      }
    });
  }

  function open(item, carousel) {
    if (!box) {
      build();
    }

    stage.querySelectorAll(".carousel-lightbox--media").forEach((n) => n.remove());
    const media = item.querySelector("picture, img");

    if (media) {
      const clone = media.cloneNode(true);

      clone.classList.add("carousel-lightbox--media");
      clone.removeAttribute("loading");
      const img = clone.tagName === "IMG" ? clone : clone.querySelector("img");

      if (img) {
        img.removeAttribute("loading");
      }

      stage.appendChild(clone);
    }

    active = carousel;
    carousel.classList.add("is-paused");
    document.body.classList.add("carousel-lightbox-lock");
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
  }

  function close() {
    if (!box) {
      return;
    }

    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    document.body.classList.remove("carousel-lightbox-lock");

    if (active) {
      active.classList.remove("is-paused");
    }

    active = null;
  }

  function CarouselLightbox(carousel) {
    carousel.addEventListener("click", (e) => {
      const item = e.target.closest(".carousel--item");

      if (item && carousel.contains(item)) {
        open(item, carousel);
      }
    });
  }

  // components/carousel-navigation.js
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function CarouselNavigation(carousel) {
    const track = carousel.querySelector(".carousel--track");

    if (!track) {
      return;
    }

    let viewport = carousel.parentElement;

    if (!viewport || !viewport.classList.contains("carousel-viewport")) {
      viewport = document.createElement("div");
      viewport.className = "carousel-viewport";
      carousel.parentNode.insertBefore(viewport, carousel);
      viewport.appendChild(carousel);
    }

    function mkBtn(dir, label, d) {
      const b = document.createElement("button");

      b.type = "button";
      b.className = "carousel--nav carousel--nav-" + dir;
      b.setAttribute("aria-label", label);
      b.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
        d + '"/></svg>';

      viewport.appendChild(b);

      return b;
    }

    const prevBtn = mkBtn("prev", "Anterior", "M15 18l-6-6 6-6");
    const nextBtn = mkBtn("next", "Siguiente", "M9 18l6-6-6-6");

    const dur = parseFloat(getComputedStyle(track).getPropertyValue("--carousel-duration")) || 64;

    function half() {
      return track.scrollWidth / 2;
    }

    let paused = false;      // Hover
    let holdUntil = 0;       // Brief Auto-Pause After Interaction
    let smoothing = false;
    let stepRAF = null;

    function hold(ms) {
      holdUntil = performance.now() + ms;
    }

    function normalize() {
      if (smoothing) {
        return;
      }

      const h = half();

      if (h <= 1) {
        return;
      }

      if (carousel.scrollLeft >= h) {
        carousel.scrollLeft -= h;
      } else if (carousel.scrollLeft < 0) {
        carousel.scrollLeft += h;
      }
    }

    let last = null;

    function frame(t) {
      if (last == null) {
        last = t;
      }

      const dt = (t - last) / 1000;

      last = t;

      if (!reduce && !paused && t >= holdUntil && dt > 0 && dt < 0.25) {
        carousel.scrollLeft += (half() / dur) * dt;
        normalize();
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);

    carousel.addEventListener("mouseenter", () => {
      paused = true;
    });

    carousel.addEventListener("mouseleave", () => {
      paused = false;
    });

    carousel.addEventListener("wheel", () => hold(1600), { passive: true });
    carousel.addEventListener("touchstart", () => hold(2500), { passive: true });
    carousel.addEventListener("touchend", () => hold(1600), { passive: true });
    carousel.addEventListener("scroll", normalize, { passive: true });

    let dragging = false, startX = 0, startLeft = 0, moved = false;

    carousel.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") {
        return;
      }

      dragging = true; moved = false;
      startX = e.clientX; startLeft = carousel.scrollLeft;
      carousel.classList.add("is-grabbing");
      hold(1e9);
    });

    window.addEventListener("pointermove", (e) => {
      if (!dragging) {
        return;
      }

      const dx = e.clientX - startX;

      if (Math.abs(dx) > 3) {
        moved = true;
      }

      carousel.scrollLeft = startLeft - dx;
      normalize();
    });

    window.addEventListener("pointerup", () => {
      if (!dragging) {
        return;
      }

      dragging = false;
      carousel.classList.remove("is-grabbing");
      hold(1600);
    });

    carousel.addEventListener("click", (e) => {
      if (moved) {
        e.stopPropagation(); e.preventDefault(); moved = false;
      }
    }, true);

    function page() {
      return Math.max(carousel.clientWidth * 0.8, 120);
    }

    function go(delta) {
      hold(1800);

      if (delta < 0 && carousel.scrollLeft + delta < 0) {
        carousel.scrollLeft += half();
      }

      const from = carousel.scrollLeft;
      const to = from + delta;

      if (reduce) {
        carousel.scrollLeft = to; normalize();

        return;
      }

      smoothing = true;

      if (stepRAF) {
        cancelAnimationFrame(stepRAF);
      }

      const t0 = performance.now();
      const T = 480;

      function tween(now) {
        const p = Math.min(1, (now - t0) / T);
        const e = 1 - Math.pow(1 - p, 3); // easeOutCubic

        carousel.scrollLeft = from + (to - from) * e;

        if (p < 1) {
          stepRAF = requestAnimationFrame(tween);
        } else {
          stepRAF = null; smoothing = false; normalize();
        }
      }

      stepRAF = requestAnimationFrame(tween);
    }

    prevBtn.addEventListener("click", () => go(-page()));
    nextBtn.addEventListener("click", () => go(page()));
  }

  // components/rating.js
  const RATING_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2l2.47 6.6 7.04.31-5.52 4.39 1.89 6.79L12 16.2l-5.88 3.89 1.89-6.79-5.52-4.39 7.04-.31z"/></svg>';
  const RATING_DELAY = 600;

  function ratingNumber(value) {
    return String(value).replace(".", ",");
  }

  function ratingValue(raw) {
    const value = parseFloat(raw);

    return value > 0 ? value : null;
  }

  function ratingSummary(result) {
    return result !== null && typeof result === "object" && Number.isInteger(result.count) && (result.count === 0 || Number.isFinite(result.average))
      ? { count: result.count, average: result.average }
      : null;
  }

  function ratingLabel(value, summary = null) {
    const parts = value === null ? [] : ["Tu Valoración: " + ratingNumber(value) + " de 5"];

    if (summary !== null && summary.count > 0) {
      parts.push("Media " + ratingNumber(summary.average.toFixed(1)) + " de 5 · " + summary.count + (summary.count === 1 ? " Valoración" : " Valoraciones"));
    } else if (summary !== null && value === null) {
      parts.push("Todavía sin Valoraciones");
    }

    return parts.join(" · ");
  }

  function ratingStarState(value, index) {
    if (value === null) {
      return "";
    }

    if (value >= index) {
      return "on";
    }

    return value >= index - 0.5 ? "half" : "";
  }

  function ratingStep(value, delta) {
    const next = (value ?? 0) + delta;

    return next > 0 ? Math.min(next, 5) : null;
  }

  function ratingHalf(side, value) {
    const name = ratingNumber(value) + (value === 1 ? " estrella" : " estrellas");

    return '<button type="button" role="radio" class="rating--half-' + side + '" aria-checked="false" data-value="' + value + '" aria-label="' + name + '"></button>';
  }

  function ratingMarkup() {
    let stars = "";

    for (let index = 1; index <= 5; index += 1) {
      stars += '<span class="rating--star">' + RATING_STAR + RATING_STAR + ratingHalf("left", index - 0.5) + ratingHalf("right", index) + "</span>";
    }

    return (
      '<p class="rating--ask">¿Qué te ha parecido?</p>' +
      '<div class="rating--row">' +
      '<button type="button" class="rating--step-minus" aria-label="Restar media estrella" disabled>−</button>' +
      '<div class="rating--stars" role="radiogroup" aria-label="Valora este contenido">' + stars + "</div>" +
      '<button type="button" class="rating--step-plus" aria-label="Sumar media estrella">+</button>' +
      "</div>" +
      '<p class="rating--meta" aria-live="polite"></p>'
    );
  }

  function Rating(root) {
    const identity = trackIdentity(window.location.search, () => window.sessionStorage, () => window.localStorage);
    const config = trackConfig(root, window.location.search);

    if (identity === null || config === null) {
      return;
    }

    root.innerHTML = ratingMarkup();

    const row = root.querySelector(".rating--stars");
    const stars = Array.from(row.children);
    const halves = Array.from(root.querySelectorAll("[role=radio]"));
    const meta = root.querySelector(".rating--meta");
    const minus = root.querySelector(".rating--step-minus");
    const plus = root.querySelector(".rating--step-plus");
    const target = { brand: config.brand, page: config.page, piece: config.piece, title: config.title };
    let mine = null;
    let saved = null;
    let summary = null;
    let busy = false;
    let timer = null;
    let queued = false;

    function args(extra) {
      return { ...target, identity, ...extra };
    }

    // Paint
    function paintStars(value, prefix) {
      stars.forEach((star, position) => {
        const state = ratingStarState(value, position + 1);

        star.classList.toggle(prefix + "on", state === "on");
        star.classList.toggle(prefix + "half", state === "half");
      });
    }

    function paint() {
      paintStars(mine, "is-");

      halves.forEach((half) => {
        half.setAttribute("aria-checked", String(parseFloat(half.dataset.value) === mine));
      });

      meta.textContent = ratingLabel(mine, summary);
      minus.disabled = mine === null;
      plus.disabled = mine === 5;
    }

    function preview(value) {
      row.classList.toggle("is-preview", value !== null);
      paintStars(value, "is-preview-");
    }

    function previewHalf(event) {
      const half = event.target.closest("[data-value]");

      if (half !== null) {
        preview(parseFloat(half.dataset.value));
      }
    }

    // Save
    function save(score) {
      busy = true;
      root.classList.add("is-busy");

      trackPost(config, "rate", args({ score }))
        .then((result) => {
          saved = ratingValue(result && result.mine);
          summary = ratingSummary(result) ?? summary;
        })
        .catch(() => null)
        .finally(() => {
          busy = false;
          root.classList.remove("is-busy");

          if (timer === null && !queued) {
            mine = saved;
          }

          paint();

          if (queued) {
            queued = false;
            flush();
          }
        });
    }

    function flush() {
      timer = null;

      if (busy) {
        queued = true;
      } else if (mine !== saved) {
        save(mine);
      }
    }

    // Vote
    function vote(event) {
      const half = event.target.closest("[data-value]");

      if (busy || half === null) {
        return;
      }

      const picked = parseFloat(half.dataset.value);

      clearTimeout(timer);
      timer = null;
      mine = picked === mine ? null : picked;
      preview(null);
      paint();
      save(mine);
    }

    // Step
    function step(button, other, delta) {
      mine = ratingStep(mine, delta);
      paint();

      if (button.disabled) {
        other.focus();
      }

      clearTimeout(timer);
      queued = false;
      timer = setTimeout(flush, RATING_DELAY);
    }

    minus.addEventListener("click", () => step(minus, plus, -0.5));
    plus.addEventListener("click", () => step(plus, minus, 0.5));
    row.addEventListener("click", vote);
    row.addEventListener("mouseover", previewHalf);
    row.addEventListener("focusin", previewHalf);

    row.addEventListener("mouseleave", () => {
      preview(null);
    });

    row.addEventListener("focusout", (event) => {
      if (!row.contains(event.relatedTarget)) {
        preview(null);
      }
    });

    // Saved Vote
    Promise.allSettled([trackPost(config, "my_rating", args()), trackPost(config, "rating_summary", target)]).then(([own, all]) => {
      if (own.status === "rejected") {
        return;
      }

      mine = ratingValue(own.value);
      saved = mine;
      summary = all.status === "fulfilled" ? ratingSummary(all.value) : null;
      paint();
      root.removeAttribute("hidden");
    });
  }

  // registry.js
  const COMPONENTS = [
    { name: "faq", mount: Faq },
    { name: "header", mount: Header },
    { name: "back-to-top", mount: BackToTop },
    { name: "whatsapp-float", mount: WhatsappFloat },
    { name: "hero-visibility", mount: HeroVisibility },

    { name: "form-loader", mount: FormLoader, bridge: "#form-loader" },
    { name: "bdd-blocks", mount: (el) => BddBlocks(el, mountComponents) },
    { name: "media-track", mount: MediaTrack },
    { name: "optional", mount: Optional },
    { name: "audio-player", mount: AudioPlayer },
    { name: "media-toggle", mount: MediaToggle },
    { name: "series", mount: Series },
    { name: "countdown", mount: Countdown },
    { name: "timezone-rotator", mount: TimezoneRotator },
    { name: "carousel-loop", mount: CarouselLoop },
    { name: "carousel-lightbox", mount: CarouselLightbox },
    { name: "carousel-navigation", mount: CarouselNavigation },
    { name: "rating", mount: Rating },
  ];

  const SERVICES = [
    SmoothScroll,
    RevealOnScroll,
    ScrollDirection,
    TabVisibility,
    PriceSwitch,
  ];

  function mountComponents(root = document) {
    for (const { name, mount, bridge } of COMPONENTS) {
      const selector = bridge
        ? `[data-component~="${name}"], ${bridge}`
        : `[data-component~="${name}"]`;

      const found = Array.from(root.querySelectorAll(selector));
      const elements = root.matches?.(selector) ? [root, ...found] : found;

      elements.forEach((element) => {
        const mounted = (element.dataset.lpMounted || "").split(" ");

        if (mounted.includes(name)) {
          return;
        }

        element.dataset.lpMounted = mounted.concat(name).join(" ").trim();

        try {
          mount(element);
        } catch (error) {
          console.error(error);
        }
      });
    }
  }

  function boot(root = document) {
    mountComponents(root);

    for (const service of SERVICES) {
      service();
    }
  }

  // main.js
  window.LP_BRAND = BRAND;
  boot();
})();

// Catalogue Links
(function () {
  const pages = {
    websites: ["inicio", "que-somos", "como-trabajamos", "clases-presencial", "clases-presencial-horarios", "clases-online", "formacion", "formacion-pago", "formacion-gracias", "aviso-legal", "politica-de-privacidad", "politica-de-cookies"],
    landings: ["clase-prueba", "clase-prueba-reserva", "clase-prueba-gracias"],
  };
  const root = window.GLOBAL_VARS && window.GLOBAL_VARS.are_root_url;

  if (!root || !/\/index\.html$/.test(location.pathname)) {
    return;
  }

  window.addEventListener("load", () => {
    document.querySelectorAll(`a[href^="${root}"]`).forEach((link) => {
      const url = new URL(link.href);
      const slug = url.pathname.replace(/^\/+|\/+$/g, "").replace(/\//g, "-") || "inicio";

      const collection = Object.keys(pages).find((key) => pages[key].includes(slug));

      if (collection) {
        link.href = `../../${collection}/${slug}/index.html${url.search}${url.hash}`;
      }
    });
  });
})();
