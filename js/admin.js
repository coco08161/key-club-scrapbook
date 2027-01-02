/* The editor. What a person may do is decided by the database rules in supabase/setup.sql, not by this file:
   hiding a button here is only for convenience. */
(function () {
  var h = KC.h, fill = KC.fill, C = window.KC_CONFIG || {}, app = document.getElementById("app");
  var db = null, me = null, open = null;           // open = the form on screen, so we can warn about unsaved work
  var joinToken = (location.hash.match(/^#join=([0-9a-f]{64})$/) || [])[1] || "";
  var btn = function (label, fn, cls, more) { return h("button", Object.assign({ type: "button", class: "btn " + (cls || ""), onclick: fn }, more), label); };

  /* ---------- Messages ---------- */
  function say(e) {
    var m = (e && e.message) || String(e), code = e && e.code;
    if (/failed to fetch|networkerror|load failed|aborted/i.test(m)) return "We could not reach the database. Check your connection. If nobody has used the site for a week, the free Supabase project may be asleep: an administrator can wake it on supabase.com.";
    if (/invalid login credentials/i.test(m)) return "That email and password do not match.";
    if (/email not confirmed/i.test(m)) return "This account still waits for a confirmation email. An administrator needs to turn off “Confirm email” in Supabase (see SETUP.md, step 3).";
    if (/already registered/i.test(m)) return "An account with this email already exists. Ask an administrator for a new link.";
    if (/rate limit|too many/i.test(m)) return "Too many tries. Wait a few minutes and try again.";
    if (/jwt|session/i.test(m) && code !== "P0001") return "Your sign-in ran out. Reload the page and sign in again.";
    if (code === "42501" || /row-level security|permission denied/i.test(m)) return "Your account is not allowed to do that.";
    if (code === "23514" || code === "22P02") return "One of the answers is too long or not in the right form. Check the fields and try again.";
    return m;
  }
  var tray = h("div", { class: "tray", role: "status" });
  function toast(text, bad, link) { var t = h("div", { class: "toast" + (bad ? " bad" : "") }, h("span", {}, text), link && h("a", { href: link, target: "_blank" }, "See it")); tray.append(t); setTimeout(function () { t.remove(); }, bad ? 9000 : 5000); }
  function ask(title, text, choices) {      // choices: [[label, value, class]], resolves null when closed
    return new Promise(function (done) {
      var out = null, d = h("dialog", { class: "ask", "aria-label": title }, h("h2", {}, title), h("p", {}, text), h("div", { class: "rowbtns" }, choices.map(function (c) { return btn(c[0], function () { out = c[1]; d.close(); }, c[2]); }), btn("Cancel", function () { d.close(); }, "plain")));
      d.addEventListener("close", function () { d.remove(); done(out); }); document.body.append(d); d.showModal();
    });
  }
  function busy(b, work) {                  // runs work, blocks double clicks, shows any error
    if (b.disabled) return Promise.resolve(); b.disabled = true; var old = b.textContent; b.textContent = "Working…";
    return Promise.resolve().then(work).catch(function (e) { console.error(e); toast(say(e), true); }).finally(function () { b.disabled = false; b.textContent = old; });
  }
  function must(r) { if (r.error) throw r.error; return r.data; }

  /* ---------- Photos: shrink on this device, then upload. Redrawing also strips hidden data such as GPS location. ---------- */
  var bucket = function () { return db.storage.from("photos"); };
  async function picture(file) {            // gives [picture, width, height]
    try { var b = await createImageBitmap(file); return [b, b.width, b.height]; } catch (e) { /* try the second way below, which can also open iPhone HEIC photos in Safari */ }
    var url = URL.createObjectURL(file), img = new Image(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    try { img.src = url; await img.decode(); } catch (e) { /* explained below */ }
    if (img.naturalWidth) return [img, img.naturalWidth, img.naturalHeight];
    if (/\.hei[cf]$/i.test(file.name) || /hei[cf]/i.test(file.type)) throw new Error("We could not read “" + file.name + "”. It is an iPhone HEIC photo, and this browser cannot open those. Upload it from the iPhone itself, or save it as a JPG first.");
    throw new Error("We could not read “" + file.name + "”. Save it as a JPG or PNG and try again.");
  }
  async function upload(file) {
    var p = await picture(file), k = Math.min(1, 1600 / Math.max(p[1], p[2])), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(p[1] * k)); c.height = Math.max(1, Math.round(p[2] * k));
    var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(p[0], 0, 0, c.width, c.height); if (p[0].close) p[0].close();
    var make = function (type, q) { return new Promise(function (ok) { c.toBlob(ok, type, q); }); };
    var blob = await make("image/webp", .82); if (!blob || blob.type !== "image/webp") blob = await make("image/jpeg", .85);
    var name = KC.iso(new Date()) + "-" + crypto.randomUUID() + (blob.type === "image/webp" ? ".webp" : ".jpg");
    must(await bucket().upload(name, blob, { contentType: blob.type, cacheControl: "31536000" }));
    return bucket().getPublicUrl(name).data.publicUrl;
  }
  async function library() {
    var all = [], page; do { page = must(await bucket().list("", { limit: 100, offset: all.length, sortBy: { column: "created_at", order: "desc" } })); all = all.concat(page); } while (page.length === 100);
    return all.filter(function (f) { return f.id; }).map(function (f) { return { name: f.name, size: (f.metadata && f.metadata.size) || 0, src: bucket().getPublicUrl(f.name).data.publicUrl }; });
  }
  var ART = ["cleanup", "food", "bake", "garden", "cards", "meeting", "convention", "paint", "gifts", "team", "portrait1", "portrait2", "portrait3", "portrait4"].map(function (n) { return "assets/art/" + n + ".webp"; });
  function choose() {                       // pick a picture that is already here
    return new Promise(function (done) {
      var out = null, mine = h("div", { class: "picks" }, h("p", {}, "Loading your photos…"));
      var tile = function (src, i) { return h("button", { type: "button", "aria-label": "Use picture " + (i + 1), onclick: function () { out = src; d.close(); } }, h("img", { src: src, alt: "", loading: "lazy" })); };
      var d = h("dialog", { class: "ask wide", "aria-label": "Choose a picture" }, h("h2", {}, "Choose a picture"), h("h3", {}, "Your photos"), mine, h("h3", {}, "Artwork"), h("div", { class: "picks" }, ART.map(tile)), h("div", { class: "rowbtns" }, btn("Close", function () { d.close(); }, "plain")));
      d.addEventListener("close", function () { d.remove(); done(out); }); document.body.append(d); d.showModal();
      library().then(function (l) { fill(mine, l.length ? l.map(function (p, i) { return tile(p.src, i); }) : h("p", {}, "Nothing uploaded yet.")); }).catch(function (e) { fill(mine, h("p", {}, say(e))); });
    });
  }
  // Every picture can be picked. Apple devices open HEIC photos themselves; elsewhere we let people pick one so we can explain the problem.
  var KINDS = "image/*" + (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "" : ",.heic,.heif");
  function adder(many, got, state, room) {  // the "add photos" area. room() says how many more photos fit
    var input = h("input", { type: "file", accept: KINDS, multiple: many, class: "sr", tabindex: "-1", "aria-hidden": "true" }), note = h("span", { class: "hint", role: "status" }), full = h("span", { class: "hint full", hidden: true });
    var tell = function (el, text, bad) { el.textContent = text; el.className = bad ? "err" : "hint"; };
    async function take(files) {
      files = [].slice.call(files); if (!files.length) return;
      var fits = !many ? 1 : room ? room() : 40, wrong = [], added = 0;
      if (many && files.length > fits) wrong.push(fits ? "Only the first " + fits + " of your " + files.length + " photos fit." : "This spot is full. Press ✕ on a photo to make room.");
      files = files.slice(0, fits); state.busy++;
      for (var i = 0; i < files.length; i++) { tell(note, "Uploading " + (i + 1) + " of " + files.length + "…"); try { got(await upload(files[i])); added++; } catch (e) { console.error(e); var m = say(e); if (wrong.indexOf(m) < 0) wrong.push(m); } }
      state.busy--; input.value = ""; wrong = wrong.join(" "); tell(note, wrong, !!wrong); if (wrong) toast(wrong, true);
      if (added && state.after) { await state.after(); var now = document.querySelector(".drop [role=status]"); if (now) tell(now, wrong, !!wrong); }
    }
    input.addEventListener("change", function () { take(input.files); });
    var up = btn(many ? "Upload photos" : "Upload a photo", function () { input.click(); }, "small"), pick = btn("Choose one already here", async function () { var s = await choose(); if (s) got(s); }, "small plain"), or = h("span", { class: "hint wide-only" }, "or drop files here");
    var box = h("div", { class: "drop" }, up, pick, or, full, note, input);
    box.used = function (n, max) {          // keeps the area honest about what fits
      if (!many) { up.textContent = n ? "Upload a different photo" : "Upload a photo"; return; }
      up.hidden = pick.hidden = or.hidden = n >= max; full.hidden = n < max; full.textContent = "All " + max + " places are used. To add your own photo, press ✕ on one of these first.";
    };
    ["dragover", "dragleave", "drop"].forEach(function (t) { box.addEventListener(t, function (e) { e.preventDefault(); box.classList.toggle("over", t === "dragover"); if (t === "drop") take(e.dataTransfer.files); }); });
    return box;
  }

  /* ---------- Forms, drawn from fields.js ---------- */
  var uid = 0;
  function mover(li, redraw) {
    var go = function (d) { return function () { var o = d < 0 ? li.previousElementSibling : li.nextElementSibling; if (o) { d < 0 ? o.before(li) : o.after(li); if (redraw) redraw(); } }; };
    return h("span", { class: "mover" }, h("button", { type: "button", onclick: go(-1), "aria-label": "Move up" }, "↑"), h("button", { type: "button", onclick: go(1), "aria-label": "Move down" }, "↓"), h("button", { type: "button", onclick: function () { li.remove(); if (redraw) redraw(); }, "aria-label": "Remove" }, "✕"));
  }
  function field(f, value, state) {
    var id = "f" + (++uid), type = f.type || "text", err = h("p", { class: "err", id: id + "e", hidden: true }), hint = f.help && h("p", { class: "hint", id: id + "h" }, f.help), input, get, body;
    var label = h("label", { for: id }, f.label, f.need && h("span", { class: "need" }, " (needed)"));
    if (value === undefined || value === null) value = f.start !== undefined ? f.start : "";
    var described = (hint ? id + "h " : "") + id + "e";
    if (type === "check") {
      input = h("input", { type: "checkbox", id: id, "aria-describedby": described }); input.checked = value === "" ? false : !!value;
      return { f: f, el: h("div", { class: "field tick" }, input, h("div", {}, label, hint, err)), get: function () { return input.checked; }, err: err, focus: input };
    }
    if (type === "photos" || type === "image") {
      var many = type === "photos", multi = many && f.max > 1, list = h("ol", { class: "photos" }), start = many ? (value || []) : value ? [{ src: value }] : [], addBox;
      var full = function () { if (addBox) addBox.used(list.children.length, f.max); };
      var put = function (p) {
        if (multi && list.children.length >= f.max) { toast("This spot holds up to " + f.max + " photos.", true); return; } if (!multi) list.replaceChildren();
        var cap = many && h("input", { type: "text", maxlength: 120, "aria-label": "Caption", placeholder: "Caption" }), alt = many && h("input", { type: "text", maxlength: 200, "aria-label": "What the photo shows", placeholder: "What the photo shows (for people who cannot see it)" });
        if (many) { cap.value = p.caption || ""; alt.value = p.alt || ""; }
        var li = h("li", {}, h("img", { src: KC.src(p.src) || KC.art("st-camera.webp"), alt: "" }), h("div", {}, cap, alt)); li.get = function () { return many ? { src: p.src, caption: cap.value.trim(), alt: alt.value.trim() } : p.src; };
        li.append(mover(li, full)); list.append(li); full();
      };
      start.forEach(put); addBox = adder(multi, function (src) { put({ src: src }); }, state, function () { return f.max - list.children.length; }); full();
      return { f: f, el: h("fieldset", { class: "field" }, h("legend", {}, f.label), hint, list, addBox, err), get: function () { var v = [].map.call(list.children, function (li) { return li.get(); }); return many ? v : v[0] || ""; }, err: err, focus: list };
    }
    if (type === "rows") {
      var ol = h("ol", { class: "rows-edit" }), more = btn("Add a " + f.item, function () { put2({}); ol.lastElementChild.querySelector("input,textarea").focus(); }, "small plain"), left = function () { more.hidden = ol.children.length >= f.max; };
      var put2 = function (v) { var parts = f.fields.map(function (s) { return field(s, v[s.n], state); }), li = h("li", {}, parts.map(function (p) { return p.el; })); li.parts = parts; li.get = function () { var o = Object.assign({}, v); parts.forEach(function (p) { o[p.f.n] = p.get(); }); return o; }; li.prepend(mover(li, left)); ol.append(li); left(); };
      (value || []).forEach(put2);
      return { f: f, el: h("fieldset", { class: "field" }, h("legend", {}, f.label), hint, ol, more, err), get: function () { return [].map.call(ol.children, function (li) { return li.get(); }); }, inner: function () { return [].concat.apply([], [].map.call(ol.children, function (li) { return li.parts; })); }, err: err, focus: more };
    }
    if (type === "choice") { input = h("select", { id: id }, f.of.map(function (o) { return h("option", { value: o[0] }, o[1]); })); if (value) input.value = value; get = function () { return input.value; }; }
    else if (type === "long" || type === "lines") { input = h("textarea", { id: id, rows: f.rows || (type === "lines" ? 6 : 3), maxlength: f.max }); input.value = type === "lines" ? (value || []).join("\n") : value; get = function () { return type === "lines" ? input.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean) : input.value.trim(); }; }
    else { input = h("input", { id: id, type: type, maxlength: type === "text" || type === "email" ? f.max : null, autocomplete: f.auto || "off" }); input.value = type === "time" ? String(value).slice(0, 5) : value; get = function () { var v = type === "password" ? input.value : input.value.trim(); return type === "time" ? v || null : v; }; }
    input.setAttribute("aria-describedby", described); body = input;
    return { f: f, el: h("div", { class: "field t-" + type }, label, hint, body, err), get: get, err: err, focus: input };
  }
  function form(fields, data, o) {          // o: save(values), label, check(values), extra, buttons
    var state = { busy: 0 }, parts = fields.map(function (f) { return field(f, data[f.n], state); }), go = h("button", { type: "submit", class: "btn" }, o.label || "Save"), start;
    var read = function () { var v = {}; parts.forEach(function (p) { v[p.f.n] = p.get(); }); return v; };
    var el = h("form", { novalidate: true, class: "edit", onsubmit: function (e) {
      e.preventDefault(); if (go.disabled) return;
      if (state.busy) { toast("Wait for the photos to finish uploading.", true); return; }
      var bad = null, all = [].concat.apply([], parts.map(function (p) { return p.inner ? [p].concat(p.inner()) : [p]; })), v = read(), extra = (o.check && o.check(v)) || {};
      all.forEach(function (p) {
        var g = p.get(), m = p.f.need && (g === "" || g === null || (Array.isArray(g) && !g.length)) ? "Please fill this in." : p.f.type === "email" && g && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g) ? "This email does not look right." : p.focus && p.focus.validity && p.focus.validity.badInput ? "Please finish this or clear it." : parts.indexOf(p) >= 0 && extra[p.f.n];
        p.err.hidden = !m; p.err.textContent = m || ""; if (p.focus.setAttribute) p.focus.setAttribute("aria-invalid", String(!!m)); if (m && !bad) bad = p;
      });
      if (bad) { bad.focus.focus(); bad.el.scrollIntoView({ block: "center" }); return; }
      busy(go, async function () { await o.save(v); start = JSON.stringify(read()); });
    } }, parts.map(function (p) { return p.el; }), o.extra, h("div", { class: "savebar" }, go, o.buttons));
    start = JSON.stringify(read());
    return { el: el, dirty: function () { return state.busy > 0 || JSON.stringify(read()) !== start; }, clean: function () { start = JSON.stringify(read()); } };
  }

  /* ---------- Reading and writing ---------- */
  async function rows(l, cols) { var q = db.from(l.table).select(cols || "*").limit(1000); l.order.forEach(function (o) { q = q.order(o[0], { ascending: o[1], nullsFirst: o[1] }); }); return must(await q); }
  async function change(table, key, id, values, stamp) {   // stamp: when we loaded it, so two editors do not overwrite each other by accident
    var q = db.from(table).update(values).eq(key, id); if (stamp) q = q.eq("updated_at", stamp);
    var got = must(await q.select()); if (got.length) return got[0];
    var now = stamp && must(await db.from(table).select("updated_at").eq(key, id));
    if (now && now.length && now[0].updated_at !== stamp) { if (await ask("Someone else changed this", "Another editor saved this while you had it open. Saving now replaces their version. You can bring theirs back from Home.", [["Save mine", true, ""]])) return change(table, key, id, values); throw new Error("Nothing was saved. Your text is still here."); }
    throw new Error("Nothing was saved. The item may be gone, or your access may have changed.");
  }
  async function erase(table, id) { if (!must(await db.from(table).delete().eq("id", id).select("id")).length) throw new Error("Nothing was deleted. It may already be gone."); }

  /* ---------- Screens ---------- */
  var main, screens = {};
  function put() { fill.apply(null, [main].concat([].slice.call(arguments))); }
  function title(text, see) { return h("header", { class: "bar" }, h("h1", { tabindex: "-1" }, text), see && h("a", { class: "btn plain small", href: see, target: "_blank" }, "See the page")); }

  async function content(key, box) {
    var F = KC.forms[key], row = must(await db.from("site_content").select("*").eq("key", key).maybeSingle()), base = Object.assign({}, KC_SAMPLE.content[key], row && row.value), stamp = row && row.updated_at;
    var f = form(F.fields, base, { save: async function (v) {
      base = Object.assign({}, base, v);
      if (row) row = await change("site_content", "key", key, { value: base }, stamp); else row = must(await db.from("site_content").insert({ key: key, value: base }).select())[0];
      stamp = row.updated_at; toast("Saved. It is on the website now.", false, F.see);
    } });
    if (box) { fill(box, h("summary", {}, F.title), f.el); return f; }
    put(title(F.title, F.see), F.note && h("p", { class: "tip" }, F.note), f.el); open = f;
  }
  ["cover", "about", "what_we_do", "pledge", "chapter"].forEach(function (k) { screens[k] = function () { return content(k); }; });

  var facts = {
    events: function (r) { return KC.stamp(r.event_date, true) + ", " + KC.eventKinds[r.category]; },
    calendar: function (r) { return KC.stamp(r.entry_date, true) + ", " + KC.times(r) + ", " + KC.calKinds[r.category]; },
    officers: function (r) { return r.position; }, pages: function (r) { return (r.photos.length || "No") + (r.photos.length === 1 ? " photo" : " photos") + (r.in_menu ? ", in the menu" : ""); }
  };
  Object.keys(KC.lists).forEach(function (k) {
    var L = KC.lists[k];
    screens[k] = async function (id) {
      if (id) return editor(k, L, id);
      var all = await rows(L), past = false, today = KC.iso(new Date()), list = h("ul", { class: "items" }), find = h("input", { type: "search", placeholder: "Search", "aria-label": "Search " + L.title.toLowerCase(), oninput: draw });
      var old = k === "calendar" && btn("Show past dates", function () { past = !past; old.textContent = past ? "Hide past dates" : "Show past dates"; draw(); }, "small plain");
      if (k === "calendar") all.sort(function (a, b) { return a.entry_date < b.entry_date ? -1 : a.entry_date > b.entry_date ? 1 : 0; });   // newest 1000 were loaded, show them in date order
      function draw() {
        var q = find.value.trim().toLowerCase(), some = all.filter(function (r) { return (k !== "calendar" || past || r.entry_date >= today) && (!q || JSON.stringify([r.title, r.name, r.position, r.description, r.location]).toLowerCase().indexOf(q) >= 0); });
        fill(list, some.length ? some.map(function (r) {
          var pic = KC.src(r.photo || (r.photos && r.photos[0] && r.photos[0].src));
          return h("li", {}, k !== "calendar" && h("img", { src: pic || KC.art("st-camera.webp"), alt: "", loading: "lazy" }), h("a", { href: "#" + k + "/" + r.id }, h("strong", {}, r.title || r.name), h("span", {}, facts[k](r))), r.published === false && h("span", { class: "draft" }, "Draft"),
            L.sorts && !q && h("span", { class: "mover" }, h("button", { type: "button", "aria-label": "Move " + (r.title || r.name) + " up", onclick: function () { move(r, -1); } }, "↑"), h("button", { type: "button", "aria-label": "Move " + (r.title || r.name) + " down", onclick: function () { move(r, 1); } }, "↓")));
        }) : h("li", { class: "none" }, q ? "Nothing matches that search." : k === "calendar" ? "Nothing is coming up. Add the next meeting!" : "Nothing here yet."));
      }
      async function move(r, d) {
        var i = all.indexOf(r), j = i + d; if (j < 0 || j >= all.length) return; all.splice(i, 1); all.splice(j, 0, r); draw();
        try { await Promise.all(all.map(function (x, n) { if (x.sort === n + 1) return null; x.sort = n + 1; return change(L.table, "id", x.id, { sort: n + 1 }); })); } catch (e) { toast(say(e), true); }
      }
      var top = L.heading && h("details", { class: "fold" });
      put(title(L.title, L.see === "page.html" ? null : L.see), h("div", { class: "tools" }, h("a", { class: "btn", href: "#" + k + "/new" }, L.add), all.length > 6 && find, old), list, top);
      draw(); if (top) open = await content(L.heading, top);
    };
  });
  async function editor(k, L, id) {
    var fresh = id === "new", r = {}, day = KC.iso(new Date());
    if (!fresh) { r = must(await db.from(L.table).select("*").eq("id", id).maybeSingle()); if (!r) { put(title("Not found"), h("p", {}, "This was deleted. An editor can bring it back from Home.")); return; } }
    else if (k !== "pages" && k !== "officers") r[k === "events" ? "event_date" : "entry_date"] = day;
    var rep, until, later, extra = null, series = r.series_id && r.entry_date;
    if (k === "calendar" && fresh) { rep = field({ n: "rep", label: "Repeat", type: "choice", of: [["0", "Does not repeat"], ["7", "Every week"], ["14", "Every two weeks"], ["month", "Every month, same week and weekday"]] }, "0", {}); until = field({ n: "until", label: "Repeat until", type: "date" }, "", {}); until.el.hidden = true; rep.focus.addEventListener("change", function () { until.el.hidden = rep.get() === "0"; }); extra = [rep.el, until.el]; }
    if (series) { later = field({ n: "later", label: "Also change the later dates in this series", type: "check", help: "The title, times, place and details change. Each date stays the same." }, false, {}); extra = later.el; }
    function dates(first) {
      var out = [first], how = rep && rep.get(), end = until && until.get(), d = KC.date(first); if (!rep || how === "0") return out;
      var nth = Math.ceil(d.getDate() / 7), wd = d.getDay();
      for (var i = 1; i < 60; i++) { var n; if (how === "month") { var m = new Date(d.getFullYear(), d.getMonth() + i, 1); n = new Date(m.getFullYear(), m.getMonth(), 1 + (wd - m.getDay() + 7) % 7 + (nth - 1) * 7); if (n.getMonth() !== m.getMonth()) continue; } else n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i * +how); if (KC.iso(n) > end) break; out.push(KC.iso(n)); }
      return out;
    }
    var done = function (text, see) { open = null; toast(text, false, see); location.hash = "#" + k; };
    var f = form(L.fields, r, {
      check: function (v) {
        if (k !== "calendar") return null; var e = {};
        if (v.end_time && !v.start_time) e.start_time = "Add a start time too."; else if (v.end_time && v.end_time < v.start_time) e.end_time = "This is before the start time.";
        if (rep && rep.get() !== "0") { var bad = !until.get() || until.get() < v.entry_date; until.err.hidden = !bad; until.err.textContent = "Pick a last date that is after the first one."; if (bad) e.entry_date = e.entry_date || "Check the last repeat date below."; }
        return e;
      },
      extra: extra,
      save: async function (v) {
        var see = L.see;
        if (fresh) {
          var many = [v];
          if (k === "calendar") { var ds = dates(v.entry_date), sid = ds.length > 1 ? crypto.randomUUID() : null; many = ds.map(function (d) { return Object.assign({}, v, { entry_date: d, series_id: sid }); }); }
          if (L.sorts) { var last = must(await db.from(L.table).select("sort").order("sort", { ascending: false }).limit(1)); v.sort = last.length ? last[0].sort + 1 : 1; }
          if (k === "pages") { var s = v.title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "") || "page"; var used = must(await db.from("pages").select("slug")).map(function (x) { return x.slug; }), t = s, n = 2; while (used.indexOf(t) >= 0) t = s + "-" + n++; v.slug = t; see = "page.html?p=" + t; }
          must(await db.from(L.table).insert(many)); done(many.length > 1 ? "Added " + many.length + " dates." : v.published === false ? "Saved as a draft." : "Added. It is on the website now.", v.published === false ? null : see);
        } else {
          await change(L.table, "id", id, v, r.updated_at);
          if (later && later.get()) { var same = Object.assign({}, v); delete same.entry_date; must(await db.from(L.table).update(same).eq("series_id", r.series_id).gt("entry_date", r.entry_date)); }
          if (k === "pages") see = "page.html?p=" + r.slug; done(v.published === false ? "Saved as a draft." : "Saved. It is on the website now.", v.published === false ? null : see);
        }
      },
      buttons: [h("a", { class: "btn plain", href: "#" + k }, "Cancel"), !fresh && btn("Delete", async function (e) {
        var b = e.currentTarget, name = r.title || r.name, pick = await ask("Delete “" + name + "”?", "It leaves the website right away. You can bring it back from Home.", series ? [["Only this date", "one", "alt"], ["This and later dates", "all", "alt"]] : [["Delete", "one", "alt"]]); if (!pick) return;
        busy(b, async function () { if (pick === "all") must(await db.from(L.table).delete().eq("series_id", r.series_id).gte("entry_date", r.entry_date)); else await erase(L.table, id); done("Deleted."); });
      }, "plain del")]
    });
    put(title(fresh ? L.add : "Edit " + L.one, k === "pages" && !fresh && r.published ? "page.html?p=" + r.slug : null), f.el); open = f;
  }

  var WORD = { insert: "added", update: "changed", "delete": "deleted" }, PLACE = { site_content: "text", events: "memory", calendar_entries: "calendar date", officers: "officer", pages: "page" };
  screens.home = async function () {
    var log = must(await db.from("change_log").select("id,changed_at,who,action,table_name,label").order("id", { ascending: false }).limit(40)), list = h("ul", { class: "items log" });
    fill(list, log.length ? log.map(function (c) {
      var name = c.table_name === "site_content" ? (c.label.slice(-5) === "_page" ? c.label.replace("_page", "") + " title" : (KC.forms[c.label] || {}).title || c.label) : c.label;
      return h("li", {}, h("div", {}, h("strong", {}, (c.who || "Someone") + " " + WORD[c.action] + " “" + name + "”"), h("span", {}, PLACE[c.table_name] + ", " + new Date(c.changed_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))),
        c.action !== "insert" && btn(c.action === "delete" ? "Bring back" : "Undo", async function (e) {
          var b = e.currentTarget; if (c.action === "update" && !await ask("Go back to the older version?", "This replaces the current “" + name + "” with how it was before this change.", [["Go back", true, ""]])) return;
          busy(b, async function () { var old = must(await db.from("change_log").select("old_row").eq("id", c.id).single()).old_row; must(await db.from(c.table_name).upsert(old).select()); toast("Done. The older version is back."); screens.home(); });
        }, "small plain"));
    }) : h("li", { class: "none" }, "No changes yet. Your first edit will show up here."));
    put(title("Hi" + (me.name ? ", " + me.name : "") + "!", "index.html"), h("div", { class: "quick" }, [["events/new", "Add a memory", "camera"], ["calendar/new", "Add to the calendar", "plane"], ["officers", "Update officers", "star"], ["pages/new", "Add a page", "leaf"]].map(function (q, i) { return h("a", { href: "#" + q[0] }, KC.sticker(q[2], [-6, 5, -4, 7][i]), q[1]); })),
      h("h2", {}, "Recent changes"), h("p", { class: "hint" }, "Made a mistake? Bring the older version back here."), list);
  };

  screens.photos = async function () {
    var got = await Promise.all([library()].concat(["site_content", "events", "officers", "pages"].map(async function (t) { return JSON.stringify(must(await db.from(t).select("*").limit(1000))); }))), files = got[0], text = got.slice(1).join(""), size = 0, state = { busy: 0, after: function () { if (location.hash === "#photos") { here = ""; return route(); } } };
    files.forEach(function (f) { size += f.size; f.used = text.indexOf(f.name) >= 0; });
    put(title("Photos"), h("p", {}, files.length + (files.length === 1 ? " photo, " : " photos, ") + (size / 1048576).toFixed(1) + " MB. The free Supabase plan holds about 1,000 MB."), h("p", { class: "tip" }, "Only post photos you have permission to share. Your school may need a signed media release for each student."),
      adder(true, function () {}, state), h("p", { class: "hint" }, "To put one of these photos on a page, open that page in the menu (Cover, Events, Officers) and press “Choose one already here”."),
      h("ul", { class: "lib" }, files.map(function (f) { return h("li", {}, h("img", { src: f.src, alt: "", loading: "lazy" }), f.used ? h("span", {}, "On the website") : btn("Delete", async function (e) { var b = e.currentTarget; if (!await ask("Delete this photo?", "It is not used on any page. A deleted photo cannot come back.", [["Delete photo", true, "alt"]])) return; busy(b, async function () { if (!must(await bucket().remove([f.name])).length) throw new Error("The photo was not deleted."); toast("Photo deleted."); screens.photos(); }); }, "small plain del")); })));
    open = { dirty: function () { return state.busy > 0; } };
  };

  function link(email, token) {             // shows a new invite link once
    var url = location.origin + location.pathname + "#join=" + token, local = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), box = h("input", { type: "text", readonly: true, "aria-label": "Invite link", onfocus: function () { box.select(); } }); box.value = url;
    var text = "Hi!\n\nYou are invited to help edit our Key Club scrapbook website. Open this link and choose a password:\n\n" + url + "\n\nSign up with this same email address. The link works once and lasts 7 days.";
    return h("div", { class: "newlink" }, h("strong", {}, "Invite for " + email), local && h("p", { class: "err" }, "This link only works on this computer. Put the website online first, open the editor there and make the invite again."), h("p", {}, "Copy this now, because it is shown only once. It works one time, for 7 days."), box, h("div", { class: "rowbtns" }, btn("Copy link", function (e) { var b = e.currentTarget; navigator.clipboard.writeText(url).then(function () { b.textContent = "Copied"; }, function () { box.focus(); }); }, "small"), h("a", { class: "btn small plain", href: "mailto:" + encodeURIComponent(email) + "?subject=" + encodeURIComponent("Help edit our Key Club scrapbook") + "&body=" + encodeURIComponent(text) }, "Write the email")));
  }
  screens.team = async function (a, shown) {
    if (me.role !== "admin") { put(title("Team"), h("p", {}, "Only administrators can manage the team.")); return; }
    var team = must(await db.from("team_members").select("*").order("created_at")), inv = must(await db.from("invites").select("id,email,role,expires_at").order("created_at", { ascending: false })), spot = h("div", {}, shown), roles = [["editor", "Editor"], ["admin", "Administrator"]];
    var f = form([{ n: "email", label: "Their email", type: "email", max: 120, need: true }, { n: "role", label: "Role", type: "choice", of: roles }], {}, { label: "Make an invite link", save: async function (v) { var t = must(await db.rpc("create_invite", { p_email: v.email, p_role: v.role })); open = null; await screens.team(null, link(v.email, t)); } });
    put(title("Team"), h("p", {}, "Editors can change everything on the website. Administrators can also manage this team."), spot, h("h2", {}, "Invite someone"), f.el, h("h2", {}, "On the team"),
      h("ul", { class: "items" }, team.map(function (p) {
        var self = p.user_id === me.user_id, sel = h("select", { "aria-label": "Role for " + p.email, onchange: async function () { var want = sel.value; try { if (self && !await ask("Change your own role?", "You will no longer be able to manage the team.", [["Change it", true, "alt"]])) { sel.value = p.role; return; } must(await db.rpc("set_member_role", { p_user: p.user_id, p_role: want })); p.role = want; toast("Role changed."); if (self) start(); } catch (e) { sel.value = p.role; toast(say(e), true); } } }, roles.map(function (r) { return h("option", { value: r[0] }, r[1]); })); sel.value = p.role;
        return h("li", {}, h("div", {}, h("strong", {}, (p.name || p.email) + (self ? " (you)" : "")), p.name && h("span", {}, p.email)), sel, !self && btn("New password link", async function (e) { var b = e.currentTarget; if (!await ask("Make a new sign-in link?", "Their old password stops working now. They choose a new one with the link.", [["Make the link", true, ""]])) return; busy(b, async function () { must(await db.rpc("remove_member", { p_user: p.user_id })); var t = must(await db.rpc("create_invite", { p_email: p.email, p_role: p.role })); open = null; await screens.team(null, link(p.email, t)); }); }, "small plain"),
          !self && btn("Remove", async function (e) { var b = e.currentTarget; if (!await ask("Remove " + (p.name || p.email) + "?", "They lose access right away. Everything they made stays on the website.", [["Remove", true, "alt"]])) return; busy(b, async function () { must(await db.rpc("remove_member", { p_user: p.user_id })); toast("Removed."); screens.team(); }); }, "small plain del"));
      })), inv.length > 0 && [h("h2", {}, "Waiting to join"), h("ul", { class: "items" }, inv.map(function (i) { return h("li", {}, h("div", {}, h("strong", {}, i.email), h("span", {}, (i.role === "admin" ? "Administrator" : "Editor") + (new Date(i.expires_at) < new Date() ? ", link expired" : ", link works until " + new Date(i.expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })))), btn("Cancel invite", function (e) { busy(e.currentTarget, async function () { must(await db.from("invites").delete().eq("id", i.id)); toast("Invite canceled."); screens.team(); }); }, "small plain")); }))]);
    open = f;
  };

  var TABLES = ["site_content", "events", "calendar_entries", "officers", "pages"];
  screens.settings = async function () {
    await content("settings"); var site = open;
    var pass = form(PASS, {}, { label: "Change password", check: samePass, save: async function (v) { must(await db.auth.updateUser({ password: v.password })); toast("Your password is changed."); screens.settings(); } });
    var note = must(await db.from("site_content").select("value").eq("key", "settings").maybeSingle()), sample = note && note.value.sample_note && note.value.setup_at && await untouched(new Date(note.value.setup_at));
    var name = form([{ n: "name", label: "Your name", max: 80, need: true, auto: "name", help: "Other editors see this next to your changes instead of your email." }], { name: me.name }, { label: "Save your name", save: async function (v) { must(await db.from("team_members").update({ name: v.name.trim() }).eq("user_id", me.user_id).select("name").single()); me.name = v.name.trim(); open = null; toast("Your name is saved."); await screens.settings(); } });
    var file = h("input", { type: "file", accept: ".json", class: "sr", tabindex: "-1", "aria-hidden": "true", onchange: restore });
    main.append(h("h2", {}, "Your name"), name.el, h("h2", {}, "Your password"), pass.el);
    if (sample && sample.total) main.append(h("h2", {}, "Clear the samples"), h("p", {}, "This deletes the " + sample.total + " sample memories, dates, officers and pages that nobody has edited yet. Your own items stay."), btn("Delete sample items", async function (e) { var b = e.currentTarget; if (!await ask("Delete " + sample.total + " sample items?", "Only starter items that nobody changed are removed.", [["Delete samples", true, "alt"]])) return; busy(b, async function () { for (var t in sample.ids) if (sample.ids[t].length) must(await db.from(t).delete().in("id", sample.ids[t])); toast("The samples are gone."); screens.settings(); }); }, "plain"));
    if (me.role === "admin") main.append(h("h2", {}, "Backup"), h("p", {}, "Save a copy of all text, events, dates and officers once a month. The free database has no automatic backups. Photos are not inside this file."), h("div", { class: "rowbtns" }, btn("Download a backup", function (e) { busy(e.currentTarget, backup); }, "plain"), btn("Restore from a backup", function () { file.click(); }, "plain"), file));
    open = { dirty: function () { return site.dirty() || name.dirty() || pass.dirty(); } };
    async function backup() { var out = { made: new Date().toISOString() }; for (var i = 0; i < TABLES.length; i++) { var t = TABLES[i], page; out[t] = []; do { page = must(await db.from(t).select("*").order(t === "site_content" ? "key" : "id").range(out[t].length, out[t].length + 999)); out[t] = out[t].concat(page); } while (page.length === 1000); } var a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" })), download: "key-club-backup-" + KC.iso(new Date()) + ".json" }); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
    async function restore() {
      try { var data = JSON.parse(await file.files[0].text()); if (!TABLES.every(function (t) { return Array.isArray(data[t]); })) throw new Error("This is not a backup from this website."); if (!await ask("Restore this backup?", "It was made on " + new Date(data.made).toLocaleDateString("en-US") + ". Items in it go back to how they were. Newer items stay.", [["Restore", true, "alt"]])) return; for (var i = 0; i < TABLES.length; i++) if (data[TABLES[i]].length) must(await db.from(TABLES[i]).upsert(data[TABLES[i]])); toast("The backup is restored."); screens.settings(); }
      catch (e) { toast(e instanceof SyntaxError ? "This file is not a backup." : say(e), true); } finally { file.value = ""; }
    }
  };
  async function untouched(setup) {         // starter rows: made by setup.sql itself and never edited since
    var ts = TABLES.slice(1), all = await Promise.all(ts.map(async function (t) { return must(await db.from(t).select("id,created_at,updated_at").limit(1000)); })), out = { ids: {}, total: 0 };
    all.forEach(function (l, i) { out.ids[ts[i]] = l.filter(function (r) { return r.created_at === r.updated_at && Math.abs(new Date(r.created_at) - setup) < 5000; }).map(function (r) { return r.id; }); out.total += out.ids[ts[i]].length; });
    return out;
  }

  /* ---------- Signing in ---------- */
  var PASS = [{ n: "password", label: "New password", type: "password", need: true, auto: "new-password", help: "At least 10 characters. Do not reuse your school password." }, { n: "again", label: "New password again", type: "password", need: true, auto: "new-password" }];
  function samePass(v) { return { password: v.password && v.password.length < 10 ? "Use at least 10 characters." : null, again: v.password !== v.again ? "The two passwords are different." : null }; }
  function card(head) { app.className = "gate"; open = null; fill(app, h("main", { id: "main", class: "card" }, KC.fix("tape"), h("h1", {}, head), [].slice.call(arguments, 1), h("p", { class: "back" }, h("a", { href: "index.html" }, "Back to the scrapbook"))), tray); }
  function signIn() {
    var f = form([{ n: "email", label: "Email", type: "email", need: true, auto: "username" }, { n: "password", label: "Password", type: "password", need: true, auto: "current-password" }], {}, { label: "Sign in", save: async function (v) { must(await db.auth.signInWithPassword(v)); await start(); } });
    card("Officer sign in", f.el, C.emailReady ? btn("I forgot my password", function () {
      var r = form([{ n: "email", label: "Email", type: "email", need: true, auto: "username" }], {}, { label: "Email me a link", save: async function (v) { must(await db.auth.resetPasswordForEmail(v.email, { redirectTo: location.href.split("#")[0] })); card("Check your email", h("p", {}, "If that address has an account, a link is on its way.")); } }); card("Reset your password", r.el);
    }, "small plain") : h("p", { class: "hint" }, "Forgot your password? Ask an administrator for a new password link."));
  }
  function newPassword() { var f = form(PASS, {}, { label: "Save password", check: samePass, save: async function (v) { must(await db.auth.updateUser({ password: v.password })); await start(); } }); card("Choose a new password", f.el); }
  async function join(user) {
    var accept = async function (name) { must(await db.rpc("accept_invite", { p_token: joinToken, p_name: name })); joinToken = ""; history.replaceState(null, "", location.pathname + location.search); await start(); };
    if (user) { card("Join the team", h("p", {}, "You are signed in as " + user.email + "."), btn("Join with this account", function (e) { busy(e.currentTarget, function () { return accept(""); }); }), btn("Use another account", async function () { await db.auth.signOut(); join(null); }, "plain")); return; }
    var f = form([{ n: "name", label: "Your name", max: 80, need: true, auto: "name", help: "Other editors see this next to your changes." }, { n: "email", label: "Email", type: "email", need: true, auto: "username", help: "Use the address your invite was made for." }].concat(PASS), {}, { label: "Join the team", check: samePass, save: async function (v) {
      var r = must(await db.auth.signUp({ email: v.email, password: v.password })); if (!r.session) throw new Error("Email not confirmed"); await accept(v.name);
    } });
    card("Join the team", h("p", {}, "You were invited to help edit the scrapbook."), f.el);
  }

  /* ---------- Frame and navigation ---------- */
  var MENU = [["", [["home", "Home"]]], ["Pages", [["cover", "Cover"], ["about", "About"], ["what_we_do", "What We Do"], ["pledge", "Pledge"], ["chapter", "Chapter info"]]], ["Collections", [["events", "Events"], ["calendar", "Calendar"], ["officers", "Officers"], ["pages", "Extra pages"]]], ["Manage", [["photos", "Photos"], ["team", "Team"], ["settings", "Settings"]]]];
  var here = "", turn = 0;
  function frame() {
    var menu = MENU.map(function (g) { return [g[0], g[1].filter(function (i) { return i[0] !== "team" || me.role === "admin"; })]; });
    var jump = h("select", { class: "jump", "aria-label": "Go to", onchange: function () { location.hash = "#" + jump.value; } }, menu.map(function (g) { var o = g[1].map(function (i) { return h("option", { value: i[0] }, i[1]); }); return g[0] ? h("optgroup", { label: g[0] }, o) : o; }));
    var out = function () { return btn("Sign out", async function () { if (open && open.dirty() && !await leave()) return; open = null; await db.auth.signOut(); location.hash = ""; start(); }, "small plain"); };
    app.className = "studio"; main = h("main", { id: "main" });
    fill(app, h("aside", { class: "side" }, h("a", { class: "brand", href: "index.html" }, "KEY ", h("b", {}, "CLUB")), jump, h("nav", { "aria-label": "Editor" }, menu.map(function (g) { return [g[0] && h("p", {}, g[0]), g[1].map(function (i) { return h("a", { href: "#" + i[0], "data-to": i[0] }, i[1]); })]; })), out()), main, tray);
  }
  function leave() { return ask("Leave without saving?", "Your changes on this screen are not saved yet.", [["Leave", true, "alt"]]); }
  var last = Promise.resolve();
  async function route() {
    if (!me || !main) return; var to = location.hash.slice(1) || "home"; if (to === here && main.children.length) return;
    if (open && open.dirty()) { history.replaceState(null, "", "#" + here); var j = document.querySelector(".jump"); if (j) j.value = here.split("/")[0]; if (!await leave()) return; open = null; history.replaceState(null, "", "#" + to); }
    var p = to.split("/"), name = screens[p[0]] ? p[0] : "home", mine = ++turn; open = null; here = to;
    app.querySelectorAll("[data-to]").forEach(function (a) { if (a.dataset.to === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); document.querySelector(".jump").value = name;
    var before = last, done; last = new Promise(function (r) { done = r; }); put(h("p", { class: "loading" }, "Opening…"));
    await Promise.race([before, new Promise(function (r) { setTimeout(r, 8000); })]);      // let a slow screen finish first, so it cannot draw over this one
    if (mine !== turn) { done(); return; } open = null; put(h("p", { class: "loading" }, "Opening…"));
    try { await screens[name](p[1]); if (mine === turn) { scrollTo(0, 0); var t = main.querySelector("h1"); if (t) t.focus({ preventScroll: true }); } } catch (e) { console.error(e); if (mine === turn) put(title("Something went wrong"), h("p", {}, say(e)), btn("Try again", function () { here = ""; route(); })); } finally { done(); }
  }
  addEventListener("hashchange", function () { var t = location.hash.match(/^#join=([0-9a-f]{64})$/); if (t) { joinToken = t[1]; start(); } else route(); });
  addEventListener("beforeunload", function (e) { if (open && open.dirty()) e.preventDefault(); });

  async function start() {
    me = null; main = null; here = "";
    try {
      var s = must(await db.auth.getSession()).session, user = s && s.user;
      if (user) me = must(await db.from("team_members").select("*").eq("user_id", user.id).maybeSingle());
      if (joinToken && !me) return join(user);
      if (!user) return signIn();
      if (!me) return card("No access yet", h("p", {}, "You are signed in as " + user.email + ", but this account is not on the team. Ask an administrator for an invite link."), btn("Sign out", async function () { await db.auth.signOut(); start(); }));
      if (joinToken) { joinToken = ""; history.replaceState(null, "", location.pathname); }
      frame(); await route();
    } catch (e) { console.error(e); card("We could not open the editor", h("p", {}, say(e)), btn("Try again", start)); }
  }

  if (!KC.live) card("Not connected yet", h("p", {}, "The editor needs its database before anyone can sign in. You only do this once."), h("ol", { class: "todo" }, h("li", {}, "Make a free project on supabase.com."), h("li", {}, "Run supabase/setup.sql in its SQL Editor."), h("li", {}, "Put the project URL and the publishable key into js/config.js.")), h("p", {}, "SETUP.md in the website folder walks through every step."));
  else if (!window.supabase) card("We could not open the editor", h("p", {}, "A part of the editor did not load. Check your connection, or try a network that does not block cdn.jsdelivr.net."), btn("Try again", function () { location.reload(); }));
  else { db = window.supabase.createClient(KC.base, C.supabaseKey); db.auth.onAuthStateChange(function (event) { if (event === "PASSWORD_RECOVERY") setTimeout(newPassword, 0); }); start(); }
})();
