/* =========================================================
   ellendamazio.com, portfolio.js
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
    document.querySelectorAll(".card__media img, .card__media video, .row__media img, .row__media video, .case-hero img, .case-hero video, .gallery img, .gallery video, .case-section__body img, .case-section__body video, .fun-item__media img, .fun-item__media video, .about__still").forEach((m) => {
      const ready = m.tagName === "VIDEO" ? m.readyState >= 2 : (m.complete && m.naturalWidth > 0);
      if (ready) return;
      m.classList.add("fade-media");
      const done = () => m.classList.add("is-loaded");
      m.addEventListener(m.tagName === "VIDEO" ? "loadeddata" : "load", done, { once: true });
      m.addEventListener("error", done, { once: true });
      // phones may block the video (Low Power Mode), so the still image is enough to show it (23/dec/2026)
      if (m.tagName === "VIDEO" && m.poster) {
        const still = new Image();
        still.onload = still.onerror = done;
        still.src = m.poster;
      }
    });
  }

  /* ---------- Fixed masthead: share its height with the CSS ---------- */
  const masthead = document.querySelector(".masthead");
  if (masthead) {
    const bio = masthead.querySelector(".masthead__bio");
    const setH = () => {
      const root = document.documentElement.style;
      root.setProperty("--masthead-h", masthead.offsetHeight + "px");
      // left edge of the bio: case content lines up with it (13/dec/2026)
      if (bio) root.setProperty("--bio-left", bio.getBoundingClientRect().left + "px");
    };
    setH();
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(setH);
      // the clock gets its city after load and pushes the bio, so watch it too (23/dec/2026)
      [masthead, bio, masthead.querySelector(".masthead__right")].forEach((el) => el && ro.observe(el));
    }
    else addEventListener("resize", setH);

    // Phones: the bio and the links leave the fixed bar and scroll with the page (18/dec/2026)
    const links = masthead.querySelector(".masthead__links");
    const nav = masthead.querySelector(".masthead__nav");
    if (bio && links && nav) {
      const more = document.createElement("div");
      more.className = "masthead-more";
      const small = matchMedia("(max-width: 899px)");
      const place = () => {
        masthead.classList.toggle("is-compact", small.matches);
        if (small.matches) { more.append(bio, links); masthead.after(more); }
        else { masthead.insertBefore(bio, nav); nav.after(links); more.remove(); }
        setH();
      };
      place();
      small.addEventListener("change", place);
    }
  }

  /* ---------- Cases on phones: back to top after one screen (18/dec/2026, test) ---------- */
  if (document.querySelector("body.case .back-top")) {
    const up = document.createElement("a");
    up.className = "back-top back-top--float";
    up.href = "#top";
    up.setAttribute("aria-label", "Back to top");
    up.textContent = "↑";
    document.body.append(up);
    const show = () => up.classList.toggle("is-on", scrollY > innerHeight);
    show();
    addEventListener("scroll", show, { passive: true });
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

  /* ---------- Home index: filter, count and cover that follows the mouse ---------- */
  const index = document.querySelector("[data-index]");
  if (index) {
    const rows = [...index.querySelectorAll(".row")];
    const pills = [...document.querySelectorAll(".filter__pill")];
    const count = document.querySelector("[data-count]");
    const apply = (f) => {
      rows.forEach((r) => { r.hidden = f !== "all" && !r.dataset.categories.split(" ").includes(f); });
      if (count) count.textContent = rows.filter((r) => !r.hidden).length;
    };
    pills.forEach((p) => p.addEventListener("click", () => {
      if (p.getAttribute("aria-pressed") === "true") return;
      pills.forEach((q) => q.setAttribute("aria-pressed", String(q === p)));
      const f = p.dataset.filter;
      if (reduce) { apply(f); return; }
      index.classList.add("is-fading");
      clearTimeout(index._t);
      index._t = setTimeout(() => { apply(f); requestAnimationFrame(() => index.classList.remove("is-fading")); }, 160);
    }));
    // Cover preview: keep it inside the window
    let raf = 0, px = 0, py = 0;
    index.addEventListener("mousemove", (e) => {
      px = Math.min(e.clientX, innerWidth - 400 - 32);
      py = Math.min(e.clientY, innerHeight - 300);
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        index.style.setProperty("--px", px + "px");
        index.style.setProperty("--py", py + "px");
      });
    }, { passive: true });
  }

  /* ---------- Case index: highlight the current section ---------- */
  const indexLinks = [...document.querySelectorAll(".case-index a")];
  if (indexLinks.length) {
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
    // Current section: the last one whose top passed a line at 35% of the screen. Near the end of the
    // page the line slides down to the bottom, so the short last sections get their turn (18/dec/2026).
    let picked = null; // a clicked item stays marked until the visitor scrolls again
    let queued = false;
    const update = () => {
      queued = false;
      if (picked) return setCurrent(picked);
      const left = document.documentElement.scrollHeight - innerHeight - scrollY;
      const line = innerHeight * 0.35 + Math.max(0, innerHeight * 0.65 - Math.max(0, left));
      const tops = sections.map((el) => el.getBoundingClientRect().top);
      let i = 0;
      tops.forEach((top, k) => { if (top <= line) i = k; });
      while (i > 0 && Math.abs(tops[i - 1] - tops[i]) < 2) i--; // side by side: mark the first
      if (left < 24) i = sections.length - 1; // end of the page: always the last one
      setCurrent(sections[i].id);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    const release = () => { picked = null; };
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach((t) => addEventListener(t, release, { passive: true }));
    indexLinks.forEach((link) => link.addEventListener("click", () => { picked = link.getAttribute("href").slice(1); queue(); }));
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    addEventListener("load", queue);
    if (sections.length) update();
  }

  /* ---------- About: the photo that moves like the DVD logo ---------- */
  const stage = document.getElementById("about-stage");
  if (stage) {
    const photo = stage.querySelector(".about__photo");
    const srcs = (stage.dataset.photos || "").split(",").map((s) => s.trim()).filter(Boolean);
    srcs.forEach((s) => { const i = new Image(); i.src = s; }); // preload
    let idx = 0, x = 20, y = 20, vx = 70, vy = 70, last = 0, swapped = 0, raf = 0;
    const next = () => { idx = (idx + 1) % srcs.length; photo.src = srcs[idx]; };
    const step = (now) => {
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      const W = stage.clientWidth - photo.offsetWidth, H = stage.clientHeight - photo.offsetHeight;
      x += vx * dt; y += vy * dt;
      let hit = false;
      // a hit counts only while moving towards that edge: when the next photo is bigger
      // it can start past the edge, and that must not count as another hit
      if (x <= 0) { hit = hit || vx < 0; x = 0; vx = Math.abs(vx); } else if (x >= W) { hit = hit || vx > 0; x = W; vx = -Math.abs(vx); }
      if (y <= 0) { hit = hit || vy < 0; y = 0; vy = Math.abs(vy); } else if (y >= H) { hit = hit || vy > 0; y = H; vy = -Math.abs(vy); }
      // near a corner it hits two edges in a row: one photo change is enough
      if (hit && srcs.length > 1 && now - swapped > 1000) { swapped = now; next(); }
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

  /* ---------- Fun: drag for fun, keyboard preview, grid ---------- */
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
            // each image fades out on its own about 1 s later
            setTimeout(() => { s.classList.add("is-out"); setTimeout(() => s.remove(), 400); }, reduce ? 600 : 1000);
          }
          return;
        }
      });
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

  /* ---------- Screen recordings: in-page player (click outside to close) ---------- */
  const stageVideos = [...document.querySelectorAll(".project-stage__frame video")];
  if (stageVideos.length) {
    const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
    const dlg = document.createElement("dialog");
    dlg.className = "player";
    dlg.setAttribute("aria-label", "Video player");
    dlg.innerHTML =
      '<button class="player__close" type="button" aria-label="Close video">&times;</button>' +
      '<div class="player__inner">' +
        '<div class="player__frame"><video muted loop playsinline></video></div>' +
        '<div class="player__bar">' +
          '<button class="player__play" type="button" aria-label="Pause"></button>' +
          '<input class="player__seek" type="range" min="0" max="1000" value="0" aria-label="Seek">' +
          '<span class="player__time">0:00 / 0:00</span>' +
        '</div>' +
        '<p class="player__caption"></p>' +
        '<div class="player__nav">' +
          '<button class="player__prev" type="button" aria-label="Previous video">&larr;</button>' +
          '<span class="player__count"></span>' +
          '<button class="player__next" type="button" aria-label="Next video">&rarr;</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);
    const pv = dlg.querySelector("video"), frame = dlg.querySelector(".player__frame");
    const playBtn = dlg.querySelector(".player__play"), seek = dlg.querySelector(".player__seek");
    const timeEl = dlg.querySelector(".player__time"), cap = dlg.querySelector(".player__caption");
    const nav = dlg.querySelector(".player__nav"), count = dlg.querySelector(".player__count");
    const ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
    const ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
    let idx = 0;
    const syncPlay = () => { const p = pv.paused; playBtn.innerHTML = p ? ICON_PLAY : ICON_PAUSE; playBtn.setAttribute("aria-label", p ? "Play" : "Pause"); };
    const show = (i) => {
      idx = (i + stageVideos.length) % stageVideos.length;
      const src = stageVideos[idx];
      const fig = src.closest(".project-stage");
      frame.style.setProperty("--stage-bg", getComputedStyle(src.parentElement).backgroundColor);
      pv.src = src.currentSrc || src.src;
      pv.currentTime = 0;
      pv.play().catch(() => {});
      const strong = fig && fig.querySelector("figcaption strong");
      cap.textContent = (strong && strong.textContent) || src.getAttribute("aria-label") || "";
      count.textContent = (idx + 1) + " / " + stageVideos.length;
      nav.hidden = stageVideos.length < 2;
    };
    const open = (i) => { show(i); dlg.showModal(); };
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.addEventListener("close", () => { pv.pause(); pv.removeAttribute("src"); pv.load(); });
    dlg.addEventListener("click", (e) => { if (!e.target.closest(".player__frame, .player__bar, .player__nav, .player__caption")) close(); });
    dlg.addEventListener("keydown", (e) => {
      if (e.target === seek) return;
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
    });
    dlg.querySelector(".player__prev").addEventListener("click", () => show(idx - 1));
    dlg.querySelector(".player__next").addEventListener("click", () => show(idx + 1));
    playBtn.addEventListener("click", () => { pv.paused ? pv.play() : pv.pause(); });
    pv.addEventListener("click", () => { pv.paused ? pv.play() : pv.pause(); });
    pv.addEventListener("play", syncPlay);
    pv.addEventListener("pause", syncPlay);
    pv.addEventListener("timeupdate", () => {
      if (pv.duration) seek.value = Math.round((pv.currentTime / pv.duration) * 1000);
      timeEl.textContent = fmt(pv.currentTime) + " / " + fmt(pv.duration);
    });
    seek.addEventListener("input", () => { if (pv.duration) pv.currentTime = (seek.value / 1000) * pv.duration; });
    stageVideos.forEach((v, i) => {
      v.tabIndex = 0;
      v.setAttribute("role", "button");
      v.title = "Watch larger";
      v.addEventListener("click", () => open(i));
      v.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); } });
    });
    syncPlay();
  }

  /* ---------- Fun: every photo and video opens large (20/dec/2026) ---------- */
  const sheetMedia = [...document.querySelectorAll(".sheet__item [data-full]")];
  if (sheetMedia.length) {
    const dlg = document.createElement("dialog");
    dlg.className = "player viewer";
    dlg.setAttribute("aria-label", "Image viewer");
    dlg.innerHTML =
      '<button class="player__close" type="button" aria-label="Close">&times;</button>' +
      '<div class="viewer__frame"><img alt=""><video muted loop playsinline controls hidden></video></div>' +
      '<div class="viewer__bar">' +
        '<div aria-live="polite"><p class="viewer__title"></p><p class="viewer__text"></p></div>' +
        '<div class="player__nav">' +
          '<button class="viewer__prev" type="button" aria-label="Previous">&larr;</button>' +
          '<span class="viewer__count"></span>' +
          '<button class="viewer__next" type="button" aria-label="Next">&rarr;</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);
    const $ = (s) => dlg.querySelector(s);
    const frame = $(".viewer__frame"), img = $("img"), vid = $("video");
    let idx = 0, zoomW = 0;

    // Where the photo really sits inside the frame (object-fit: contain)
    const fit = () => {
      const r = img.getBoundingClientRect(), k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      return { w, h, x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2 };
    };
    const unzoom = () => { dlg.classList.remove("is-zoomed"); img.style.width = ""; };
    const measure = () => {
      unzoom();
      const ready = !img.hidden && img.naturalWidth > 0 && img.dataset.big === "1";
      const w = ready ? fit().w : 0;
      zoomW = Math.min(img.naturalWidth, w * 3);
      dlg.classList.toggle("can-zoom", ready && zoomW > w * 1.15);
    };
    const pan = (px, py) => {
      frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) * px;
      frame.scrollTop = (frame.scrollHeight - frame.clientHeight) * py;
    };
    const stopVideo = () => { vid.pause(); vid.removeAttribute("src"); vid.load(); };

    const show = (i) => {
      idx = (i + sheetMedia.length) % sheetMedia.length;
      const m = sheetMedia[idx], isVideo = m.tagName === "VIDEO";
      unzoom();
      dlg.classList.remove("can-zoom");
      stopVideo();
      img.hidden = isVideo; vid.hidden = !isVideo;
      img.dataset.big = "0";
      if (isVideo) {
        vid.poster = m.poster; vid.src = m.dataset.full;
        vid.setAttribute("aria-label", m.getAttribute("aria-label") || "");
        if (!reduce) vid.play().catch(() => {});
      } else {
        img.alt = m.alt; img.src = m.currentSrc || m.src; // the small copy first, then the original
        const big = new Image();
        big.onload = () => {
          if (sheetMedia[idx] !== m) return;
          img.onload = () => { img.onload = null; if (sheetMedia[idx] === m) { img.dataset.big = "1"; measure(); } };
          img.src = big.src;
        };
        big.src = m.dataset.full;
      }
      $(".viewer__title").textContent = m.closest(".sheet__group").querySelector(".sheet__title").textContent;
      $(".viewer__text").replaceChildren(...[...m.closest("figure").querySelector("figcaption").childNodes].map((n) => n.cloneNode(true)));
      $(".viewer__count").textContent = (idx + 1) + " / " + sheetMedia.length;
    };

    let swiped = false, sx = null, sy = 0;
    dlg.addEventListener("click", (e) => {
      if (swiped) { swiped = false; return; }
      if (e.target.closest(".player__close")) return dlg.close();
      if (e.target.closest(".viewer__bar, video")) return;
      if (dlg.classList.contains("is-zoomed")) return measure();
      if (e.target === img && img.naturalWidth) {
        const f = fit(), px = (e.clientX - f.x) / f.w, py = (e.clientY - f.y) / f.h;
        if (px >= 0 && px <= 1 && py >= 0 && py <= 1) {
          if (dlg.classList.contains("can-zoom")) { dlg.classList.add("is-zoomed"); img.style.width = zoomW + "px"; pan(px, py); }
          return;
        }
      }
      dlg.close();
    });
    frame.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !dlg.classList.contains("is-zoomed")) return;
      const r = frame.getBoundingClientRect();
      pan((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    // Phones: swipe sideways to change photo
    frame.addEventListener("touchstart", (e) => {
      swiped = false;
      sx = e.touches.length === 1 && !dlg.classList.contains("is-zoomed") ? e.touches[0].clientX : null;
      sy = e.touches[0].clientY;
    }, { passive: true });
    frame.addEventListener("touchend", (e) => {
      if (sx === null || (window.visualViewport && visualViewport.scale > 1.05)) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; setTimeout(() => { swiped = false; }, 400); show(idx + (dx < 0 ? 1 : -1)); }
    });
    dlg.addEventListener("keydown", (e) => {
      if (e.target === vid) return;
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
    });
    $(".viewer__prev").addEventListener("click", () => show(idx - 1));
    $(".viewer__next").addEventListener("click", () => show(idx + 1));
    dlg.addEventListener("close", () => { unzoom(); stopVideo(); });
    addEventListener("resize", () => { if (dlg.open) measure(); });

    sheetMedia.forEach((m, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sheet__open";
      b.setAttribute("aria-label", "Open larger: " + (m.alt || m.getAttribute("aria-label")));
      m.controls = false; // reduced motion adds controls, but here the click opens the viewer
      m.replaceWith(b);
      b.appendChild(m);
      b.addEventListener("click", () => { dlg.showModal(); show(i); });
    });
    if (!reduce) sheetMedia.forEach((m) => { if (m.tagName === "VIDEO") m.play().catch(() => {}); });
  }

  /* ---------- Square cursor (mouse only) ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const sq = document.createElement("div");
    sq.className = "cursor-square";
    sq.setAttribute("aria-hidden", "true");
    document.body.appendChild(sq);
    document.documentElement.classList.add("has-square-cursor");
    let x = 0, y = 0, raf = 0;
    // The square changes ink each time it lands on a link and on every click (13/dec/2026)
    const INKS = ["--ink-pink", "--ink-yellow", "--ink-green", "--ink-cornflower", "--ink-orange", "--ink-mint", "--ink-violet", "--ink-sunflower", "--ink-red"];
    let ink = 0;
    const nextInk = () => { ink = (ink + 1) % INKS.length; sq.style.background = "var(" + INKS[ink] + ")"; };
    const draw = () => { raf = 0; sq.style.transform = "translate(" + x + "px," + y + "px)"; };
    window.addEventListener("mousemove", (e) => {
      x = e.clientX; y = e.clientY;
      sq.classList.add("is-visible");
      const t = e.target.closest && e.target.closest('a, button, [role="button"], label, select, video');
      const wasLink = sq.classList.contains("is-link");
      sq.classList.toggle("is-link", !!t);
      if (t && !wasLink) nextInk();
      if (!raf) raf = requestAnimationFrame(draw);
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => sq.classList.remove("is-visible"));

    // Trail of small ink squares that fade out (13/dec/2026, reference adamho.com).
    // Off with prefers-reduced-motion. A pool of squares is reused, so the page never piles up nodes.
    if (!reduce) {
      const POOL = 60, pool = [];
      for (let i = 0; i < POOL; i++) {
        const d = document.createElement("div");
        d.className = "cursor-trail"; d.setAttribute("aria-hidden", "true");
        document.body.appendChild(d); pool.push(d);
      }
      let next = 0, lx = -99, ly = -99;
      window.addEventListener("mousemove", (e) => {
        const dx = e.clientX - lx, dy = e.clientY - ly;
        if (dx * dx + dy * dy < 36) return; // one square every ~6 px
        lx = e.clientX; ly = e.clientY;
        const d = pool[next]; next = (next + 1) % POOL;
        const size = 3 + Math.random() * 5;
        d.classList.remove("is-on");
        d.style.width = d.style.height = size + "px";
        d.style.background = "var(" + INKS[Math.floor(Math.random() * INKS.length)] + ")";
        d.style.transform = "translate(" + (e.clientX - size / 2) + "px," + (e.clientY - size / 2) + "px)";
        void d.offsetWidth; // restart the fade
        d.classList.add("is-on");
      }, { passive: true });
    }
    window.addEventListener("mousedown", () => { sq.classList.add("is-down"); nextInk(); });
    window.addEventListener("mouseup", () => sq.classList.remove("is-down"));
  }

  // FLUID.ai: the embedded prototype tells the page how tall it is
  const proto = document.querySelector("[data-fluid-proto]");
  if (proto) window.addEventListener("message", (e) => {
    if (e.source === proto.contentWindow && e.data && e.data.fluidHeight > 0) proto.style.height = Math.ceil(e.data.fluidHeight) + "px";
  });
})();
