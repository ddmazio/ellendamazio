/* =========================================================
   ellendamazio.com · portfolio.js
   Plain JS, no libraries. Each block only runs when its
   elements are on the page.
   ========================================================= */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = matchMedia("(max-width: 899px)");
  const EMAIL = "ellensdamazio@gmail.com";

  /* ---------- Reduced motion: pause looping videos ---------- */
  if (reduce) {
    document.querySelectorAll("video[autoplay]").forEach((v) => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; });
  }

  /* ---------- Images and videos fade in when they load ---------- */
  if (!reduce) {
    document.querySelectorAll(".card__media img, .card__media video, .case-hero img, .case-hero video, .gallery img, .gallery video, .case-section__body img, .case-section__body video, .fun-item__media img, .fun-item__media video, .about__still").forEach((m) => {
      const ready = m.tagName === "VIDEO" ? m.readyState >= 2 : (m.complete && m.naturalWidth > 0);
      if (ready) return;
      m.classList.add("fade-media");
      const done = () => m.classList.add("is-loaded");
      m.addEventListener(m.tagName === "VIDEO" ? "loadeddata" : "load", done, { once: true });
      m.addEventListener("error", done, { once: true });
    });
  }

  /* ---------- Clock: visitor's city and time ---------- */
  const clocks = document.querySelectorAll("[data-clock]");
  if (clocks.length) {
    let city = "";
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      city = tz.split("/").pop().replace(/_/g, " ");
    } catch (e) { /* no Intl: time only */ }
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => {
      const t = fmt.format(new Date());
      clocks.forEach((c) => { c.textContent = city ? `${city}, ${t}` : t; });
    };
    tick();
    // Update on the minute, then every minute
    setTimeout(() => { tick(); setInterval(tick, 60000); }, (60 - new Date().getSeconds()) * 1000);
  }

  /* ---------- Email: one click copies the address ---------- */
  document.querySelectorAll("[data-copy-email]").forEach((el) => {
    el.addEventListener("click", async (e) => {
      if (!navigator.clipboard) return; // falls back to mailto
      e.preventDefault();
      try { await navigator.clipboard.writeText(EMAIL); } catch (err) { location.href = `mailto:${EMAIL}`; return; }
      const label = el.querySelector("[data-copy-label]") || el;
      const original = label.textContent;
      label.textContent = "Copied";
      el.setAttribute("aria-label", "Email address copied");
      clearTimeout(el._t);
      el._t = setTimeout(() => { label.textContent = original; el.removeAttribute("aria-label"); }, 1600);
    });
  });

  /* ---------- Home: filter + two staggered columns ---------- */
  const grid = document.querySelector("[data-grid]");
  if (grid) {
    const cards = [...grid.querySelectorAll(".card")];
    const pills = [...document.querySelectorAll(".filter__pill")];
    const cols = [document.createElement("div"), document.createElement("div")];
    cols.forEach((c) => c.className = "grid__col");

    const layout = () => {
      const visible = cards.filter((c) => !c.hidden);
      if (mobile.matches) {
        grid.classList.remove("is-split");
        cols.forEach((c) => c.remove());
        visible.concat(cards.filter((c) => c.hidden)).forEach((c) => grid.appendChild(c));
        return;
      }
      grid.classList.add("is-split");
      cols.forEach((c) => grid.appendChild(c));
      visible.forEach((c, i) => cols[i % 2].appendChild(c));
      cards.filter((c) => c.hidden).forEach((c) => cols[1].appendChild(c));
    };

    const apply = (f) => {
      cards.forEach((c) => { c.hidden = f !== "all" && !c.dataset.categories.split(" ").includes(f); });
      layout();
    };
    pills.forEach((p) => p.addEventListener("click", () => {
      if (p.getAttribute("aria-pressed") === "true") return;
      pills.forEach((q) => q.setAttribute("aria-pressed", String(q === p)));
      const f = p.dataset.filter;
      if (reduce) { apply(f); return; }
      grid.classList.add("is-fading");
      clearTimeout(grid._t);
      grid._t = setTimeout(() => { apply(f); requestAnimationFrame(() => grid.classList.remove("is-fading")); }, 160);
    }));
    layout();
    mobile.addEventListener("change", layout);
  }

  /* ---------- Case index: highlight the current section ---------- */
  const indexLinks = [...document.querySelectorAll(".case-index a")];
  if (indexLinks.length && "IntersectionObserver" in window) {
    const byId = new Map(indexLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    const list = indexLinks[0].closest(".case-index");
    const dot = document.createElement("span");
    dot.className = "case-index__dot"; dot.setAttribute("aria-hidden", "true");
    list.appendChild(dot);
    const setCurrent = (id) => indexLinks.forEach((a) => {
      const on = a === byId.get(id);
      a.classList.toggle("is-current", on);
      if (on) {
        a.setAttribute("aria-current", "true");
        dot.style.transform = `translateY(${a.offsetTop + a.offsetHeight / 2 - 4}px)`;
        dot.classList.add("is-on");
      } else a.removeAttribute("aria-current");
    });
    const io = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (seen[0]) setCurrent(seen[0].target.id);
    }, { rootMargin: "-20% 0px -60% 0px" });
    sections.forEach((s) => io.observe(s));
    if (sections[0]) setCurrent(sections[0].id);
  }

  /* ---------- About: the photo that moves like the DVD logo ---------- */
  const stage = document.getElementById("about-stage");
  if (stage) {
    const photo = stage.querySelector(".about__photo");
    const srcs = (stage.dataset.photos || "").split(",").map((s) => s.trim()).filter(Boolean);
    srcs.forEach((s) => { const i = new Image(); i.src = s; }); // preload
    let idx = 0, x = 20, y = 20, vx = 90, vy = 90, last = 0, raf = 0;
    const next = () => { idx = (idx + 1) % srcs.length; photo.src = srcs[idx]; };
    const step = (now) => {
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      const W = stage.clientWidth - photo.offsetWidth, H = stage.clientHeight - photo.offsetHeight;
      x += vx * dt; y += vy * dt;
      let hit = false;
      if (x <= 0) { x = 0; vx = Math.abs(vx); hit = true; } else if (x >= W) { x = W; vx = -Math.abs(vx); hit = true; }
      if (y <= 0) { y = 0; vy = Math.abs(vy); hit = true; } else if (y >= H) { y = H; vy = -Math.abs(vy); hit = true; }
      if (hit && srcs.length > 1) next();
      photo.style.transform = `translate(${x}px, ${y}px)`;
      raf = requestAnimationFrame(step);
    };
    const start = () => { if (!raf && !reduce && !mobile.matches) { last = 0; raf = requestAnimationFrame(step); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    if (reduce) photo.style.transform = "translate(20px, 20px)";
    start();
    mobile.addEventListener("change", () => (mobile.matches ? stop() : start()));
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }

  /* ---------- Fun: hover preview, drag for fun, grid ---------- */
  const fun = document.querySelector("[data-fun]");
  if (fun) {
    const index = fun.querySelector(".fun-index");
    const preview = fun.querySelector(".fun-preview");
    const stamps = fun.querySelector(".fun-stamps");
    const rows = [...fun.querySelectorAll(".fun-row")];
    const toggle = document.querySelector(".fun-controls__toggle");
    const mediaFor = (row) => {
      const src = row.dataset.src;
      if (/\.(mp4|webm)$/i.test(src)) {
        const v = document.createElement("video");
        Object.assign(v, { src, muted: true, loop: true, playsInline: true, autoplay: !reduce });
        v.setAttribute("muted", ""); return v;
      }
      const i = document.createElement("img"); i.src = src; i.alt = ""; return i;
    };
    const place = (el, row, clientX) => {
      const box = index.getBoundingClientRect(), r = row.getBoundingClientRect();
      const left = Math.min(Math.max(0, clientX - box.left + 24), box.width - el.offsetWidth);
      el.style.left = `${left}px`;
      el.style.top = `${r.top - box.top + r.height / 2 - el.offsetHeight / 2}px`;
    };

    let dragging = false, moved = false, lastStamped = null;
    rows.forEach((row) => {
      row.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        rows.forEach((r) => r.classList.toggle("is-active", r === row));
        if (dragging) {
          if (row !== lastStamped) {
            const s = document.createElement("div"); s.className = "fun-stamp";
            s.appendChild(mediaFor(row)); stamps.appendChild(s);
            const box = index.getBoundingClientRect();
            s.style.left = `${Math.min(Math.max(0, e.clientX - box.left - 100), box.width - 200)}px`;
            s.style.top = `${e.clientY - box.top - 80}px`;
            lastStamped = row; moved = true;
          }
          return;
        }
        preview.replaceChildren(mediaFor(row));
        preview.classList.add("is-visible");
        const m = preview.firstElementChild;
        const update = () => place(preview, row, e.clientX);
        m.addEventListener(m.tagName === "IMG" ? "load" : "loadeddata", update, { once: true });
        update();
      });
      row.addEventListener("pointermove", (e) => { if (!dragging && preview.classList.contains("is-visible")) place(preview, row, e.clientX); });
    });
    // Keyboard: focus shows the item's image, like hover does
    rows.forEach((row) => {
      row.addEventListener("focus", () => {
        rows.forEach((r) => r.classList.toggle("is-active", r === row));
        preview.replaceChildren(mediaFor(row));
        preview.classList.add("is-visible");
        const t = row.querySelector(".fun-row__title").getBoundingClientRect();
        const m = preview.firstElementChild;
        const update = () => place(preview, row, t.right);
        m.addEventListener(m.tagName === "IMG" ? "load" : "loadeddata", update, { once: true });
        update();
      });
      row.addEventListener("blur", () => { preview.classList.remove("is-visible"); row.classList.remove("is-active"); });
    });
    index.addEventListener("pointerleave", () => { preview.classList.remove("is-visible"); rows.forEach((r) => r.classList.remove("is-active")); });
    index.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("a")) return;
      dragging = true; moved = false; lastStamped = null;
      preview.classList.remove("is-visible");
      e.preventDefault();
    });
    window.addEventListener("pointerup", () => {
      if (!dragging) return;
      dragging = false;
      if (!moved) stamps.replaceChildren(); // a click clears the collage
    });

    if (toggle) toggle.addEventListener("click", () => {
      const grid = document.body.classList.toggle("is-grid");
      toggle.textContent = grid ? "See index" : "See grid";
      toggle.setAttribute("aria-pressed", String(grid));
      preview.classList.remove("is-visible");
    });

    // Mobile: tap an image to show its description
    fun.querySelectorAll(".fun-item").forEach((item) => {
      item.addEventListener("click", (e) => {
        if (!mobile.matches || e.target.closest("a")) return;
        const open = item.classList.toggle("is-open");
        item.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ---------- Intro: bitmap wall (home, first visit only) ---------- */
  const wall = document.getElementById("wall");
  const html = document.documentElement;
  if (wall) {
    if (html.classList.contains("intro-on")) runIntro();
    else { wall.remove(); document.body.classList.add("ready"); }
  } else {
    document.body.classList.add("ready");
  }

  function runIntro() {
    try { localStorage.setItem("ed.introSeen", "1"); } catch (e) { /* private mode */ }
    const INK = { green: "#00A95C", pink: "#FF48B0", blue: "#0078BF", dim: "rgba(255,72,176,.28)" };
    const DPR = Math.min(2, window.devicePixelRatio || 1);
    const hash = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
    const setup = (c, w, h) => { c.width = Math.round(w * DPR); c.height = Math.round(h * DPR); const x = c.getContext("2d"); x.setTransform(DPR, 0, 0, DPR, 0, 0); return x; };
    function makeNoise(seed) {
      const r = rng(seed), P = new Float32Array(256 * 256);
      for (let i = 0; i < P.length; i++) P[i] = r();
      const at = (x, y) => P[((y & 255) << 8) | (x & 255)];
      const sm = (t) => t * t * (3 - 2 * t);
      return (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
        const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
        return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
      };
    }
    const fbm = (n, x, y) => n(x, y) * .6 + n(x * 2.1, y * 2.1) * .3 + n(x * 4.3, y * 4.3) * .1;
    function glyph(ctx, kind, x, y, r, color, on, rand) {
      ctx.save(); ctx.translate(x, y);
      if (!on) { ctx.strokeStyle = INK.dim; ctx.lineWidth = Math.max(.6, r * .1); ctx.beginPath(); ctx.arc(0, 0, r * .92, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); return; }
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = r * .9; ctx.beginPath();
      if (kind === "circle") ctx.arc(0, 0, r * .9, 0, Math.PI * 2);
      else if (kind === "diamond") { ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); }
      else if (kind === "star") { const k = r * .22; ctx.moveTo(0, -r); ctx.quadraticCurveTo(k, -k, r, 0); ctx.quadraticCurveTo(k, k, 0, r); ctx.quadraticCurveTo(-k, k, -r, 0); ctx.quadraticCurveTo(-k, -k, 0, -r); }
      else ctx.rect(-r * .55, -r * .75, r * 1.1, r * 1.5);
      ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(0,0,0,.35)";
      const n = Math.round(r * 1.4);
      for (let i = 0; i < n; i++) ctx.fillRect((rand() - .5) * r * 1.6, (rand() - .5) * r * 1.6, Math.max(1, r * .14), Math.max(1, r * .14));
      ctx.restore();
    }

    const S = innerWidth < 700 ? 9 : 11, W = innerWidth, H = innerHeight;
    const ctx = setup(wall, W, H);
    const cols = Math.ceil(W / S), rows = Math.ceil(H / S);
    const nA = makeNoise(7), nB = makeNoise(13), nC = makeNoise(29);
    const KINDS = ["circle", "diamond", "star", "square"], PAL = [INK.green, INK.pink, INK.blue, "#ffffff"];
    const r = S / 2 * .8;
    const sprite = (kind, color, on, v) => { const c = document.createElement("canvas"); glyph(setup(c, S, S), kind, S / 2, S / 2, r, color, on, rng(v * 97 + 5)); return c; };
    const spr = {};
    for (const k of KINDS) { spr[k] = {}; for (const c of PAL) spr[k][c] = [0, 1, 2].map((v) => sprite(k, c, true, v)); }
    const ring = sprite("circle", INK.pink, false, 0);

    const cells = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const u = i / cols, v = j / rows, f = fbm(nA, u * 4, v * 4), h = hash(i + 101, j + 7);
      const band = u * .85 + (f - .5) * .3;
      let kind, color, on;
      if (band < .36) { kind = "circle"; color = h < .85 ? INK.green : INK.blue; on = fbm(nB, u * 10, v * 10) > (band < .14 ? .5 : band > .27 ? .38 : .62); }
      else if (band < .62) { kind = h < .6 ? "diamond" : "circle"; color = h < .45 ? INK.pink : h < .8 ? INK.green : INK.blue; on = fbm(nB, u * 10, v * 10) > .4; }
      else { kind = "star"; color = h < .45 ? INK.blue : h < .75 ? INK.green : INK.pink; on = fbm(nB, u * 10, v * 10) > .47; }
      if (nC(i * .9, j * .9) > .93) { kind = "square"; color = INK.blue; on = true; }
      const jitter = hash(i + 3, j + 991);
      cells.push({
        x: i * S, y: j * S, kind, color, on, v: (i * 3 + j) % 3,
        lightAt: u * .75 + f * .35 + jitter * .12,
        goneAt: Math.min(1, Math.max(0, (fbm(nC, u * 3.2, v * 3.2) - .3) * 2.2)) * .85 + jitter * .15,
        breathe: f * 6.28,
      });
    }

    const LIGHT = 1.9, HOLD = .7, DISSOLVE = 1.9, t0 = performance.now();
    let revealed = false;
    const frame = (now) => {
      const t = (now - t0) / 1000, light = t / LIGHT, d = (t - LIGHT - HOLD) / DISSOLVE;
      if (d >= 0 && !revealed) { revealed = true; wall.style.background = "transparent"; document.body.classList.add("ready"); }
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#08080A";
      let alive = 0;
      for (const c of cells) {
        const gone = d - c.goneAt;
        if (gone > 0) continue;
        alive++;
        ctx.fillRect(c.x, c.y, S, S);
        const since = light - c.lightAt;
        if (since < 0) continue;
        if (gone > -.035) { ctx.drawImage(ring, c.x, c.y, S, S); continue; }
        if (gone > -.055 && c.on) { ctx.drawImage(spr[c.kind][INK.blue][c.v], c.x, c.y, S, S); continue; }
        if (!c.on) { if (Math.sin(t * 2.2 + c.breathe) > .96) ctx.drawImage(spr[c.kind][c.color][c.v], c.x, c.y, S, S); else ctx.drawImage(ring, c.x, c.y, S, S); continue; }
        ctx.drawImage(spr[c.kind][since < .05 ? "#ffffff" : c.color][c.v], c.x, c.y, S, S);
      }
      if (d > 0 && alive === 0) { wall.remove(); html.classList.remove("intro-on"); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
})();
