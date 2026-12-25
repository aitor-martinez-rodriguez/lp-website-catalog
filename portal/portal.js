(() => {
  "use strict";

  // What a manifest without a `portal` key (schema 4 and earlier) renders: today's portal.
  const DEFAULT_PORTAL = {
    title: "Workspace",
    hide: [],
    recent: 8,
    home: "auto",
    collections: {
      landings: { label: "Landings", singular: "Landing" },
      websites: { label: "Websites", singular: "Website" },
    },
    footer: { text: "© {year} {name}. Todos los Derechos Reservados.", credit: true, support: null },
  };

  const VIEWS = ["active", "all", "archived"];
  const VIEW_LABELS = { active: "Activas", all: "Todas", archived: "Archivadas" };
  const VIEW_KEY = "lp-portal-view";

  function metaContent(n) {
    const el = document.querySelector(`meta[name="${n}"]`);

    return el ? el.getAttribute("content") : null;
  }

  const SCOPE = metaContent("portal-scope") || null;
  const BASE = metaContent("portal-base") || "";

  function withBase(h) {
    return h ? BASE + h : h;
  }

  const state = { manifest: null, portal: DEFAULT_PORTAL, build: null, q: "", typed: false, searchOpen: false, view: storedView() };

  function storedView() {
    try {
      const v = localStorage.getItem(VIEW_KEY);

      return VIEWS.includes(v) ? v : "active";
    } catch {
      return "active";
    }
  }

  function rememberView(v) {
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch { /* ignore */ }
  }

  function canAutofocus() {
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  function $(s, r = document) {
    return r.querySelector(s);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // The `portal` the manifest declares, each missing value filled in with today's. The build resolves every
  // setting, so the fallbacks only matter for a manifest that predates them.
  function portalSettings(manifest) {
    const p = manifest && manifest.portal && typeof manifest.portal === "object" ? manifest.portal : {};
    const f = p.footer && typeof p.footer === "object" ? p.footer : {};
    const s = f.support && typeof f.support === "object" ? f.support : {};

    return {
      title: p.title || DEFAULT_PORTAL.title,
      hide: Array.isArray(p.hide) ? p.hide : DEFAULT_PORTAL.hide,
      recent: Number.isInteger(p.recent) && p.recent >= 0 ? p.recent : DEFAULT_PORTAL.recent,
      home: p.home === "brands" ? "brands" : DEFAULT_PORTAL.home,
      collections: { ...DEFAULT_PORTAL.collections, ...(p.collections && typeof p.collections === "object" ? p.collections : {}) },
      footer: {
        text: f.text || DEFAULT_PORTAL.footer.text,
        credit: f.credit !== false,
        support: s.label && s.href ? { label: s.label, href: s.href } : null,
      },
    };
  }

  function hides(item) {
    return state.portal.hide.includes(item);
  }

  function collLabel(c) {
    const declared = state.portal.collections[c];

    return declared && declared.label ? declared.label : c.charAt(0).toUpperCase() + c.slice(1);
  }

  function collSingular(c) {
    const declared = state.portal.collections[c];

    return declared && declared.singular ? declared.singular : collLabel(c);
  }

  function titleCase(s) {
    return String(s)
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function relTime(iso) {
    if (!iso) {
      return "";
    }

    const t = new Date(iso).getTime();

    if (Number.isNaN(t)) {
      return "";
    }

    const s = Math.max(0, (Date.now() - t) / 1000);

    if (s < 60) {
      return "hace un momento";
    }

    if (s < 3600) {
      const n = Math.floor(s / 60);

      return `hace ${n} min`;
    }

    if (s < 86400) {
      const n = Math.floor(s / 3600);

      return `hace ${n} h`;
    }

    if (s < 604800) {
      const n = Math.floor(s / 86400);

      return `hace ${n} ${n === 1 ? "día" : "días"}`;
    }

    if (s < 2629800) {
      const n = Math.floor(s / 604800);

      return `hace ${n} sem`;
    }

    if (s < 31557600) {
      const n = Math.floor(s / 2629800);

      return `hace ${n} ${n === 1 ? "mes" : "meses"}`;
    }

    const n = Math.floor(s / 31557600);

    return `hace ${n} ${n === 1 ? "año" : "años"}`;
  }

  function absDate(iso) {
    try {
      return new Date(iso).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return iso || "";
    }
  }

  const ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  };

  // Brand Mark
  function markChip(mark, extraClass = "") {
    const acc = mark.accent ? `--accent:${esc(mark.accent)};` : "";

    if (mark.src) {
      const on = mark.on === "light" || mark.on === "tile" ? mark.on : "dark";

      return `<span class="mark mark--${esc(on)} ${extraClass}" style="${acc}" data-mono="${esc(mark.monogram || "")}">
        <img src="${esc(withBase(mark.src))}" alt="" onerror="this.parentNode.classList.add('mark--mono');this.parentNode.textContent=this.parentNode.dataset.mono;" />
      </span>`;
    }

    return `<span class="mark mark--mono ${extraClass}" style="${acc}">${esc(mark.monogram || "?")}</span>`;
  }

  function cardMark(b, extraClass = "") {
    return markChip({
      src: b.cardLogo || b.logo, on: b.cardLogo ? b.cardLogoOn : b.logoOn,
      monogram: b.monogram, accent: b.accent,
    }, extraClass);
  }

  function navMark(b) {
    return markChip({
      src: b.logo, on: b.logoOn, monogram: b.monogram, accent: b.accent,
    });
  }

  function wsMark(c) {
    if (!c.mark) {
      return "";
    }

    return markChip({
      src: c.mark, on: c.markOn, accent: c.accent,
    });
  }

  // Theme and Fonts
  function applyTheme(theme) {
    if (!theme) {
      return;
    }

    if (theme.scheme) {
      document.documentElement.style.colorScheme = theme.scheme;
    }

    if (theme.title) {
      const t = theme.title;

      if (t.family) {
        document.documentElement.style.setProperty("--title-family", t.family);
      }

      if (t.weight) {
        document.documentElement.style.setProperty("--title-weight", String(t.weight));
      }

      if (t.spacing) {
        document.documentElement.style.setProperty("--title-spacing", t.spacing);
      }
    }

    for (const [cssVar, value] of Object.entries(theme.vars || {})) {
      document.documentElement.style.setProperty(cssVar, value);
    }

    const ink = theme.vars && theme.vars["--ink"];

    if (ink) {
      let meta = $('meta[name="theme-color"]', document.head);

      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "theme-color");
        document.head.appendChild(meta);
      }

      meta.setAttribute("content", ink);
    }
  }

  function injectFonts(fonts) {
    if (!Array.isArray(fonts)) {
      return;
    }

    const seen = new Set([...document.head.querySelectorAll("link")].map((l) => l.href));
    const tmp = document.createElement("div");

    for (const tag of fonts) {
      tmp.innerHTML = tag;
      const link = tmp.firstElementChild;

      if (!link || link.tagName !== "LINK") {
        continue;
      }

      if (link.href && seen.has(link.href)) {
        continue;
      }

      if (link.href) {
        seen.add(link.href);
      }

      document.head.appendChild(link);
    }
  }

  // Data Helpers
  function isArchived(p) {
    return p.status === "archived";
  }

  function inView(p) {
    if (state.view === "all") {
      return true;
    }

    return state.view === "archived" ? isArchived(p) : !isArchived(p);
  }

  function visiblePages() {
    return (state.manifest.pages || []).filter(inView);
  }

  function recentEntries(pages) {
    const out = [];

    for (const p of pages) {
      out.push({ page: p, variant: null, at: p.contentUpdatedAt });

      for (const v of p.variants || []) {
        out.push({ page: p, variant: v, at: v.contentUpdatedAt || p.contentUpdatedAt });
      }
    }

    return out.sort((a, b) => new Date(b.at) - new Date(a.at));
  }

  function matches(p, q) {
    if (!q) {
      return true;
    }

    const vlabels = (p.variants || []).map((v) => v.label).join(" ");
    const tags = (p.tags || []).join(" ");
    const hay = `${p.title} ${p.slug} ${p.route || ""} ${p.brand} ${p.description || ""} ${p.group || ""} ${p.subgroup || ""} ${tags} ${vlabels}`.toLowerCase();

    return q.split(/\s+/).every((t) => hay.includes(t));
  }

  function groupBy(arr, keyFn) {
    const map = new Map();

    for (const x of arr) {
      const k = keyFn(x);

      if (!map.has(k)) {
        map.set(k, []);
      }

      map.get(k).push(x);
    }

    return map;
  }

  // Rows
  // The copy button hands out the page's public address when it has one (an absolute URL, so no base), else
  // its preview. A variant has no public address of its own and always copies its preview.
  function actions(previewHref, pasteHref, publicHref = null) {
    const pv = withBase(previewHref), pa = withBase(pasteHref);

    const paste = pa
      ? `<a class="row--act row--act-i" href="${esc(pa)}" title="Enlace al Paste de GoHighLevel">${ICON.clipboard}</a>`
      : "";

    const copyHref = publicHref || (pv ? new URL(pv, location.href).href : "");

    const copy = copyHref
      ? `<button class="row--act row--act-i" data-copy="${esc(copyHref)}" title="${publicHref ? "Copiar Enlace Público de la Página" : "Copiar Enlace de la Página"}">${ICON.link}</button>`
      : "";

    return `<span class="row--acts">${paste}${copy}</span><a class="row--go" href="${esc(pv)}" aria-label="Abrir preview">→</a>`;
  }

  function whereCell(route, folder) {
    return `<span class="row--where"><span class="row--slug">${esc(route)}</span>${
      folder ? `<span class="row--folder" title="Carpeta en el repositorio">${esc(folder)}</span>` : ""
    }</span>`;
  }

  function metaCell(inner) {
    return `<span class="row--meta">${inner}</span>`;
  }

  function brandChip(p, opts) {
    const b = opts.brand ? (state.manifest.brands || []).find((x) => x.id === p.brand) : null;

    return b ? cardMark(b, "mark--xs") : "";
  }

  function collTag(p, opts) {
    return opts.tag ? `<span class="rtag rtag--${esc(p.collection)}">${esc(collLabel(p.collection))}</span>` : "";
  }

  function timeCell(iso) {
    return `<time class="row--time" title="${esc(absDate(iso))}">${esc(relTime(iso))}</time>`;
  }

  function archBadge(p) {
    return isArchived(p) ? '<span class="rtag rtag--archived">Archivada</span>' : "";
  }

  function archClass(p) {
    return isArchived(p) ? " row--archived" : "";
  }

  function pageRow(p, opts = {}) {
    const route = p.route || `/${p.slug}`;
    const folderDiffers = route.replace(/^\//, "") !== p.slug;

    const where = whereCell(route, folderDiffers && !hides("folder") ? p.slug : "");

    return `<li class="row${archClass(p)}" data-brand="${esc(p.brand)}" data-collection="${esc(p.collection)}">
      <a class="row--link" href="${esc(withBase(p.previewHref))}">${brandChip(p, opts)}<span class="row--name">${esc(p.title)}</span>${where}</a>
      <div class="row--side">${metaCell(collTag(p, opts) + archBadge(p) + timeCell(p.contentUpdatedAt))}${actions(p.previewHref, p.pasteHref, p.publicHref)}</div>
    </li>`;
  }

  function variantRow(p, v, opts = {}) {
    return `<li class="row row--variant${opts.flat ? " row--variant-flat" : ""}${archClass(p)}" data-brand="${esc(p.brand)}" data-collection="${esc(p.collection)}">
      <a class="row--link" href="${esc(withBase(v.previewHref))}">${brandChip(p, opts)}<span class="row--name">${esc(v.label)}</span>${whereCell(p.slug + "-" + v.suffix, "")}</a>
      <div class="row--side">${metaCell(collTag(p, opts) + (opts.flat ? archBadge(p) : "") + timeCell(v.contentUpdatedAt || p.contentUpdatedAt))}${actions(v.previewHref, v.pasteHref)}</div>
    </li>`;
  }

  function pageRows(p, opts = {}) {
    let out = pageRow(p, opts);

    for (const v of p.variants || []) {
      out += variantRow(p, v, opts);
    }

    return out;
  }

  function dsRow(brand) {
    return `<li class="row row--ds">
      <a class="row--link" href="${esc(withBase(brand.designSystemHref))}"><span class="row--name">Sistema de Diseño</span>${whereCell("design-system", "")}</a>
      <div class="row--side"><a class="row--go" href="${esc(withBase(brand.designSystemHref))}" aria-label="Abrir">→</a></div>
    </li>`;
  }

  function colHead(title, count, soft, meta) {
    return `<div class="col--head"><h2 class="col--title${soft ? " col--title-soft" : ""}">${esc(title)}</h2>${count != null ? `<span class="col--count">${count}</span>` : ""}${meta ? `<span class="col--meta">${meta}</span>` : ""}</div>`;
  }

  // The rank of the page's group; a manifest that predates ranks falls back to the page's own order.
  function rankOf(p) {
    return Number.isFinite(p.groupRank) ? p.groupRank : p.order;
  }

  function collectionSection(brand, brandPages, collection) {
    const cp = brandPages.filter((p) => p.collection === collection).sort((a, b) => (rankOf(a) - rankOf(b)) || (a.order - b.order));

    if (!cp.length) {
      return "";
    }

    const collapsed = new Set(brand.collapsedGroups || []);
    let inner = "";

    for (const [group, gp] of groupBy(cp, (p) => p.group || "")) {
      let rows = "";

      for (const [sub, sp] of groupBy(gp, (p) => p.subgroup || "")) {
        let list = "";

        for (const [folder, fp] of groupBy(sp, (p) => p.folder || "")) {
          const items = `<ul class="list">${fp.map((p) => pageRows(p)).join("")}</ul>`;

          list += folder ? `<h5 class="fld--title">${esc(folder)}/</h5>${items}` : items;
        }

        rows += sub ? `<h4 class="sub--title">${esc(sub)}</h4>${list}` : list;
      }

      inner += group
        ? `<details class="grp"${collapsed.has(group) ? "" : " open"}><summary class="grp--title"><span class="grp--chev">${ICON.chevron}</span>${esc(group)}<span class="grp--count">${gp.length}</span></summary>${rows}</details>`
        : `<div class="grp">${rows}</div>`;
    }

    return `<section class="col">${colHead(collLabel(collection), cp.length)}${inner}</section>`;
  }

  function brandCard(b, pages) {
    const bp = pages.filter((p) => p.brand === b.id);

    const parts = state.manifest.collections
      .map((c) => ({ c, n: bp.filter((p) => p.collection === c).length }))
      .filter((x) => x.n > 0)
      .map((x) => `${x.n} ${x.n === 1 ? collSingular(x.c) : collLabel(x.c)}`);

    const meta = parts.join(" | ")
      || (!bp.length && b.designSystemHref ? "Sistema de Diseño" : `${bp.length} página${bp.length === 1 ? "" : "s"}`);

    return `<a class="brandcard" href="${esc(withBase(b.id + "/"))}" style="${b.accent ? `--accent:${esc(b.accent)}` : ""}">
      ${cardMark(b)}
      <span class="brandcard--body"><span class="brandcard--name">${esc(b.name)}</span><span class="brandcard--count">${esc(meta)}</span></span>
      <span class="brandcard--go">→</span>
    </a>`;
  }

  // The owner's brand grid: the brands no listed client owns come first under "Marcas", then one section per
  // client in declaration order. A manifest without `clients` gives today's single section, and so does a
  // client tree, where `clients` is empty and every brand counts as unclaimed. An empty section is not drawn.
  function brandSections(brands, pages) {
    const clients = Array.isArray(state.manifest.clients) ? state.manifest.clients : [];
    const listed = new Set(clients.map((c) => c.id));

    const sections = [
      { title: "Marcas", brands: brands.filter((b) => !listed.has(b.client)) },
      ...clients.map((c) => ({ title: c.name || c.id, brands: brands.filter((b) => b.client === c.id) })),
    ];

    return sections
      .filter((s) => s.brands.length)
      .map((s) => `<section class="col">${colHead(s.title, s.brands.length)}<div class="brands">${s.brands.map((b) => brandCard(b, pages)).join("")}</div></section>`)
      .join("");
  }

  // The footer text, the workspace's support link and the Innki credit. All of it but the credit's own
  // markup comes from workspace.json, so every value goes through esc().
  function footer(name) {
    const f = state.portal.footer;
    const values = { year: String(new Date().getFullYear()), name };

    // A name that ends in a period ("Acme S.L.") swallows the period after it, so it never reads "S.L.. Todos".
    const text = f.text.replace(/\{(year|name)\}(\.?)/g, (_match, key, dot) => {
      const value = String(values[key]);

      return value + (dot && value.endsWith(".") ? "" : dot);
    });

    const parts = [`<span>${esc(text)}</span>`];

    if (f.support) {
      const external = /^https?:/i.test(f.support.href) ? ' target="_blank" rel="noopener noreferrer"' : "";

      parts.push(`<a class="foot--support" href="${esc(f.support.href)}"${external}>${esc(f.support.label)}</a>`);
    }

    if (f.credit) {
      parts.push('<a class="foot--credit" href="https://www.innki.tech" target="_blank" rel="noopener noreferrer">Diseño &amp; Desarrollo por Innki Tech</a>');
    }

    return `<footer class="foot">\n          ${parts.join("\n          ")}\n        </footer>`;
  }

  function render() {
    const m = state.manifest;
    const q = state.q.trim().toLowerCase();

    const vis = visiblePages();

    const brands = (m.brands || []).filter((b) =>
      vis.some((p) => p.brand === b.id)
      || (!q && state.view !== "archived" && b.designSystemHref && !m.pages.some((p) => p.brand === b.id)));

    const multi = brands.length > 1;
    const cards = !SCOPE && (multi || (state.portal.home === "brands" && brands.length > 0));

    const ctx = state.ctx || {};

    const barBrand = ctx.brandMark
      ? (() => {
        const b = ctx.brandMark;
        const comp = b.bar || { mark: !b.wordmark, logo: !!b.wordmark, text: !b.wordmark };
        const wmSrc = b.wordmark && b.wordmark.src;
        const wmH = b.wordmark && Number(b.wordmark.height) > 0 ? ` style="height:${Number(b.wordmark.height)}px"` : "";

        return [
          comp.mark ? navMark(b) : "",
          comp.logo && wmSrc
            ? `<img class="bar--logo bar--logo-wide" src="${esc(withBase(wmSrc))}"${wmH} alt="${esc(ctx.name || "")}" onerror="this.remove()" />`
            : "",
          comp.text ? `<span class="bar--name">${esc(ctx.name || "")}</span>` : "",
        ].join("") || `<span class="bar--name">${esc(ctx.name || "")}</span>`;
      })()
      : (ctx.logo && ctx.logoWordmark)
        ? `${wsMark(ctx)}<img class="bar--logo bar--logo-wide" src="${esc(withBase(ctx.logo))}"${Number(ctx.logoHeight) > 0 ? ` style="height:${Number(ctx.logoHeight)}px"` : ""} alt="${esc(ctx.name || "")}" onerror="this.remove()" />`
        : ctx.logo
          ? `${wsMark(ctx)}<img class="bar--logo" src="${esc(withBase(ctx.logo))}" alt="${esc(ctx.name || "")}" onerror="this.remove()" /><span class="bar--name">${esc(ctx.name || "")}</span>`
          : `<span class="bar--dot"></span><span class="bar--name">${esc(ctx.name || titleCase(m.workspace || "Workspace"))}</span>`;

    const allBrands = SCOPE
      ? `<a class="bar--home" href="${esc(BASE || "../")}" title="Inicio" aria-label="Inicio">${ICON.home}</a>`
      : "";

    let body = "";

    function viewFilter() {
      if (!state.archivedAnywhere || !m.pages.length) {
        return "";
      }

      const n = {
        all: m.pages.length,
        active: m.pages.filter((p) => !isArchived(p)).length,
        archived: m.pages.filter(isArchived).length,
      };

      // An empty option is disabled, not hidden: that a brand has archived
      // nothing is worth saying, and a dead one that still clicks would strand
      // the reader on an empty catalog.
      function opt(v) {
        return `<button type="button" class="filt--opt${state.view === v ? " is-on" : ""}" data-view="${v}"` +
          `${n[v] ? "" : " disabled"} aria-pressed="${state.view === v}">` +
          `${esc(VIEW_LABELS[v])}<span class="filt--n">${n[v]}</span></button>`;
      }

      return `<div class="filt" role="group" aria-label="Filtrar por estado">${VIEWS.map(opt).join("")}</div>`;
    }

    function recientes(opts) {
      const limit = state.portal.recent;
      const entries = recentEntries(vis);

      // A list that would hold the whole catalog is the catalog again, and one date tells nothing apart.
      if (limit === 0 || entries.length <= limit || new Set(entries.map((e) => e.at)).size <= 1) {
        return "";
      }

      const recent = entries.slice(0, limit);
      const sha = state.build && state.build.commit && !hides("build") ? ` · <code>${esc(state.build.commit)}</code>` : "";
      const meta = state.build ? `Actualizado ${esc(relTime(state.build.generatedAt))}${sha}` : "";

      const rows = recent
        .map((e) => (e.variant ? variantRow(e.page, e.variant, { ...opts, flat: true }) : pageRow(e.page, opts)))
        .join("");

      return `<section class="col col--recent">${colHead("Recientes", null, true, meta)}<ul class="list">${rows}</ul></section>`;
    }

    if (q) {
      const hits = vis.filter((p) => matches(p, q));

      if (hits.length) {
        body = `<section class="col">${colHead("Resultados", hits.length)}<ul class="list">${hits.map((p) => pageRows(p, { tag: true, brand: multi })).join("")}</ul></section>`;
      } else {
        const hidden = (m.pages || []).filter((p) => !inView(p) && matches(p, q)).length;

        body = `<div class="state"><h3>Sin resultados</h3><p>${
          hidden
            ? `${hidden === 1 ? "Hay 1 página que coincide" : `Hay ${hidden} páginas que coinciden`} fuera de este filtro. <button type="button" class="state--link" data-view="all">Buscar en todas</button>`
            : "Prueba otra búsqueda o pulsa <code>Esc</code>."
        }</p></div>`;
      }
    } else if (cards) {
      body += brandSections(brands, vis);
      body += recientes({ tag: true, brand: true });
    } else {
      body += recientes({ tag: true, brand: multi });

      for (const brand of brands) {
        const bp = vis.filter((p) => p.brand === brand.id);
        let sections = "";

        for (const c of m.collections) {
          sections += collectionSection(brand, bp, c);
        }

        if (brand.designSystemHref) {
          sections += `<section class="col">${colHead("Diseño", null)}<ul class="list">${dsRow(brand)}</ul></section>`;
        }

        if (!sections) {
          continue;
        }

        body += `<section class="brand">${sections}</section>`;
      }
    }

    $("#app").innerHTML = `
      <header class="bar${state.searchOpen ? " is-searching" : ""}"><div class="bar--in">
        <a class="bar--brand" href="${esc(BASE || "./")}" title="Inicio del catálogo">${barBrand}</a>
        <button class="bar--find" type="button" title="Buscar" aria-label="Buscar" aria-expanded="${state.searchOpen}">${ICON.search}</button>
        <div class="bar--search">
          ${ICON.search}
          <input id="q" type="search" placeholder="Buscar…" value="${esc(state.q)}" autocomplete="off" spellcheck="false" />
          <kbd>/</kbd>
          <button class="bar--close" type="button" title="Cerrar la búsqueda" aria-label="Cerrar la búsqueda">${ICON.close}</button>
        </div>
        ${allBrands}
      </div></header>
      <main class="wrap" id="top">
        ${viewFilter()}
        ${body}
        ${footer(state.wsName || titleCase(m.workspace || "Workspace"))}
      </main>`;

    const input = $("#q");

    if (input && (state.typed || canAutofocus())) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  // Events
  let timer = null;

  document.addEventListener("input", (e) => {
    if (e.target.id !== "q") {
      return;
    }

    clearTimeout(timer);
    const v = e.target.value;

    state.typed = true;
    timer = setTimeout(() => {
      state.q = v; render();
    }, 110);
  });

  document.addEventListener("click", async (e) => {
    if (e.target.closest(".bar--find")) {
      state.searchOpen = true; state.typed = true; render();

      return;
    }

    if (e.target.closest(".bar--close")) {
      state.searchOpen = false; state.typed = false; state.q = ""; render();

      return;
    }

    const viewBtn = e.target.closest("button[data-view]");

    if (viewBtn) {
      state.view = viewBtn.dataset.view;
      rememberView(state.view);
      render();

      return;
    }

    const copyBtn = e.target.closest("button[data-copy]");

    if (copyBtn) {
      e.preventDefault();

      try {
        await copyText(copyBtn.dataset.copy);
        copyBtn.classList.add("is-copied");
        setTimeout(() => copyBtn.classList.remove("is-copied"), 1300);
      } catch { /* ignore */ }
    }
  });

  document.addEventListener("keydown", (e) => {
    function openSearch() {
      state.typed = true;

      if (state.searchOpen) {
        $("#q")?.focus();
      } else {
        state.searchOpen = true; render();
      }
    }

    if (e.key === "/" && document.activeElement.id !== "q") {
      e.preventDefault(); openSearch();
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); openSearch();
    }

    if (e.key === "Escape" && document.activeElement.id === "q") {
      state.q = ""; state.searchOpen = false; render();
    }
  });

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    const ta = document.createElement("textarea");

    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();

    try {
      document.execCommand("copy");
    } finally {
      ta.remove();
    }
  }

  async function boot() {
    try {
      const res = await fetch(`${BASE}manifest.json`, { cache: "no-cache" });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      state.manifest = await res.json();
      state.portal = portalSettings(state.manifest);

      state.build = await fetch(`${BASE}build.json`, { cache: "no-cache" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      state.allBrandsCount = (state.manifest.brands || []).length;

      // Whether an archive exists is a fact about the workspace; how many pages
      // are in it is a fact about the catalog being looked at. Read before the
      // scope filter, so the control does not vanish on the one brand that has
      // archived nothing.
      state.archivedAnywhere = (state.manifest.pages || []).some(isArchived);

      if (SCOPE) {
        state.manifest = {
          ...state.manifest,
          brands: (state.manifest.brands || []).filter((b) => b.id === SCOPE),
          pages: (state.manifest.pages || []).filter((p) => p.brand === SCOPE),
        };
      }

      // A remembered view this catalog cannot fill paints an empty page:
      // archived where nothing is, active in a brand entirely retired.
      if (!(state.manifest.pages || []).some(inView)) {
        state.view = "all";
      }

      const b0 = (state.manifest.brands || [])[0] || {};
      const wt = state.manifest.workspaceTheme || {};

      state.ctx = SCOPE
        ? { pal: { vars: b0.vars, scheme: b0.scheme, title: b0.title },
          name: b0.name, brandMark: b0 }
        : { pal: { vars: wt.vars, scheme: wt.scheme, title: wt.title },
          name: wt.name, logo: wt.logo, logoWordmark: !!wt.logoWordmark,
          logoHeight: wt.logoHeight, mark: wt.mark, markOn: wt.markOn, accent: wt.accent };

      state.wsName = wt.name || titleCase(state.manifest.workspace || "Workspace");
      applyTheme(state.ctx.pal);
      injectFonts(SCOPE ? state.manifest.theme && state.manifest.theme.fonts : wt.fonts);
      const wsName = wt.name || titleCase(state.manifest.workspace || "Workspace");

      document.title = SCOPE && b0.name && b0.name !== wsName
        ? `${state.portal.title} ${b0.name} | ${wsName}`
        : `${state.portal.title} | ${wsName}`;

      render();

      const btt = document.createElement("button");

      btt.className = "btt";
      btt.title = "Volver arriba";
      btt.setAttribute("aria-label", "Volver arriba");
      btt.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>';
      btt.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
      document.body.appendChild(btt);
      window.addEventListener("scroll", () => {
        btt.classList.toggle("is-visible", window.scrollY > 480);
      }, { passive: true });
    } catch (err) {
      $("#app").innerHTML = `<div class="state">
        <h3>No se pudo cargar el catálogo</h3>
        <p>Vuelve a intentarlo en unos segundos.</p>
        <button type="button" class="state--reload" onclick="location.reload()">Recargar</button>
      </div>`;
    }
  }

  boot();
})();
