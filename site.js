/* Yadone's site: its one script. It adds motion and the picture viewer, nothing else: every page reads and works
   without it. It loads nothing, talks to no other site and stores nothing. The rules: docs/release/site/README.md.
   People who have asked for less motion get none of the moving parts (prefers-reduced-motion). */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var still = w.matchMedia("(prefers-reduced-motion: reduce)");
  var moving = !still.matches;
  var IO = "IntersectionObserver" in w;
  var raf = w.requestAnimationFrame.bind(w);
  root.classList.add("js");

  /* 1. Sections and cards rise or unfold into place as they come into view, a few at a time. Only what starts below
     the fold is hidden first, so nothing on screen blinks; afterwards the marks come off again. */
  var REVEAL = ".section-head, .patch, .frame, .player, .mosaic-3 > a, .gallery > li, .stats > li, .files > li, .faq > details, " +
    ".steps > li, .art-pair > figure, .channels > li, .cta > .wrap > *, .split > div, .xlist > li, .facts, .longform > *, .paths > *";
  if (moving && IO) {
    var io = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, n = Math.min(k++, 6);
        io.unobserve(el);
        el.style.setProperty("--i", n);
        el.classList.add("in");
        setTimeout(function () { el.classList.remove("reveal", "unfold", "in"); el.style.removeProperty("--i"); }, 1800 + n * 90);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    [].forEach.call(d.querySelectorAll(REVEAL), function (el) {
      var up = el.parentElement;
      if (up.closest(REVEAL) || el.getBoundingClientRect().top < w.innerHeight * 0.92) return;
      if (up.scrollWidth > up.clientWidth + 1) return;            // a row you swipe: its pictures are never held back
      el.classList.add("reveal");
      if (el.matches(".patch, .frame, .faq > details, .channels > li, .files > li")) el.classList.add("unfold");
      io.observe(el);
    });
  }

  /* 2. The numbers on the felt band count up once, when they are first seen. Screen readers read the words beside them. */
  if (moving && IO) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e, i) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var n = e.target, to = +n.closest("[data-count]").getAttribute("data-count"), dur = 1100 + Math.min(to, 200) * 3, t0 = 0;
        setTimeout(function () {
          raf(function step(t) {
            t0 = t0 || t;
            var p = Math.min(1, (t - t0) / dur);
            n.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
            if (p < 1) raf(step);
          });
        }, i * 140);
      });
    }, { threshold: 0.6 });
    [].forEach.call(d.querySelectorAll("[data-count] .n"), function (n) {
      if (n.getBoundingClientRect().top < w.innerHeight) return;    // already in sight: leave it be
      n.textContent = "0";
      cio.observe(n);
    });
  }

  /* 3. The thread down the page. Browsers with scroll-driven animations draw it in CSS; this is for the others. */
  var thread = d.querySelector(".thread");
  if (thread && moving && !(w.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"))) {
    root.classList.add("thread-js");
    var queued = false;
    var sew = function () {
      queued = false;
      var max = root.scrollHeight - w.innerHeight;
      thread.style.setProperty("--p", max > 0 ? Math.min(1, Math.max(0, w.scrollY / max)).toFixed(4) : "0");
    };
    w.addEventListener("scroll", function () { if (!queued) { queued = true; raf(sew); } }, { passive: true });
    w.addEventListener("resize", sew);
    sew();
  }

  /* 4. The home hero: its layers shift a little with the pointer and the scroll, so the table sits behind the two.
     Only while the hero is on screen. */
  var art = d.querySelector("[data-parallax]");
  if (art && moving) {
    var hero = art.parentNode, fine = w.matchMedia("(min-width: 48rem) and (hover: hover) and (pointer: fine)");
    var mx = 0, my = 0, tx = 0, ty = 0, on = true, busy = 0;
    var frame = function () {
      busy = 0;
      var h = hero.offsetHeight, sy = Math.min(w.scrollY, h);
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      art.style.setProperty("--mx", mx.toFixed(3));
      art.style.setProperty("--my", my.toFixed(3));
      art.style.setProperty("--sy", sy.toFixed(1));
      if (on && (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002)) busy = raf(frame);
    };
    var kick = function () { if (!busy && on) busy = raf(frame); };
    hero.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      kick();
    });
    hero.addEventListener("pointerleave", function () { tx = ty = 0; kick(); });
    w.addEventListener("scroll", kick, { passive: true });
    if (IO) new IntersectionObserver(function (es) { on = es[0].isIntersecting; kick(); }).observe(hero);
    kick();
  }

  /* 5. The game page's loop: it plays, silent, only for people who have not asked for less motion, only while it is
     on screen, and not on a connection set to save data. The button stops and starts it. */
  [].forEach.call(d.querySelectorAll("video[data-loop]"), function (v) {
    var btn = v.parentNode.querySelector(".loop-toggle"), held = false;
    var word = btn && btn.querySelector(".visually-hidden");
    var show = function (playing) {
      if (!btn) return;
      btn.classList.toggle("is-paused", !playing);
      word.textContent = playing ? "Pause the moving pictures" : "Play the moving pictures";
    };
    var play = function () { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () { show(false); }); };
    v.addEventListener("play", function () { show(true); });
    v.addEventListener("pause", function () { show(false); });
    if (btn) {
      btn.hidden = false;
      btn.addEventListener("click", function () { if (v.paused) { held = false; v.preload = "auto"; play(); } else { held = true; v.pause(); } });
    }
    var saving = navigator.connection && navigator.connection.saveData;
    if (!moving || saving) { show(false); return; }
    v.preload = "auto";
    if (IO) new IntersectionObserver(function (es) { if (es[0].isIntersecting) { if (!held) play(); } else v.pause(); }, { threshold: 0.25 }).observe(v);
    else play();
    if (still.addEventListener) still.addEventListener("change", function () { if (still.matches) { held = true; v.pause(); } });
  });

  /* 6. The picture viewer: a picture link opens the picture large over the page, with the ones beside it a step
     away (buttons, arrow keys or a swipe). Without this script the same links open the picture itself. */
  var shots = [].slice.call(d.querySelectorAll("a.shot"));
  if (!shots.length || !w.HTMLDialogElement) return;
  var dlg, img, cap, count, full, list = [], at = 0, opener = null;
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M';
  var build = function () {
    dlg = d.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Pictures from the game");
    dlg.innerHTML =
      '<button class="lb-btn lb-close" type="button" aria-label="Close">' + ARROW + '6 6l12 12M18 6L6 18"/></svg></button>' +
      '<button class="lb-btn lb-prev" type="button" aria-label="Previous picture">' + ARROW + '15 5l-7 7 7 7"/></svg></button>' +
      '<button class="lb-btn lb-next" type="button" aria-label="Next picture">' + ARROW + '9 5l7 7-7 7"/></svg></button>' +
      '<p class="lb-count" aria-live="polite"></p>' +
      '<figure class="lb-fig"><img class="lb-img" alt=""></figure>' +
      '<div class="lb-foot"><p class="lb-cap"></p><a class="lb-full" href="">Full size</a></div>';
    d.body.appendChild(dlg);
    img = dlg.querySelector(".lb-img");
    cap = dlg.querySelector(".lb-cap");
    count = dlg.querySelector(".lb-count");
    full = dlg.querySelector(".lb-full");
    dlg.querySelector(".lb-prev").addEventListener("click", function () { show(at - 1, -1); });
    dlg.querySelector(".lb-next").addEventListener("click", function () { show(at + 1, 1); });
    dlg.querySelector(".lb-close").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.classList.contains("lb-fig")) dlg.close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1, -1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1, 1); }
    });
    var x0 = null;
    img.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    img.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    dlg.addEventListener("close", function () { root.classList.remove("lb-open"); if (opener) opener.focus(); });
  };
  var words = function (a) {
    var fig = a.closest("figure"), c = fig && fig.querySelector("figcaption");
    if (!c) return "";
    c = c.cloneNode(true);
    [].forEach.call(c.querySelectorAll("a"), function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, " ").trim();
  };
  var show = function (i, dir) {
    at = (i + list.length) % list.length;
    var a = list[at], thumb = a.querySelector("img");
    img.src = thumb.currentSrc || thumb.src;          // the small copy at once, then the full picture when it is in
    img.alt = thumb.alt;
    var big = new Image(), want = a.href;
    big.onload = function () { if (list[at] === a) img.src = want; };
    big.src = want;
    cap.textContent = words(a);
    cap.hidden = !cap.textContent;
    count.textContent = (at + 1) + " of " + list.length;
    full.href = want;
    img.style.setProperty("--dir", dir || 0);
    img.classList.remove("lb-in");
    void img.offsetWidth;
    img.classList.add("lb-in");
  };
  shots.forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (!dlg) build();
      var group = a.closest("ul, .mosaic-3");
      list = shots.filter(function (s) { return group && group.contains(s); });
      opener = a;
      show(list.indexOf(a), 0);
      root.classList.add("lb-open");
      dlg.showModal();
    });
  });
})();
