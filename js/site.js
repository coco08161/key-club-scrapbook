/* Shared by every public page: small DOM helpers, loading content, header and footer. */
(function () {
  var C = window.KC_CONFIG || {}, SAMPLE = window.KC_SAMPLE;
  var base = (C.supabaseUrl || "").trim().replace(/\/+$/, "");
  var KC = window.KC = { live: !!(base && C.supabaseKey), base: base };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  KC.reduced = function () { return reduced.matches; };

  /* ---------- Build elements. Text always goes in as text, never as HTML ---------- */
  var h = KC.h = function (tag, props) {
    var el = document.createElement(tag), kids = [].slice.call(arguments, 2);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "vars") Object.keys(v).forEach(function (n) { el.style.setProperty(n, v[n]); });
      else if (k in el && typeof v === "boolean") el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    (function add(list) { list.forEach(function (c) { if (Array.isArray(c)) add(c); else if (c || c === 0) el.append(c); }); })(kids);
    return el;
  };
  KC.paras = function (text) { return String(text || "").split(/\n\s*\n/).filter(function (t) { return t.trim(); }).map(function (t) { return h("p", {}, t.trim()); }); };
  KC.fill = function (el) { el.replaceChildren.apply(el, [].slice.call(arguments, 1).flat(3).filter(Boolean)); };

  /* ---------- Pictures: only our own artwork or our own photo storage ---------- */
  KC.src = function (s) {
    s = String(s || "");
    if (/^assets\/art\/[\w-]+\.(webp|svg)$/.test(s)) return s;
    if (base && s.indexOf(base + "/storage/v1/object/public/photos/") === 0) return s;
    return "";
  };
  var art = KC.art = function (n) { return "assets/art/" + n; };
  KC.sticker = function (n, turn, cls) { return h("img", { class: "sticker " + (cls || ""), src: art("st-" + n + ".webp"), alt: "", width: 260, height: 260, vars: { "--r": (turn || 0) + "deg" } }); };
  var FIX = {
    tape: function () { return h("span", { class: "tape" }); },
    tapeB: function () { return h("span", { class: "tape b", vars: { "--tr": "4deg" } }); },
    tapeW: function () { return h("span", { class: "tape w", vars: { "--tr": "-5deg" } }); },
    pin: function () { return h("img", { class: "pin", src: art("pin-blue.svg"), alt: "", width: 250, height: 324 }); },
    pinY: function () { return h("img", { class: "pin", src: art("pin-yellow.svg"), alt: "", width: 250, height: 324 }); },
    pinW: function () { return h("img", { class: "pin", src: art("pin-white.svg"), alt: "", width: 250, height: 324 }); },
    clip: function () { return h("img", { class: "clip", src: art("clip.webp"), alt: "", width: 90, height: 220 }); }
  };
  KC.fix = function (n) { return FIX[n](); };
  KC.polaroid = function (p, o) {
    o = o || {};
    var src = KC.src(p && p.src), cap = (p && p.caption) || "";
    var img = src ? h("img", { src: src, alt: (p.alt || cap || ""), loading: o.eager ? "eager" : "lazy", decoding: "async" }) : null;
    if (img) img.addEventListener("error", function () { img.src = art("st-camera.webp"); img.style.objectFit = "contain"; }, { once: true });
    var inside = [o.fix && FIX[o.fix](), img, h(o.onclick ? "span" : "figcaption", { class: "cap" }, cap)];
    if (!o.onclick) return h("figure", { class: "polaroid", vars: o.turn !== undefined ? { "--r": o.turn + "deg" } : {} }, inside);
    var b = h("button", { type: "button", class: "polaroid", vars: o.turn !== undefined ? { "--r": o.turn + "deg" } : {}, onclick: o.onclick, "aria-label": "Open photo: " + (cap || p.alt || "photo") }, h("figure", {}, inside.slice(0, 2), h("figcaption", {}, cap)));
    return b;
  };

  /* ---------- Dates ---------- */
  var MON = KC.months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  KC.date = function (iso) { var p = String(iso).split("-"); return new Date(+p[0], p[1] - 1, +p[2]); };
  KC.iso = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  KC.long = function (iso) { return KC.date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }); };
  KC.stamp = function (iso, year) { var d = KC.date(iso); return MON[d.getMonth()].slice(0, 3) + " " + d.getDate() + (year ? " " + d.getFullYear() : ""); };
  KC.time = function (t) { if (!t) return ""; var p = t.split(":"), n = +p[0]; return (n % 12 || 12) + (p[1] === "00" ? "" : ":" + p[1]) + (n < 12 ? " AM" : " PM"); };
  KC.times = function (r) { return r.start_time ? KC.time(r.start_time) + (r.end_time ? " to " + KC.time(r.end_time) : "") : "All day"; };
  KC.schoolYear = function (iso) { var d = KC.date(iso), y = d.getFullYear() - (d.getMonth() < 7 ? 1 : 0); return y + "–" + (y + 1); };   // a school year starts in August
  KC.eventKinds = { service: "Community service", fundraiser: "Fundraisers", school: "School events", environment: "Environment", club: "Club activities" };
  KC.calKinds = { meeting: "Meetings", volunteer: "Volunteering", school: "School events", fundraiser: "Fundraisers", deadline: "Deadlines", keyclub: "Key Club dates", district: "District and division" };

  /* ---------- Content: database first, last saved copy while it loads, starter content if not connected ---------- */
  var QUERY = {
    content: "site_content?select=key,value",
    events: "events?select=id,title,event_date,category,location,description,purpose,impact,photos&published=eq.true&order=event_date.desc,created_at.desc",
    calendar: "calendar_entries?select=id,title,entry_date,start_time,end_time,category,location,description&order=entry_date.desc,start_time.asc.nullsfirst&limit=1000",
    officers: "officers?select=id,name,position,bio,fun_fact,photo&published=eq.true&order=sort,created_at",
    pages: "pages?select=slug,title,subtitle,body,photos,in_menu&published=eq.true&order=sort,title"
  };
  var KEY = "kc-saved:" + base;
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function get(part) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 12000);
    return fetch(base + "/rest/v1/" + QUERY[part], { headers: { apikey: C.supabaseKey }, signal: stop.signal })
      .then(function (r) { if (!r.ok) throw new Error(part + " " + r.status); return r.json(); })
      .then(function (rows) { if (part !== "content") return rows; var o = {}; rows.forEach(function (r) { o[r.key] = r.value; }); return o; })
      .finally(function () { clearTimeout(t); });
  }
  function withDefaults(d) {   // a missing text field falls back to the starter wording, so a page can never break
    var c = {}, own = d.content || {};
    Object.keys(SAMPLE.content).forEach(function (k) { c[k] = Object.assign({}, SAMPLE.content[k], own[k]); });
    return Object.assign({}, d, { content: c });
  }
  KC.load = function (parts, render) {
    parts = ["content", "pages"].concat(parts).filter(function (p, i, a) { return a.indexOf(p) === i; });
    var draw = function (d, problem) { d = withDefaults(d); KC.frame(d); render(d, problem); document.body.classList.add("ready"); if (location.hash.length > 1) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } };
    if (!KC.live) { draw(SAMPLE); return; }
    var old = saved(), have = parts.every(function (p) { return old[p]; });
    if (have) draw(old);
    Promise.all(parts.map(get)).then(function (list) {
      var fresh = {}, same = have;
      parts.forEach(function (p, i) { fresh[p] = list[i]; if (JSON.stringify(old[p]) !== JSON.stringify(list[i])) same = false; });
      if (!same) draw(fresh);
      try { localStorage.setItem(KEY, JSON.stringify(Object.assign(saved(), fresh))); } catch (e) { /* storage full or blocked: the page still works */ }
    }).catch(function (e) { console.warn("Could not load content:", e.message); if (!have) draw({ pages: [] }, true); });
  };
  KC.problem = function () { return h("div", { class: "empty" }, h("h2", {}, "This page is stuck"), h("p", {}, "We could not load it right now. Check your connection and try again."), h("p", {}, h("button", { type: "button", class: "btn", onclick: function () { location.reload(); } }, "Try again"))); };

  /* ---------- Header, footer, notices ---------- */
  var TABS = [["index.html", "Cover"], ["about.html", "About"], ["events.html", "Events"], ["calendar.html", "Calendar"], ["officers.html", "Officers"]];
  var EDIT = { about: "about", events: "events", calendar: "calendar", officers: "officers", page: "pages", cover: "cover" };
  KC.frame = function (d) {
    var s = d.content.settings, page = document.body.dataset.page, more = (d.pages || []).filter(function (p) { return p.in_menu; });
    document.querySelectorAll(".top, .samplebar, .editthis, footer").forEach(function (e) { e.remove(); });
    if (page !== "cover") {
      var slug = new URLSearchParams(location.search).get("p");
      var tabs = TABS.map(function (t) { return h("a", { href: t[0], "aria-current": t[0] === page + ".html" ? "page" : null }, t[1]); });
      if (more.length) tabs.push(h("a", { href: "page.html?p=" + encodeURIComponent((more[0]).slug), "aria-current": page === "page" ? "page" : null }, more.length === 1 && more[0].title.length < 9 ? more[0].title : "More"));
      document.querySelector(".skip").after(h("header", { class: "top" }, h("div", { class: "top-in" }, h("a", { class: "brand", href: "index.html" }, "KEY ", h("b", {}, "CLUB")), h("nav", { class: "tabs", "aria-label": "Scrapbook pages" }, tabs))));
    }
    if (s.sample_note) document.querySelector(".skip").after(h("div", { class: "samplebar" }, "This scrapbook still shows sample content. Officers can replace all of it in the editor."));
    var ig = String(d.content.chapter.instagram || "").replace(/^@|^https?:\/\/(www\.)?instagram\.com\/|\/.*$/g, "");
    document.body.append(h("footer", {}, h("p", {}, (s.school ? s.school + ". " : "") + (s.footer || "")),
      h("p", {}, /^[\w.]{1,30}$/.test(ig) && h("a", { href: "https://www.instagram.com/" + ig + "/", target: "_blank", rel: "noopener" }, "Instagram"), " ", h("a", { href: "https://www.keyclub.org/", target: "_blank", rel: "noopener" }, "keyclub.org"), " \u00a0 ", h("a", { href: "admin.html" }, "Officer sign in"))));
    if (KC.live && Object.keys(localStorage).some(function (k) { return /^sb-.+-auth-token$/.test(k); })) document.body.append(h("a", { class: "btn editthis", href: "admin.html#" + (EDIT[page] || "") }, "Edit this page"));
  };

  /* ---------- Photo viewer ---------- */
  KC.view = function (photos, at) {
    var i = at || 0, box = h("div", {}), many = photos.length > 1;
    var show = function (n) { i = (n + photos.length) % photos.length; KC.fill(box, KC.polaroid(photos[i], { eager: true })); };
    var d = h("dialog", { class: "viewer", "aria-label": "Photo" }, box, h("nav", {}, many && h("button", { type: "button", class: "btn plain", onclick: function () { show(i - 1); } }, "Back"), h("button", { type: "button", class: "btn", onclick: function () { d.close(); } }, "Close"), many && h("button", { type: "button", class: "btn plain", onclick: function () { show(i + 1); } }, "Next")));
    d.addEventListener("keydown", function (e) { if (many && e.key === "ArrowRight") show(i + 1); if (many && e.key === "ArrowLeft") show(i - 1); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { d.remove(); });
    show(i); document.body.append(d); d.showModal();
  };
})();
