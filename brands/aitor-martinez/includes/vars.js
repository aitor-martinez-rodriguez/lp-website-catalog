(function () {
  const RE_TOKEN =
    /\{\{\s*([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)+)\s*\}\}/g;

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

  function lookup(path, VALUES) {
    const segs = path.split(".");

    if (segs[0] === "right_now") {
      return rightNow(segs[1]);
    }

    if (segs[0] === "now" && segs[1] === "year") {
      return rightNow("year");
    }

    if (segs[0] === "custom_values") {
      const key = segs.slice(1).join(".");

      return Object.prototype.hasOwnProperty.call(VALUES, key) ? VALUES[key] : undefined;
    }

    let cur = VALUES;

    for (const seg of segs) {
      if (!cur || typeof cur !== "object"
          || !Object.prototype.hasOwnProperty.call(cur, seg)) {
        return undefined;
      }

      cur = cur[seg];
    }

    return cur !== null && typeof cur === "object" ? undefined : cur;
  }

  function replacer(VALUES) {
    return (str) =>
      str.replace(RE_TOKEN, (full, path) => {
        const value = lookup(path, VALUES);

        return value === undefined ? full : value;
      });
  }

  function walk(node, replace) {
    if (node.nodeType === Node.TEXT_NODE) {
      const next = replace(node.nodeValue);

      if (next !== node.nodeValue) {
        node.nodeValue = next;
      }

      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName;

      if (tag === "SCRIPT" || tag === "STYLE") {
        return;
      }

      ["href", "src", "action", "content", "data-src", "poster"].forEach((attr) => {
        if (node.hasAttribute(attr)) {
          const next = replace(node.getAttribute(attr));

          if (next !== node.getAttribute(attr)) {
            node.setAttribute(attr, next);
          }
        }
      });
    }

    node.childNodes.forEach((child) => walk(child, replace));
  }

  function apply(VALUES) {
    const replace = replacer(VALUES);

    function run() {
      walk(document.documentElement, replace);
      document.title = replace(document.title);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run);
    } else {
      run();
    }
  }

  const VARS = window.GLOBAL_VARS;

  if (!VARS) {
    return;
  }

  apply(VARS);
})();
