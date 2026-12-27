/* What each public page draws. The page is chosen by <body data-page="...">. */
(function () {
  var h = KC.h, main = document.getElementById("main"), page = document.body.dataset.page;
  var TILT = [-1.4, 1, -.6, 1.6, -1.1, .7, -1.7, 1.2];
  var tilt = function (i) { return TILT[i % TILT.length]; };
  var FIXES = ["tape", "pin", "tapeB", "clip", "pinY", "tapeW"];
  var fix = function (i) { return FIXES[i % FIXES.length]; };
  var head = function (c, sticker, turn) { return h("header", { class: "pagehead" }, h("h1", {}, h("span", { class: "headline" }, c.title)), c.intro && h("p", {}, c.intro), KC.sticker(sticker, turn)); };
  var draw = {};

  /* ---------- Cover ---------- */
  draw.cover = function (d) {
    var c = d.content.cover, s = d.content.settings, n = 0;
    document.title = c.title + " | " + s.school;
    var arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    arrow.setAttribute("viewBox", "0 0 28 20"); arrow.setAttribute("aria-hidden", "true");
    path.setAttribute("d", "M2 11 Q12 8 25 10 M17 3 Q21 8 25 10 Q20 12 16 18"); path.setAttribute("fill", "none"); path.setAttribute("stroke", "currentColor"); path.setAttribute("stroke-width", "3"); path.setAttribute("stroke-linecap", "round"); path.setAttribute("stroke-linejoin", "round"); arrow.append(path);
    var open = h("a", { class: "btn open", href: "about.html" }, c.button, arrow);
    var icons = ["heart", "mega", "sun"];
    KC.fill(main,
      h("div", { class: "desk" }, h("div", { class: "book" },
        h("div", { class: "inner", "aria-hidden": "true" }, h("p", { class: "pen" }, "This book belongs to"), h("h2", {}, s.school)),
        h("section", { class: "front", "aria-label": "Scrapbook cover" },
          h("span", { class: "corner tr" }), h("span", { class: "corner br" }),
          h("div", {}, h("h1", { class: "letters", "aria-label": c.title, vars: { "--n": Math.max.apply(0, String(c.title).trim().split(/\s+/).map(function (w) { return w.length; }).concat(3)) } }, String(c.title).trim().split(/\s+/).map(function (w) { return h("span", { class: "word", "aria-hidden": "true" }, w.split("").map(function (l) { return h("i", { vars: { "--r": tilt(n++) * 1.5 + "deg" } }, l); })); })),
            h("p", { class: "owner" }, s.school, " ", h("span", {}, s.year))),
          h("div", { class: "snaps" }, (c.photos || []).slice(0, 3).map(function (p, i) { return KC.polaroid(p, { eager: true, fix: ["pinY", "tape", "tapeB"][i] }); }),
            star("star", 12, "right:-3%;top:4%"), star("key", -14, "left:0;top:9%;width:23%"), star("ribbon", 8, "right:32%;bottom:-5%;width:23%")),
          h("div", { class: "welcome" }, h("div", { class: "note" }, KC.fix("clip"), h("h2", {}, c.welcome_title), KC.paras(c.welcome)), open)))),
      h("section", { class: "focus" }, h("div", { class: "torn" }, h("h2", {}, c.focus_title), h("ul", {}, (c.focus || []).map(function (f, i) { return h("li", {}, KC.sticker(icons[i % 3], tilt(i) * 4), h("h3", {}, f.title), h("p", {}, f.text)); })))));
    function star(name, r, css) { var e = KC.sticker(name, r); css.split(";").forEach(function (x) { var p = x.split(":"); e.style.setProperty(p[0], p[1]); }); return e; }
    open.addEventListener("click", function (e) {
      if (KC.reduced() || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault(); scrollTo({ top: 0 });
      document.body.classList.add("opening");
      setTimeout(function () { location.href = open.href; }, 980);
    });
    addEventListener("pageshow", function (e) { if (e.persisted) document.body.classList.remove("opening"); });
  };

  /* ---------- About ---------- */
  draw.about = function (d) {
    var a = d.content.about, w = d.content.what_we_do, p = d.content.pledge, c = d.content.chapter;
    var facts = [["Chapter", c.name], ["Meetings", c.meetings], ["Room", c.room], ["Faculty advisor", c.advisor], ["Kiwanis club", c.kiwanis], ["Membership", c.membership], ["Email", c.email], ["Instagram", c.instagram]].filter(function (f) { return f[1]; });
    var grow = ["mega", "heart", "leaf"], photo = (a.photo || [])[0];
    KC.fill(main,
      h("section", { class: "spread" }, head({ title: a.title }, "sun", 10),
        h("div", { class: "two", style: "margin-top:40px" }, h("div", { class: "lede" }, h("h2", {}, a.intro_title), KC.paras(a.intro)), photo && KC.polaroid(photo, { eager: true, fix: "pin", turn: 2.4 }))),
      h("section", { class: "spread torn mission" }, h("h2", {}, a.mission_title), h("p", { class: "big" }, a.mission), h("h3", { style: "margin-top:52px" }, a.values_title),
        h("ul", { class: "tags" }, (a.values || []).map(function (v, i) { return h("li", { class: "tagwrap", vars: { "--r": tilt(i) + "deg" } }, h("div", { class: "tag", style: i % 2 ? "background-color:var(--yellow)" : null }, h("h3", {}, v.title), h("p", {}, v.text))); }))),
      h("section", { class: "spread" }, h("h2", {}, a.promotes_title), h("ul", { class: "rows", style: "margin-top:20px" }, (a.promotes || []).map(function (v, i) { return h("li", {}, KC.sticker(grow[i % 3], tilt(i) * 5), h("h3", {}, v.title), h("p", {}, v.text)); }))),
      h("section", { class: "spread note graph lede", style: "padding:clamp(34px,5vw,58px)", vars: { "--r": "-.5deg" } }, KC.fix("tapeB"), h("h2", {}, a.volunteer_title), KC.paras(a.volunteer)),
      h("section", { class: "spread", id: "what-we-do" }, h("h2", {}, h("span", { class: "headline" }, w.title)), h("p", { style: "margin-top:16px" }, w.intro),
        h("ul", { class: "do" }, (w.items || []).map(function (v, i) { return h("li", { vars: { "--r": tilt(i) * .8 + "deg" } }, KC.fix(fix(i)), h("div", { class: "card" }, KC.src(v.image) && h("img", { src: KC.src(v.image), alt: "", loading: "lazy" }), h("div", {}, h("h3", {}, v.title), h("p", {}, v.text)))); }))),
      h("section", { class: "spread pledge", id: "pledge" }, h("div", { class: "under" }, h("div", { class: "leaf" }, [1, 2, 3, 4].map(function () { return h("span", { class: "corner-ph" }); }), h("h2", {}, p.title), h("ol", {}, (p.lines || []).map(function (l) { return h("li", {}, l); })), p.note && h("p", { class: "pen" }, p.note))), KC.sticker("ribbon", 9)),
      h("section", { class: "spread two", style: "align-items:start", id: "join" }, h("div", { class: "ruled check" }, KC.fix("tape"), h("h2", {}, a.expect_title), h("ul", {}, (a.expect || []).map(function (t) { return h("li", {}, t); }))),
        h("div", {}, h("h2", {}, a.join_title), h("ol", { class: "steps" }, (a.join || []).map(function (v) { return h("li", {}, h("h3", {}, v.title), h("p", {}, v.text)); })))),
      h("section", { class: "spread facts graph", id: "chapter" }, KC.fix("pinY"), h("h2", {}, c.title), h("dl", {}, facts.map(function (f) {
        var v = f[1]; if (f[0] === "Email" && /^[^@\s]+@[^@\s]+$/.test(v)) v = h("a", { href: "mailto:" + v }, v);
        return h("div", {}, h("dt", {}, f[0]), h("dd", {}, v)); }))));
  };

  /* ---------- Events: three memories to a scrapbook page ---------- */
  draw.events = function (d, problem) {
    var c = d.content.events_page, all = d.events, kind = "", year = "", at = 0, PER = 3;
    var list = h("div", {}), bar = h("div", { class: "filters", role: "group", "aria-label": "Choose which memories to see" });
    var more = d.pages || [];
    KC.fill(main, head(c, "camera", -8), problem ? KC.problem() : [bar, list], more.length > 0 && h("section", { class: "spread" }, h("h2", {}, "More pages in this scrapbook"), h("div", { class: "linked" }, more.map(function (p, i) { return h("a", { class: "btn " + ["", "alt", "plain"][i % 3], href: "page.html?p=" + encodeURIComponent(p.slug) }, p.title); }))));
    if (problem) return;
    var years = all.map(function (e) { return KC.schoolYear(e.event_date); }).filter(function (y, i, a) { return a.indexOf(y) === i; });
    var chips = [["", "Everything"]].concat(Object.keys(KC.eventKinds).filter(function (k) { return all.some(function (e) { return e.category === k; }); }).map(function (k) { return [k, KC.eventKinds[k]]; })).map(function (k) {
      return h("button", { type: "button", class: "chip", "aria-pressed": String(k[0] === kind), onclick: function (ev) { kind = k[0]; at = 0; chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === ev.currentTarget)); }); show(); } }, k[1]); });
    KC.fill(bar, chips, years.length > 1 && h("select", { class: "pick", "aria-label": "School year", onchange: function (e) { year = e.target.value; at = 0; show(); } }, h("option", { value: "" }, "All school years"), years.map(function (y) { return h("option", { value: y }, y); })));
    function show(jump) {
      var some = all.filter(function (e) { return (!kind || e.category === kind) && (!year || KC.schoolYear(e.event_date) === year); });
      var pages = Math.max(1, Math.ceil(some.length / PER));
      if (!some.length) { KC.fill(list, h("div", { class: "empty" }, h("h2", {}, "This page is still blank"), h("p", {}, all.length ? "No memories match that choice yet." : "Our first memories will go here soon."))); return; }
      KC.fill(list, some.slice(at * PER, at * PER + PER).map(memory), pages > 1 && h("nav", { class: "pager", "aria-label": "Scrapbook pages" }, h("button", { type: "button", class: "btn plain", disabled: at === 0, onclick: function () { at--; show(true); } }, "Newer"), h("span", { class: "pen" }, "page " + (at + 1) + " of " + pages), h("button", { type: "button", class: "btn", disabled: at === pages - 1, onclick: function () { at++; show(true); } }, "Older")));
      if (jump) { bar.scrollIntoView({ block: "start" }); if (list.animate && !KC.reduced()) list.animate([{ transform: "perspective(1800px) rotateY(-16deg)", transformOrigin: "left", opacity: .2 }, { transform: "none", transformOrigin: "left", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); }
    }
    function memory(e, i) {
      var ph = (e.photos || []).filter(function (p) { return KC.src(p.src); }), n = Math.min(3, ph.length);
      return h("article", { class: "memory" },
        n > 0 && h("div", { class: "pics n" + n }, ph.slice(0, 3).map(function (p, k) { return KC.polaroid(p, { fix: fix(i * 2 + k), turn: k ? undefined : tilt(i) * 1.6, onclick: function () { KC.view(ph, k); } }); }), ph.length > 3 && h("button", { type: "button", class: "btn more", onclick: function () { KC.view(ph, 3); } }, "See all " + ph.length + " photos")),
        h("div", { class: "story" }, h("div", { class: "when" }, h("time", { class: "stamp", datetime: e.event_date }, KC.stamp(e.event_date, true)), h("span", { class: "kind" }, KC.eventKinds[e.category])), h("h2", {}, e.title), e.location && h("p", {}, h("strong", {}, e.location)), KC.paras(e.description),
          (e.purpose || e.impact) && h("div", { class: "slips" }, e.purpose && h("div", { class: "note" }, h("h4", {}, "Why we did it"), h("p", {}, e.purpose)), e.impact && h("div", { class: "note" }, h("h4", {}, "What changed"), h("p", {}, e.impact)))));
    }
    show();
  };

  /* ---------- Calendar ---------- */
  draw.calendar = function (d, problem) {
    var c = d.content.calendar_page, now = new Date(), today = KC.iso(now), y = now.getFullYear(), m = now.getMonth(), picked = today, by = {};
    if (problem) { KC.fill(main, head(c, "plane", 6), KC.problem()); return; }
    d.calendar.forEach(function (r) { (by[r.entry_date] = by[r.entry_date] || []).push(r); });
    var title = h("h2", { "aria-live": "polite" }), grid = h("div", { class: "days" }), side = h("aside", { class: "note dayside", "aria-live": "polite" }), agenda = h("section", { class: "agenda" });
    var years = d.calendar.map(function (r) { return +r.entry_date.slice(0, 4); }).concat(y - 1, y + 2), lo = Math.min.apply(0, years), hi = Math.max.apply(0, years), ys = []; for (var k = lo; k <= hi; k++) ys.push(k);
    var ms = h("select", { class: "pick", "aria-label": "Month", onchange: function () { m = +ms.value; show(); } }, KC.months.map(function (n, i) { return h("option", { value: i }, n); }));
    var yr = h("select", { class: "pick", "aria-label": "Year", onchange: function () { y = +yr.value; show(); } }, ys.map(function (n) { return h("option", { value: n }, n); }));
    var step = function (n) { var t = new Date(y, m + n, 1); if (t.getFullYear() < lo || t.getFullYear() > hi) return; y = t.getFullYear(); m = t.getMonth(); show(); };
    KC.fill(main, head(c, "plane", 6),
      h("div", { class: "calbar" }, title, h("button", { type: "button", class: "btn plain", onclick: function () { step(-1); }, "aria-label": "Previous month" }, "Back"), h("button", { type: "button", class: "btn plain", onclick: function () { y = now.getFullYear(); m = now.getMonth(); picked = today; show(); } }, "Today"), h("button", { type: "button", class: "btn", onclick: function () { step(1); }, "aria-label": "Next month" }, "Next"), ms, yr),
      h("div", { class: "planner" }, h("div", {}, h("div", { class: "month" }, KC.fix("tape"), h("div", { class: "dow", "aria-hidden": "true" }, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (n) { return h("span", {}, n); })), grid),
        h("ul", { class: "legend", "aria-label": "Colors" }, Object.keys(KC.calKinds).map(function (k) { return h("li", { class: "k-" + k }, KC.calKinds[k]); }))), side), agenda);
    function bit(r) { return h("span", { class: "bit k-" + r.category }, r.title); }
    function pick(iso) { picked = iso; grid.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.day === iso)); }); day(); if (matchMedia("(max-width:960px)").matches) side.scrollIntoView({ block: "nearest", behavior: KC.reduced() ? "auto" : "smooth" }); }
    function day() {
      var list = by[picked] || [];
      KC.fill(side, KC.fix("pin"), h("h3", {}, KC.date(picked).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })),
        list.length ? h("ul", {}, list.map(function (r) { return h("li", {}, h("span", { class: "bit k-" + r.category }, KC.calKinds[r.category]), h("strong", {}, r.title), h("p", {}, KC.times(r) + (r.location ? ", " + r.location : "")), KC.paras(r.description)); })) : h("p", {}, "Nothing planned for this day."));
    }
    function show() {
      title.textContent = KC.months[m] + " " + y; ms.value = m; yr.value = y;
      var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), cells = [];
      if (picked.slice(0, 7) !== KC.iso(new Date(y, m, 1)).slice(0, 7)) { var hit = Object.keys(by).sort().filter(function (x) { return x.slice(0, 7) === KC.iso(new Date(y, m, 1)).slice(0, 7); })[0]; picked = hit || KC.iso(new Date(y, m, 1)); }
      for (var i = 0; i < Math.ceil((first + days) / 7) * 7; i++) {
        var n = i - first + 1;
        if (n < 1 || n > days) { cells.push(h("div", { class: "day out", "aria-hidden": "true" })); continue; }
        (function (iso, n) {
          var list = by[iso] || [];
          cells.push(h("button", { type: "button", class: "day" + (iso === today ? " today" : ""), "data-day": iso, "aria-pressed": String(iso === picked), "aria-label": KC.long(iso) + (list.length ? ", " + list.map(function (r) { return r.title; }).join(", ") : ", nothing planned"), onclick: function () { pick(iso); } },
            h("span", { class: "num" }, n), list.slice(0, 2).map(bit), list.length > 2 && h("span", { class: "moreof" }, "+" + (list.length - 2) + " more")));
        })(KC.iso(new Date(y, m, n)), n);
      }
      KC.fill(grid, cells); day();
      var month = Object.keys(by).sort().filter(function (x) { return x.slice(0, 7) === KC.iso(new Date(y, m, 1)).slice(0, 7); });
      KC.fill(agenda, h("h2", {}, "All of " + KC.months[m]), month.length ? h("ul", {}, month.map(function (x) { return by[x].map(function (r) { return h("li", {}, h("time", { class: "stamp", datetime: x }, KC.stamp(x)), h("div", {}, h("strong", {}, r.title), h("p", {}, KC.times(r) + (r.location ? ", " + r.location : ""))), h("span", { class: "bit k-" + r.category }, KC.calKinds[r.category])); }); })) : h("p", { style: "margin-top:14px" }, "Nothing is planned for this month yet."));
    }
    show();
  };

  /* ---------- Officers ---------- */
  draw.officers = function (d, problem) {
    var list = d.officers || [], fun = ["star", "heart", "sun", "camera", "leaf"];
    KC.fill(main, head(d.content.officers_page, "star", 12), problem ? KC.problem() : list.length ? h("div", { class: "crew" }, list.map(function (o, i) {
      return h("article", { class: "officer" }, KC.polaroid({ src: KC.src(o.photo) || "assets/art/portrait" + (i % 4 + 1) + ".webp", alt: KC.src(o.photo).indexOf("assets") ? "Portrait of " + o.name : "" }, { eager: i < 3, fix: fix(i) }),
        h("div", { class: "nametag" }, h("h2", {}, o.name), h("p", {}, o.position)), o.bio && h("div", { class: "bio lede" }, KC.paras(o.bio)), o.fun_fact && h("p", { class: "fun" }, KC.sticker(fun[i % 5], tilt(i) * 6), h("span", { class: "sr" }, "Fun fact: "), o.fun_fact));
    })) : h("div", { class: "empty" }, h("h2", {}, "New team coming soon"), h("p", {}, "Our officers will be here after elections.")));
  };

  /* ---------- Pages that editors add ---------- */
  draw.page = function (d, problem) {
    var slug = new URLSearchParams(location.search).get("p"), p = (d.pages || []).filter(function (x) { return x.slug === slug; })[0], rest = (d.pages || []).filter(function (x) { return x.slug !== slug; });
    if (!p) { KC.fill(main, problem ? KC.problem() : h("div", { class: "empty" }, h("h1", { style: "font-size:3rem" }, "This page was taken out"), h("p", {}, h("a", { class: "btn", href: "events.html" }, "See our memories")))); return; }
    document.title = p.title + " | Key Club";
    var ph = (p.photos || []).filter(function (x) { return KC.src(x.src); });
    KC.fill(main, head({ title: p.title, intro: p.subtitle }, "ribbon", 8), h("div", { class: "lede", style: "margin-top:34px" }, KC.paras(p.body)),
      ph.length > 0 && h("ul", { class: "wall" }, ph.map(function (x, i) { return h("li", {}, KC.polaroid(x, { fix: fix(i), turn: tilt(i) * 1.4, onclick: function () { KC.view(ph, i); } })); })),
      rest.length > 0 && h("section", { class: "spread" }, h("h2", {}, "More pages"), h("div", { class: "linked" }, rest.map(function (x, i) { return h("a", { class: "btn " + ["", "alt", "plain"][i % 3], href: "page.html?p=" + encodeURIComponent(x.slug) }, x.title); }))));
  };

  KC.load({ events: ["events"], calendar: ["calendar"], officers: ["officers"] }[page] || [], draw[page]);
})();
