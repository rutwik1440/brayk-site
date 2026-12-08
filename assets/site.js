/* Brayk website: everything that moves. Plain JavaScript, no libraries. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  // ---------------------------------------------------------------- navigation
  var nav = $("nav"), toggle = $("nav-toggle");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 10); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  function setMenu(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  $("nav-links").addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  // ---------------------------------------------------------------- reveal on scroll
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /** Runs [start] when [el] comes into view and [stop] when it leaves. */
  function whileVisible(el, start, stop) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { (en.isIntersecting ? start : stop)(); });
    }).observe(el);
  }

  // ---------------------------------------------------------------- the ring + robot (as in the app)
  /** The robot's mood for [reels] watched against [target] (app: Mood.forToday). */
  function moodFor(reels, target) {
    if (reels > target) return "sad";
    if (reels === target) return "sleepy";
    if (reels >= target * 0.8) return "worried";
    if (reels >= target * 0.5) return "ok";
    return "happy";
  }

  /** Paints a ring that empties as reels are watched: violet→cyan, yellow→orange near the target, red over it. */
  function setRing(ring, reels, target, animate) {
    var left = clamp((target - reels) / target, 0, 1);
    var colors = reels > target ? ["#F97316", "#EF4444"] : reels >= target * 0.8 ? ["#FACC15", "#F97316"] : ["#8B5CF6", "#22D3EE"];
    var mood = moodFor(reels, target);
    ring.style.setProperty("--c1", colors[0]);
    ring.style.setProperty("--c2", colors[1]);
    ring.style.setProperty("--track", reels > target ? "rgba(239,68,68,.45)" : "#241f33");
    ring.style.setProperty("--light", window.BraykRobot.light(mood));
    moveRing(ring, left, animate);
    var robot = ring.querySelector(".ring-robot");
    if (robot.getAttribute("data-mood") !== mood) {
      robot.setAttribute("data-robot", mood);
      window.BraykRobot.paint(robot);
    }
  }

  /** Moves the ring to [to] (0 to 1), sliding there with a little ease when [animate]. */
  function moveRing(ring, to, animate) {
    function apply(v) {
      ring._left = v;
      ring.style.setProperty("--left", v.toFixed(4));
      ring.classList.toggle("empty", v <= 0.001);
    }
    cancelAnimationFrame(ring._raf);
    var from = ring._left;
    if (!animate || reduceMotion || from == null) { apply(to); return; }
    var t0 = performance.now();
    (function step(now) {
      var p = clamp((now - t0) / 550, 0, 1), e = 1 - Math.pow(1 - p, 3);
      apply(from + (to - from) * e);
      if (p < 1) ring._raf = requestAnimationFrame(step);
    })(t0);
  }

  /** The big "reels left today" number, or "That's your target", or "N over target". */
  function setLeft(numEl, labelEl, reels, target) {
    var left = target - reels;
    var box = numEl.parentNode;
    box.classList.toggle("over", left < 0);
    if (left > 0) {
      numEl.textContent = left;
      numEl.classList.remove("word");
      labelEl.textContent = left === 1 ? "reel left today" : "reels left today";
      labelEl.hidden = false;
    } else {
      numEl.textContent = left === 0 ? "That's your target" : -left + " over target";
      numEl.classList.add("word");
      labelEl.hidden = true;
    }
  }

  // ---------------------------------------------------------------- hero: a day's reels counting up
  var TARGET = 80;
  var heroRing = $("hero-ring");
  (function hero() {
    var END = 46, note = $("hero-note"), noteShown = false;
    function show(reels) {
      setRing(heroRing, reels, TARGET);
      setLeft($("hero-left"), $("hero-left-label"), reels, TARGET);
      var ig = Math.round(reels * 28 / 46);
      $("hero-ig").textContent = ig;
      $("hero-yt").textContent = reels - ig;
      if (reels >= 40 && !noteShown) { noteShown = true; note.classList.add("show"); }
    }
    if (reduceMotion) { show(END); return; }
    show(0);
    var t0 = null, DUR = 4200, DELAY = 700;
    function frame(t) {
      if (t0 === null) t0 = t;
      var p = clamp((t - t0 - DELAY) / DUR, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      show(Math.round(eased * END));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  // ---------------------------------------------------------------- range sliders fill up to the thumb
  function fill(range) {
    var p = (range.value - range.min) / (range.max - range.min) * 100;
    range.style.setProperty("--p", p + "%");
  }

  // ---------------------------------------------------------------- your day: the slider
  (function day() {
    var slider = $("day-slider"), ring = $("day-ring"), action = $("day-action"), text = $("day-action-text");
    function update() {
      var r = +slider.value;
      fill(slider);
      $("day-count").textContent = r;
      setRing(ring, r, TARGET, true);
      setLeft($("day-left"), $("day-left-label"), r, TARGET);
      var line, act, cls = "";
      if (r < TARGET) line = "Stay at or under 80 to make it 12 days.";
      else if (r === TARGET) line = "Stop here and your streak grows to 12 days.";
      else line = "Over your target of 80, but a freeze keeps your 11-day streak going.";

      if (r === 0) act = "Nothing to count yet. The ring is full: your whole day's allowance.";
      else if (r < 40) act = "Counts each reel quietly, for Instagram and YouTube separately.";
      else if (r < 64) act = "Showed a note inside the app: “Halfway: 40 of 80 reels today.”";
      else if (r < TARGET) { act = "Showed a note: “64 of 80 reels. 16 left today.”"; cls = "warn"; }
      else if (r === TARGET) { act = "“That's 80 of 80: your last reel for today.” The next reel is closed before it counts, and reels stay closed until midnight."; cls = "stop"; }
      else { act = "Only possible with extra time from a puzzle. Those reels still count, so a streak freeze steps in."; cls = "stop"; }

      $("day-line").textContent = line;
      text.textContent = act;
      action.className = "day-action" + (cls ? " " + cls : "");
    }
    slider.addEventListener("input", update);
    update();
  })();

  // ---------------------------------------------------------------- mindful pause: breathing + countdown
  (function pause() {
    var word = $("breath-word"), btn = $("watch-anyway"), circle = document.querySelector(".breath i");
    var timer = null, n = 5;
    if (circle && !reduceMotion) {
      circle.addEventListener("animationiteration", function () {
        word.textContent = "Breathe in…";
        setTimeout(function () { word.textContent = "Breathe out…"; }, 2500);
      });
      setTimeout(function () { word.textContent = "Breathe out…"; }, 2500);
    }
    function tick() {
      if (n > 0) { btn.textContent = "Watch anyway (" + n + ")"; btn.classList.remove("ready"); }
      else { btn.textContent = "Watch anyway"; btn.classList.add("ready"); }
      n = n <= -3 ? 5 : n - 1;
    }
    whileVisible(btn, function () { if (!timer) { tick(); timer = setInterval(tick, 1000); } },
      function () { clearInterval(timer); timer = null; n = 5; });
  })();

  // ---------------------------------------------------------------- the 30-day chart
  (function chart() {
    var el = $("chart");
    var days = [52, 57, 62, 67, 50, 49, 55, 61, 66, 70, 84, 90, 98, 56, 61, 65, 70, 87, 53, 52, 57, 62, 66, 50, 47, 53, 58, 63, 67, 46];
    var kind = { 10: "freeze", 11: "freeze", 12: "over", 17: "over", 29: "today" };
    var MAX = 110;
    var bars = days.map(function (v, i) {
      var b = document.createElement("i");
      if (kind[i]) b.className = kind[i];
      b.dataset.h = (v / MAX * 100).toFixed(1) + "%";
      if (reduceMotion) b.style.height = b.dataset.h;
      else b.style.transitionDelay = (i * 18) + "ms";
      el.appendChild(b);
      return b;
    });
    var tgt = document.createElement("span"); tgt.className = "tgt"; tgt.style.bottom = (80 / MAX * 100) + "%";
    var avg = document.createElement("span"); avg.className = "avg"; avg.style.bottom = (63 / MAX * 100) + "%";
    el.appendChild(tgt); el.appendChild(avg);
    var grown = false;
    whileVisible(el, function () {
      if (grown) return; grown = true;
      bars.forEach(function (b) { b.style.height = b.dataset.h; });
    }, function () {});
  })();

  // ---------------------------------------------------------------- confetti
  var confetti = (function () {
    var canvas = $("confetti"), ctx = canvas.getContext("2d"), parts = [], running = false;
    var COLORS = ["#2DD4BF", "#FDE047", "#F472B6", "#8B5CF6", "#F97316", "#7DD3FC"];
    function size() {
      var dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function loop() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter(function (p) { return p.y < innerHeight + 20 && p.life > 0; });
      parts.forEach(function (p) {
        p.vy += 0.22; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (parts.length) requestAnimationFrame(loop);
      else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    return function burst(x, y) {
      if (reduceMotion) return;
      size();
      for (var i = 0; i < 140; i++) {
        var a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
        parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
          w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 120 + Math.random() * 60 });
      }
      if (!running) { running = true; requestAnimationFrame(loop); }
    };
  })();

  // ---------------------------------------------------------------- playable puzzles
  var game = $("game"), win = $("game-win");
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function status(el, msg, cls) { el.textContent = msg; el.className = "game-status" + (cls ? " " + cls : ""); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  var PRAISE = {
    memory: ["Sharp memory!", "Total recall!", "Nothing gets past you!"],
    flash: ["Lightning maths!", "Quick thinking!", "Sharp adding!"]
  };

  function showWin(kind) {
    $("win-praise").textContent = pick(PRAISE[kind]);
    win.hidden = false;
    var r = game.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height * 0.35);
    var n = 0, out = $("win-min");
    out.textContent = reduceMotion ? 10 : 0;
    if (!reduceMotion) (function up() { out.textContent = ++n; if (n < 10) later(up, 70); })();
    $("win-again").focus({ preventScroll: true });
  }

  // Memory Grid: 4×4, 5 tiles light up for a moment, 2 rounds.
  var memory = (function () {
    var grid = $("mg-grid"), st = $("mg-status"), startBtn = $("mg-start"), roundEl = $("mg-round");
    var SIZE = 16, COUNT = 5, ROUNDS = 2;
    var cells = [], targets = [], found = 0, round = 1, phase = "idle";
    for (var i = 0; i < SIZE; i++) {
      var b = document.createElement("button");
      b.type = "button"; b.disabled = true;
      b.setAttribute("aria-label", "Tile " + (i + 1));
      b.addEventListener("click", tap.bind(null, i));
      grid.appendChild(b); cells.push(b);
    }
    function clean() { cells.forEach(function (c) { c.className = ""; c.disabled = true; }); }
    function show() {
      clean();
      phase = "showing";
      startBtn.disabled = true;
      roundEl.textContent = "Round " + round + " of " + ROUNDS;
      targets = [];
      while (targets.length < COUNT) { var k = Math.floor(Math.random() * SIZE); if (targets.indexOf(k) < 0) targets.push(k); }
      found = 0;
      status(st, "Remember these 5…");
      targets.forEach(function (k) { cells[k].classList.add("lit"); });
      later(function () {
        targets.forEach(function (k) { cells[k].classList.remove("lit"); });
        cells.forEach(function (c) { c.disabled = false; });
        phase = "input";
        status(st, "Tap the 5 tiles that lit up.");
      }, 1600);
    }
    function tap(i) {
      if (phase !== "input" || cells[i].classList.contains("hit")) return;
      if (targets.indexOf(i) >= 0) {
        cells[i].classList.add("hit");
        found++;
        if (found < COUNT) { status(st, (COUNT - found) + " to go."); return; }
        phase = "done";
        cells.forEach(function (c) { c.disabled = true; });
        if (round < ROUNDS) {
          status(st, "Round " + round + " done!", "good");
          round++;
          later(show, 1000);
        } else {
          status(st, "All found!", "good");
          later(function () { showWin("memory"); }, 500);
        }
      } else {
        cells[i].classList.add("miss");
        targets.forEach(function (k) { if (!cells[k].classList.contains("hit")) cells[k].classList.add("missed"); });
        cells.forEach(function (c) { c.disabled = true; });
        phase = "failed";
        status(st, "Not quite. You'll get new tiles for this round.", "bad");
        startBtn.textContent = "Try new tiles";
        startBtn.disabled = false;
      }
    }
    function reset() {
      clean(); round = 1; phase = "idle";
      roundEl.textContent = "Round 1 of " + ROUNDS;
      startBtn.textContent = "Show me"; startBtn.disabled = false;
      status(st, "5 tiles will light up. Remember them.");
    }
    startBtn.addEventListener("click", show);
    return { reset: reset };
  })();

  // Flash Sums: 3 rounds of 5 numbers (1–15), one a second; type the total.
  var flash = (function () {
    var st = $("fs-status"), num = $("fs-num"), dots = $("fs-dots"), input = $("fs-input"), check = $("fs-check"),
      startBtn = $("fs-start"), roundEl = $("fs-round"), form = $("fs-form");
    var COUNT = 5, ROUNDS = 3, round = 1, total = 0;
    dots.innerHTML = new Array(COUNT + 1).join("<i></i>");
    function setInput(on) { input.disabled = !on; check.disabled = !on; }
    function run() {
      startBtn.disabled = true; setInput(false); input.value = "";
      roundEl.textContent = "Round " + round + " of " + ROUNDS;
      status(st, "Add them up…");
      var nums = [];
      for (var i = 0; i < COUNT; i++) nums.push(1 + Math.floor(Math.random() * 15));
      total = nums.reduce(function (a, b) { return a + b; }, 0);
      var ds = dots.children;
      for (var d = 0; d < ds.length; d++) ds[d].className = "";
      nums.forEach(function (n, i) {
        later(function () {
          num.textContent = n;
          num.classList.remove("pop"); void num.offsetWidth; num.classList.add("pop");
          ds[i].className = "on";
        }, i * 1000);
      });
      later(function () {
        num.classList.remove("pop");
        num.textContent = "?";
        setInput(true);
        input.focus({ preventScroll: true });
        status(st, "What's the total?");
      }, COUNT * 1000);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (input.disabled || input.value.trim() === "") return;
      var answer = parseInt(input.value, 10);
      setInput(false);
      if (answer === total) {
        num.textContent = total;
        if (round < ROUNDS) {
          status(st, "Right! Round " + round + " done.", "good");
          round++;
          startBtn.textContent = "Next round"; startBtn.disabled = false;
        } else {
          status(st, "Right, all three!", "good");
          later(function () { showWin("flash"); }, 500);
        }
      } else {
        num.textContent = total;
        status(st, "Not quite: it was " + total + ". New numbers this time.", "bad");
        startBtn.textContent = "Try again"; startBtn.disabled = false;
      }
    });
    function reset() {
      round = 1; total = 0; setInput(false); input.value = "";
      num.classList.remove("pop"); num.textContent = "?";
      for (var d = 0; d < dots.children.length; d++) dots.children[d].className = "";
      roundEl.textContent = "Round 1 of " + ROUNDS;
      startBtn.textContent = "I'm ready"; startBtn.disabled = false;
      status(st, "5 numbers will flash, one a second. Add them up.");
    }
    startBtn.addEventListener("click", run);
    return { reset: reset };
  })();

  // Tabs between the two puzzles.
  var tabs = [$("tab-memory"), $("tab-flash")], panels = [$("g-memory"), $("g-flash")], current = 0;
  function select(i, focus) {
    clearTimers();
    win.hidden = true;
    memory.reset(); flash.reset();
    current = i;
    tabs.forEach(function (t, k) {
      t.setAttribute("aria-selected", String(k === i));
      t.tabIndex = k === i ? 0 : -1;
      panels[k].hidden = k !== i;
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); select(1 - i, true); }
    });
  });
  $("win-again").addEventListener("click", function () { select(current); });

  // ---------------------------------------------------------------- what reels cost
  (function cost() {
    var slider = $("cost-slider");
    function hm(min) {
      var h = Math.floor(min / 60), m = Math.round(min % 60);
      if (h === 0) return m + " min";
      return m === 0 ? h + " h" : h + " h " + m + " min";
    }
    function hours(min) { var h = min / 60; return h >= 10 ? Math.round(h) + " h" : hm(Math.round(min)); }
    function update() {
      var m = +slider.value;
      fill(slider);
      $("cost-min").textContent = hm(m);
      var days = m * 365 / 1440;
      $("cost-days").textContent = days >= 10 ? Math.round(days) : days.toFixed(1).replace(/\.0$/, "");
      $("cost-week").textContent = hours(m * 7);
      $("cost-month").textContent = hours(m * 30);
      $("cost-movies").textContent = Math.max(1, Math.round(m * 30 / 120));
    }
    slider.addEventListener("input", update);
    update();
  })();
})();
