/* Tommy Sugiarto — scroll interactions. Vanilla JS, no dependencies. */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.remove("no-js");
  doc.classList.add("js");

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) doc.classList.add("reduced");

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- Year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Split statement into words (scroll-scrubbed highlight) ---------- */
  var statement = $(".statement");
  var words = [];
  if (statement) {
    var text = statement.textContent.trim().replace(/\s+/g, " ");
    statement.setAttribute("aria-label", text);
    statement.innerHTML = text.split(" ").map(function (w) {
      return '<span class="w" aria-hidden="true">' + w + "</span>";
    }).join(" ");
    words = $$(".w", statement);
  }

  /* ---------- Reveal on enter ---------- */
  var revealTargets = $$("[data-reveal], .line, [data-reveal-group]");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("in"); });
  }

  /* Hero photo reveals right away */
  var heroPhoto = $(".hero-photo");
  if (heroPhoto) requestAnimationFrame(function () { heroPhoto.classList.add("in"); });

  /* ---------- Nav: active section + hide on scroll down ---------- */
  var nav = $(".nav");
  var navLinks = $$('.nav a[href^="#"]');
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);

  /* ---------- Elements driven by scroll position ---------- */
  var progress = $(".progress");
  var heroImg = $(".hero-photo img");
  var marquees = $$(".marquee-row");
  var stackCards = $$(".stack-card");
  var timeline = $(".timeline");
  var timelineFill = $(".timeline-fill");
  var darkSections = $$(".is-dark");
  var awardsPin = $(".awards-pin");
  var awardsTrack = $(".awards-track");

  function setupAwards() {
    if (!awardsPin || !awardsTrack) return;
    var narrow = window.innerWidth < 760;
    if (reduced || narrow) {
      awardsPin.classList.add("is-static");
      awardsPin.style.removeProperty("--pin-h");
      awardsTrack.style.setProperty("--ax", "0px");
      return;
    }
    awardsPin.classList.remove("is-static");
    var distance = Math.max(0, awardsTrack.scrollWidth - window.innerWidth);
    awardsPin.dataset.distance = distance;
    awardsPin.style.setProperty("--pin-h", (window.innerHeight + distance) + "px");
  }

  var lastY = window.scrollY;
  var ticking = false;

  function update() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;
    var max = doc.scrollHeight - vh;

    if (progress) progress.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);

    if (nav) {
      if (y > lastY + 4 && y > 240) nav.classList.add("is-hidden");
      else if (y < lastY - 4 || y < 240) nav.classList.remove("is-hidden");
    }
    lastY = y;

    // Active nav link
    var current = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top < vh * 0.4) current = s;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle("is-active", !!current && a.getAttribute("href") === "#" + current.id);
    });

    // Dark theme while a dark section covers the middle of the screen
    var night = darkSections.some(function (s) {
      var r = s.getBoundingClientRect();
      return r.top < vh * 0.5 && r.bottom > vh * 0.5;
    });
    document.body.classList.toggle("theme-night", night);

    if (reduced) return;

    // Hero parallax
    if (heroImg && y < vh * 1.5) heroImg.style.setProperty("--py", Math.min(y * 0.06, 28).toFixed(1) + "px");

    // Marquee drifts with scroll, rows in opposite directions
    marquees.forEach(function (row, i) {
      var r = row.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var shift = (vh - r.top) * 0.35;
      row.style.setProperty("--mx", (i % 2 ? shift - row.scrollWidth / 3 : -shift) + "px");
    });

    // Statement words light up as you read
    if (words.length) {
      var sr = statement.getBoundingClientRect();
      var p = clamp((vh * 0.85 - sr.top) / (sr.height + vh * 0.35), 0, 1);
      var lit = Math.round(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < lit);
    }

    // Stacked project cards shrink as the next card slides over them
    stackCards.forEach(function (card, i) {
      var next = stackCards[i + 1];
      if (!next) return;
      var nr = next.getBoundingClientRect();
      var cr = card.getBoundingClientRect();
      var t = clamp(1 - (nr.top - cr.top) / (cr.height || 1), 0, 1);
      card.style.setProperty("--s", (1 - t * 0.06).toFixed(4));
      card.style.setProperty("--b", (1 - t * 0.45).toFixed(3));
    });

    // Timeline fill
    if (timeline && timelineFill) {
      var tr = timeline.getBoundingClientRect();
      var tp = clamp((vh * 0.6 - tr.top) / tr.height, 0, 1);
      timelineFill.style.setProperty("--t", tp.toFixed(4));
    }

    // Awards horizontal ride
    if (awardsPin && !awardsPin.classList.contains("is-static")) {
      var ar = awardsPin.getBoundingClientRect();
      var dist = +awardsPin.dataset.distance || 0;
      var ap = clamp(-ar.top / (ar.height - vh || 1), 0, 1);
      awardsTrack.style.setProperty("--ax", (-ap * dist).toFixed(1) + "px");
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { setupAwards(); onScroll(); });
  window.addEventListener("load", function () { setupAwards(); onScroll(); });
  setupAwards();
  update();

  /* ---------- Hero "event camera" canvas ----------
     A nod to Dynamic Vision Sensors: pixels only fire when something changes.
     Moving the pointer leaves a trail of ON/OFF events that fade out. */
  var canvas = $("#events");
  if (canvas && !reduced && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var CELL = 14;
    var cols = 0, rows = 0, dpr = 1;
    var cells = null; // Float32Array of signed intensity (+ on, - off)
    var visible = true;
    var px = -1, py = -1;

    var size = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = canvas.getBoundingClientRect();
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      cols = Math.ceil(r.width / CELL);
      rows = Math.ceil(r.height / CELL);
      cells = new Float32Array(cols * rows);
    };

    var fire = function (cx, cy, polarity, strength) {
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return;
      var k = cy * cols + cx;
      cells[k] = polarity * Math.min(1, Math.abs(cells[k]) + strength);
    };

    var host = canvas.parentElement;
    host.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      var x = (e.clientX - r.left) / CELL, y = (e.clientY - r.top) / CELL;
      if (px >= 0) {
        var dx = x - px, dy = y - py;
        var steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
        for (var s = 0; s <= steps; s++) {
          var ix = px + (dx * s) / steps, iy = py + (dy * s) / steps;
          for (var n = 0; n < 3; n++) {
            var ox = Math.round(ix + (Math.random() - 0.5) * 5);
            var oy = Math.round(iy + (Math.random() - 0.5) * 5);
            // Leading edge = ON (blue), trailing edge = OFF (grey)
            fire(ox, oy, Math.random() < 0.6 ? 1 : -1, 0.7);
          }
        }
      }
      px = x; py = y;
    }, { passive: true });
    host.addEventListener("pointerleave", function () { px = py = -1; });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
    }

    var t0 = 0;
    var draw = function (t) {
      requestAnimationFrame(draw);
      if (!visible || !cells) return;
      if (t - t0 < 33) return; // ~30fps is plenty
      t0 = t;

      // sparse background noise, like sensor shot noise
      for (var n = 0; n < 6; n++) {
        fire((Math.random() * cols) | 0, (Math.random() * rows) | 0, Math.random() < 0.5 ? 1 : -1, 0.35);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var sz = CELL - 6;
      for (var i = 0; i < cells.length; i++) {
        var v = cells[i];
        if (v === 0) continue;
        var a = Math.abs(v);
        ctx.fillStyle = v > 0 ? "rgba(47,91,255," + a + ")" : "rgba(17,17,19," + a * 0.35 + ")";
        ctx.fillRect((i % cols) * CELL + 3, ((i / cols) | 0) * CELL + 3, sz, sz);
        a *= 0.9;
        cells[i] = a < 0.03 ? 0 : (v > 0 ? a : -a);
      }
    };
    size();
    window.addEventListener("resize", size);
    requestAnimationFrame(draw);
  }

  /* ---------- Project card illustrations (animated canvases) ---------- */
  var V = {
    blue: "#8ea6ff", blueA: function (a) { return "rgba(142,166,255," + a + ")"; },
    white: function (a) { return "rgba(255,255,255," + a + ")"; },
    pink: function (a) { return "rgba(255,122,138," + a + ")"; },
    green: "#5fe3a1"
  };

  function seg(g, a, b) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  function dot(g, p, r) { g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill(); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function polar(o, len, ang) { return [o[0] + Math.sin(ang) * len, o[1] - Math.cos(ang) * len]; }
  function label(g, text, x, y, color, align) {
    g.font = "600 11px Inter, system-ui, sans-serif";
    g.textAlign = align || "left";
    g.fillStyle = color || V.white(0.7);
    g.fillText(text, x, y);
  }
  function chip(g, text, x, y) {
    g.font = "600 11px Inter, system-ui, sans-serif";
    var w = g.measureText(text).width + 16;
    g.fillStyle = V.white(0.1);
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, 22, 11); else g.rect(x, y, w, 22);
    g.fill();
    g.fillStyle = V.white(0.85); g.textAlign = "left";
    g.fillText(text, x + 8, y + 15);
  }
  // Two-link inverse kinematics: returns the middle joint, bending toward `side` (+1 / -1)
  function ik(a, c, l1, l2, side) {
    var dx = c[0] - a[0], dy = c[1] - a[1];
    var d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
    var base = Math.atan2(dy, dx);
    var cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    var ang = base + side * Math.acos(clamp(cosA, -1, 1));
    return [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1];
  }

  /* 01 Biomechanics lab: drop landing on a force plate, mocap markers, GRF vector, knee moment, live curves */
  function drawBiomech(g, w, h, t, st) {
    var s = Math.min(w / 360, h / 340);
    var gy = h * 0.8;                    // floor line
    var cx = w * 0.3;
    // lab floor + force plate
    g.strokeStyle = V.white(0.08); g.lineWidth = 1;
    for (var i = -6; i <= 14; i++) seg(g, [cx + i * 40 * s, gy], [cx + i * 40 * s - 60 * s, h]);
    seg(g, [0, gy], [w, gy]);
    var pw = 120 * s, ph = 14 * s;
    g.fillStyle = "rgba(142,166,255,0.16)";
    g.beginPath(); g.moveTo(cx - pw / 2, gy); g.lineTo(cx + pw / 2, gy); g.lineTo(cx + pw / 2 - 16 * s, gy + ph); g.lineTo(cx - pw / 2 - 16 * s, gy + ph); g.closePath(); g.fill();
    g.strokeStyle = V.blueA(0.6); g.stroke();
    label(g, "Force plate", cx - pw / 2 - 16 * s, gy + ph + 16, V.white(0.45));

    // motion: flight (0–0.38) then contact / absorb / rise
    var T = 2.6, p = (t % T) / T;
    var air = 0, f, q = -1;
    if (p < 0.38) { var u = p / 0.38; air = 4 * u * (1 - u) * 46 * s; f = 0.12; }
    else { q = (p - 0.38) / 0.62; f = 0.12 + 0.88 * Math.pow(Math.sin(Math.PI * q), 0.9); }
    var L1 = 62 * s, L2 = 64 * s, L3 = 74 * s;
    var ankle = [cx + 10 * s, gy - 8 * s - air];
    var knee = polar(ankle, L1, f * 0.62);
    var hip = polar(knee, L2, -f * 1.05);
    var sh = polar(hip, L3, f * 0.55);
    var head = polar(sh, 20 * s, f * 0.45);
    var elbow = polar(sh, 38 * s, 2.7 - f * 0.9);
    var wrist = polar(elbow, 34 * s, 2.3 - f * 1.0);
    var toe = [ankle[0] + 26 * s, ankle[1] + 6 * s], heel = [ankle[0] - 8 * s, ankle[1] + 6 * s];

    // body
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = V.white(0.85); g.lineWidth = 4 * s;
    [[ankle, knee], [knee, hip], [hip, sh], [sh, elbow], [elbow, wrist], [heel, toe], [heel, ankle]].forEach(function (k) { seg(g, k[0], k[1]); });
    g.fillStyle = V.white(0.9); dot(g, head, 12 * s);
    // mocap markers
    [ankle, knee, hip, sh, elbow, wrist, toe, heel].forEach(function (m) {
      g.fillStyle = V.blueA(0.25); dot(g, m, 7 * s);
      g.fillStyle = "#fff"; dot(g, m, 3 * s);
    });

    // ground reaction force
    var F = 0;
    if (q >= 0) F = 2.4 * Math.exp(-Math.pow((q - 0.1) / 0.05, 2)) + 1.15 * Math.sin(Math.PI * q);
    if (F > 0.05) {
      var base = [ankle[0] + 6 * s, gy];
      var len = F * 52 * s;
      var tip = [base[0] - F * 6 * s, base[1] - len];
      g.strokeStyle = V.green; g.fillStyle = V.green; g.lineWidth = 3 * s;
      seg(g, base, tip);
      var ang = Math.atan2(tip[1] - base[1], tip[0] - base[0]);
      g.beginPath(); g.moveTo(tip[0], tip[1]);
      g.lineTo(tip[0] - Math.cos(ang - 0.4) * 10 * s, tip[1] - Math.sin(ang - 0.4) * 10 * s);
      g.lineTo(tip[0] - Math.cos(ang + 0.4) * 10 * s, tip[1] - Math.sin(ang + 0.4) * 10 * s);
      g.closePath(); g.fill();
      label(g, "GRF", tip[0] - 8, tip[1] - 6, V.green, "right");
      // knee joint moment arc
      g.strokeStyle = V.pink(0.9); g.lineWidth = 2.5 * s;
      g.beginPath(); g.arc(knee[0], knee[1], 18 * s, -0.4, -0.4 + Math.min(F, 2.4) * 1.5); g.stroke();
      label(g, "Knee moment", knee[0] + 26 * s, knee[1] + 4, V.pink(0.9));
    }

    // live plot (right side)
    st.hist = st.hist || [];
    st.hist.push([F, f]);
    if (st.hist.length > 160) st.hist.shift();
    var px = w * 0.6, pw2 = w * 0.36, py = h * 0.08, ph2 = h * 0.34;
    g.strokeStyle = V.white(0.1); g.lineWidth = 1;
    g.strokeRect(px, py, pw2, ph2);
    label(g, "Vertical GRF (×BW)", px + 8, py + 16, V.green);
    label(g, "Knee flexion", px + 8, py + 31, V.blue);
    var drawLine = function (idx, color, scale) {
      g.beginPath(); g.strokeStyle = color; g.lineWidth = 1.8;
      st.hist.forEach(function (v, k) {
        var x = px + (k / 159) * pw2, y = py + ph2 - 8 - v[idx] * scale;
        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
      });
      g.stroke();
    };
    drawLine(0, V.green, (ph2 - 50) / 3.2);
    drawLine(1, V.blue, (ph2 - 50) * 0.6);
    // AI prediction band
    var by = py + ph2 + 14;
    chip(g, "AI → knee load & risk", px, by);
  }

  /* 02 DVS: the same swing seen by a frame camera (blur) and an event camera (edges + skeleton) */
  function phase2(k, a, b, c) { return k < 0.5 ? lerp(a, b, k * 2) : lerp(b, c, (k - 0.5) * 2); }
  function swingPose(t, s) {
    // badminton smash, side view, player facing right. s: 0 cocked, 0.5 contact, 1 follow-through
    var k = s < 0 ? 0 : s > 1 ? 1 : s;
    var hip = [0, 0];
    var lean = phase2(k, -0.18, 0.05, 0.32);
    var sh = polar(hip, 62, lean);
    var head = polar(sh, 18, lean * 0.6);
    var kneeF = [lerp(26, 34, k), 32], footF = [lerp(48, 56, k), 70];
    var kneeB = [lerp(-18, -10, k), 36], footB = [-40, 70];
    var elbow = polar(sh, 30, phase2(k, -1.1, 0.15, 2.1));
    var hand = polar(elbow, 28, phase2(k, -0.2, 0.25, 2.5));
    var tip = polar(hand, 46, phase2(k, 3.4, 0.3, 2.9));
    var offE = polar(sh, 28, phase2(k, 0.7, 2.2, 2.9));
    var offH = polar(offE, 26, phase2(k, 0.3, 2.6, 3.0));
    return { hip: hip, sh: sh, head: head, kneeF: kneeF, kneeB: kneeB, footF: footF, footB: footB, elbow: elbow, hand: hand, tip: tip, offE: offE, offH: offH };
  }
  var SWING_SEGS = [["hip", "sh"], ["hip", "kneeF"], ["kneeF", "footF"], ["hip", "kneeB"], ["kneeB", "footB"], ["sh", "elbow"], ["elbow", "hand"], ["sh", "offE"], ["offE", "offH"], ["hand", "tip"]];
  var BODY_SEGS = SWING_SEGS.slice(0, 9);
  function swingProgress(t) {
    var T = 2.6, p = (t % T) / T;
    if (p < 0.4) return 0;                  // ready, racket cocked
    if (p < 0.52) return (p - 0.4) / 0.12;   // explosive smash
    if (p < 0.75) return 1;                 // follow-through hold
    return 1 - (p - 0.75) / 0.25;           // recover
  }
  function shuttle(t) {
    // position of the shuttle relative to the hip; null when off screen
    var T = 2.6, p = (t % T) / T;
    var hit = swingPose(t, 0.5).tip;
    if (p < 0.46) { var u = p / 0.46; return [lerp(170, hit[0], u), lerp(-170, hit[1], u) - Math.sin(u * Math.PI) * 30]; }
    var v = (p - 0.46) / 0.1;
    if (v > 1) return null;
    return [lerp(hit[0], 220, v), lerp(hit[1], 80, v)];
  }
  function racketHead(P) {
    var dx = P.tip[0] - P.hand[0], dy = P.tip[1] - P.hand[1], L = Math.hypot(dx, dy) || 1;
    return [P.tip[0] + dx / L * 9, P.tip[1] + dy / L * 9, Math.atan2(dy, dx)];
  }
  function drawDVS(g, w, h, t, st) {
    var half = w / 2;
    var sc = Math.min(half / 190, h / 260);
    var place = function (x0) { return [x0 + half * 0.42, h * 0.47]; };
    var drawHead = function (P, color, lw) {
      var rh = racketHead(P);
      g.strokeStyle = color; g.lineWidth = lw;
      g.beginPath(); g.ellipse(rh[0], rh[1], 11, 8, rh[2], 0, Math.PI * 2); g.stroke();
    };
    // frame-based half: backlit hall, motion blur
    var bg = g.createLinearGradient(0, 0, half, 0);
    bg.addColorStop(0, "rgba(255,255,255,0.03)"); bg.addColorStop(1, "rgba(255,255,255,0.16)");
    g.fillStyle = bg; g.fillRect(0, 0, half - 1, h);
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(half * 0.72, h * 0.12, half * 0.28, h * 0.62);
    g.fillStyle = "rgba(160,130,90,0.16)"; g.fillRect(0, h * 0.78, half - 1, h * 0.22);
    var o = place(0);
    g.save(); g.translate(o[0], o[1]); g.scale(sc, sc); g.lineCap = "round";
    for (var k = 6; k >= 0; k--) {
      var P = swingPose(t, swingProgress(t - k * 0.025));
      var al = k === 0 ? 0.5 : 0.1;
      g.strokeStyle = "rgba(20,22,30," + (k === 0 ? 0.9 : 0.25) + ")"; g.lineWidth = k === 0 ? 8 : 10;
      BODY_SEGS.forEach(function (sg) { seg(g, P[sg[0]], P[sg[1]]); });
      g.fillStyle = g.strokeStyle; dot(g, P.head, 9);
      g.strokeStyle = V.white(al); g.lineWidth = 2; seg(g, P.hand, P.tip); drawHead(P, V.white(al), 2);
    }
    var sh0 = shuttle(t);
    if (sh0) { g.fillStyle = V.white(0.5); dot(g, sh0, 3); }
    g.restore();

    // event-based half
    g.fillStyle = "#07080b"; g.fillRect(half + 1, 0, half, h);
    var o2 = place(half);
    var now = swingPose(t, swingProgress(t));
    var prev = swingPose(t, swingProgress(t - 0.04));
    g.save(); g.translate(o2[0], o2[1]); g.scale(sc, sc);
    var emit = function (A1, B1, A0, B0, gain) {
      var motion = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) + Math.hypot(B1[0] - B0[0], B1[1] - B0[1]);
      var n = Math.min(90, 7 + motion * gain);
      for (var m = 0; m < n; m++) {
        var u = Math.random(), on = Math.random() < 0.55;
        var A = on ? A1 : A0, B = on ? B1 : B0;
        var x = lerp(A[0], B[0], u) + (Math.random() - 0.5) * 8;
        var y = lerp(A[1], B[1], u) + (Math.random() - 0.5) * 8;
        g.fillStyle = on ? V.blueA(0.95) : V.pink(0.85);
        g.fillRect(x, y, 2.2, 2.2);
      }
    };
    SWING_SEGS.forEach(function (sg) { emit(now[sg[0]], now[sg[1]], prev[sg[0]], prev[sg[1]], 2.4); });
    var rn = racketHead(now), rp = racketHead(prev);
    emit([rn[0] - 8, rn[1]], [rn[0] + 8, rn[1]], [rp[0] - 8, rp[1]], [rp[0] + 8, rp[1]], 3);
    emit(now.head, now.head, prev.head, prev.head, 4);
    var s1 = shuttle(t), s0 = shuttle(t - 0.04);
    if (s1 && s0) emit(s1, s1, s0, s0, 1.2);
    // pose skeleton overlay
    g.strokeStyle = "rgba(95,227,214,0.95)"; g.lineWidth = 2.2; g.lineCap = "round";
    BODY_SEGS.forEach(function (sg) { seg(g, now[sg[0]], now[sg[1]]); });
    seg(g, now.sh, now.head);
    g.fillStyle = "#5fe3d6";
    ["hip", "sh", "kneeF", "kneeB", "footF", "footB", "elbow", "hand", "offE", "offH", "head"].forEach(function (j) { dot(g, now[j], 3); });
    g.restore();
    for (var nz = 0; nz < 16; nz++) {
      g.fillStyle = Math.random() < 0.5 ? V.blueA(0.35) : V.pink(0.3);
      g.fillRect(half + Math.random() * half, Math.random() * h, 2, 2);
    }
    g.fillStyle = V.white(0.15); g.fillRect(half - 1, 0, 2, h);
    chip(g, "Frame-based", 12, 12);
    chip(g, "Event-based", half + 13, 12);
    label(g, "Blur + backlight", 12, h - 14, V.white(0.6));
    label(g, "Edges + pose, any light", half + 13, h - 14, V.white(0.6));
  }

  /* 03 ICE habitat: crew member on a cycle ergometer inside a station module, ECG & EMG sensors streaming */
  function ecg(x) {
    var p = x % 1;
    return 0.12 * Math.exp(-Math.pow((p - 0.18) / 0.03, 2)) - 0.15 * Math.exp(-Math.pow((p - 0.29) / 0.008, 2)) +
      1.0 * Math.exp(-Math.pow((p - 0.31) / 0.01, 2)) - 0.25 * Math.exp(-Math.pow((p - 0.33) / 0.01, 2)) +
      0.25 * Math.exp(-Math.pow((p - 0.55) / 0.05, 2));
  }
  function drawICE(g, w, h, t, st) {
    // module interior: curved walls + panels
    g.fillStyle = "rgba(255,255,255,0.03)";
    g.beginPath(); g.ellipse(w * 0.38, h * 0.5, w * 0.48, h * 0.62, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = V.white(0.08); g.lineWidth = 1;
    for (var r = 0; r < 4; r++) { g.beginPath(); g.ellipse(w * 0.38, h * 0.5, w * (0.3 + r * 0.06), h * (0.42 + r * 0.07), 0, 0, Math.PI * 2); g.stroke(); }
    // porthole with Earth limb + drifting stars
    var wx = w * 0.15, wy = h * 0.24, wr = Math.min(w, h) * 0.12;
    g.save(); g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.clip();
    g.fillStyle = "#04050a"; g.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
    st.stars = st.stars || Array.from({ length: 24 }, function () { return [Math.random(), Math.random(), Math.random()]; });
    st.stars.forEach(function (sx) {
      var x = wx - wr + ((sx[0] + t * 0.02 * (0.5 + sx[2])) % 1) * wr * 2;
      g.fillStyle = V.white(0.4 + sx[2] * 0.5); g.fillRect(x, wy - wr + sx[1] * wr * 2, 1.5, 1.5);
    });
    var eg = g.createRadialGradient(wx - wr * 0.2, wy + wr * 1.9, wr * 0.4, wx, wy + wr * 1.9, wr * 1.5);
    eg.addColorStop(0, "#3b6fd8"); eg.addColorStop(0.85, "#1b3a8a"); eg.addColorStop(1, "rgba(120,180,255,0.9)");
    g.fillStyle = eg; g.beginPath(); g.arc(wx, wy + wr * 1.9, wr * 1.45, 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = V.white(0.35); g.lineWidth = 4; g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.stroke();
    // handrail
    g.strokeStyle = V.white(0.18); g.lineWidth = 3; g.lineCap = "round";
    seg(g, [w * 0.05, h * 0.5], [w * 0.05, h * 0.78]);

    // cycle ergometer
    var s = Math.min(w / 460, h / 380);
    var C = [w * 0.4, h * 0.68];             // crank centre
    var seat = [w * 0.29, h * 0.52];
    var bar = [w * 0.52, h * 0.44];
    g.strokeStyle = V.white(0.3); g.lineWidth = 5 * s;
    seg(g, [seat[0] + 4 * s, seat[1] + 8 * s], [C[0], C[1]]);
    seg(g, [C[0], C[1]], [bar[0] - 6 * s, bar[1] + 10 * s]);
    seg(g, [C[0] - 50 * s, h * 0.86], [C[0] + 60 * s, h * 0.86]);
    seg(g, [C[0], C[1]], [C[0], h * 0.86]);
    g.fillStyle = V.white(0.3); g.fillRect(seat[0] - 18 * s, seat[1] + 2 * s, 36 * s, 7 * s);
    g.lineWidth = 2 * s; g.strokeStyle = V.white(0.25);
    g.beginPath(); g.arc(C[0], C[1], 30 * s, 0, Math.PI * 2); g.stroke();

    // rider
    var th = t * Math.PI * 2 * 0.85, cr = 22 * s;
    var hip = [seat[0], seat[1] - 2 * s];
    var sh = [hip[0] + 34 * s, hip[1] - 72 * s];
    var head = [sh[0] + 16 * s, sh[1] - 16 * s];
    var L1 = 54 * s, L2 = 56 * s;
    var pedals = [th, th + Math.PI].map(function (a) { return [C[0] + Math.cos(a) * cr, C[1] + Math.sin(a) * cr]; });
    g.lineCap = "round"; g.lineJoin = "round";
    // far leg (dim) then near leg
    [1, 0].forEach(function (idx) {
      var P = pedals[idx];
      var knee = ik(hip, P, L2, L1, -1);
      g.strokeStyle = idx ? V.white(0.35) : V.white(0.9); g.lineWidth = 7 * s;
      seg(g, hip, knee); seg(g, knee, P);
      if (!idx) st.knee = knee, st.pedal = P;
    });
    g.strokeStyle = V.white(0.4); g.lineWidth = 2 * s; seg(g, pedals[0], pedals[1]);
    // torso + arm
    g.strokeStyle = V.white(0.9); g.lineWidth = 10 * s; seg(g, hip, sh);
    var elbow = ik(sh, bar, 32 * s, 30 * s, 1);
    g.lineWidth = 6 * s; seg(g, sh, elbow); seg(g, elbow, bar);
    g.fillStyle = V.white(0.9); dot(g, head, 13 * s);

    // sensors with wires to a logger on the waist
    var logger = [hip[0] + 8 * s, hip[1] - 18 * s];
    var ecgPads = [[sh[0] - 10 * s, sh[1] + 18 * s], [sh[0] - 22 * s, sh[1] + 34 * s]];
    var thigh = st.knee ? [lerp(hip[0], st.knee[0], 0.55), lerp(hip[1], st.knee[1], 0.55) - 4 * s] : hip;
    var calf = st.knee ? [lerp(st.knee[0], st.pedal[0], 0.4) - 4 * s, lerp(st.knee[1], st.pedal[1], 0.4)] : hip;
    g.strokeStyle = V.blueA(0.6); g.lineWidth = 1.2;
    ecgPads.concat([thigh, calf]).forEach(function (p) { seg(g, p, logger); });
    g.fillStyle = "#1a1d26"; g.strokeStyle = V.blueA(0.9); g.lineWidth = 1.5;
    g.fillRect(logger[0] - 7 * s, logger[1] - 5 * s, 14 * s, 10 * s); g.strokeRect(logger[0] - 7 * s, logger[1] - 5 * s, 14 * s, 10 * s);
    var pulse = 0.5 + 0.5 * Math.sin(t * 6);
    ecgPads.forEach(function (p) { g.fillStyle = V.pink(0.3 * pulse); dot(g, p, 8 * s); g.fillStyle = "#ff7a8a"; dot(g, p, 3.5 * s); });
    [thigh, calf].forEach(function (p) { g.fillStyle = V.blueA(0.3); dot(g, p, 8 * s); g.fillStyle = V.blue; g.fillRect(p[0] - 5 * s, p[1] - 3 * s, 10 * s, 6 * s); });

    // biosignal monitor
    var mx = w * 0.62, mw = w * 0.34, my = h * 0.1, mh = h * 0.62;
    g.fillStyle = "rgba(10,12,18,0.8)"; g.fillRect(mx, my, mw, mh);
    g.strokeStyle = V.white(0.14); g.lineWidth = 1; g.strokeRect(mx, my, mw, mh);
    var hr = 112 + Math.round(6 * Math.sin(t * 0.4));
    label(g, "ECG", mx + 10, my + 18, "#ff7a8a");
    label(g, hr + " bpm", mx + mw - 10, my + 18, V.white(0.6), "right");
    label(g, "EMG · vastus lateralis", mx + 10, my + mh * 0.55 + 4, V.blue);
    // ECG trace
    g.beginPath(); g.strokeStyle = "#ff7a8a"; g.lineWidth = 1.6;
    var bps = hr / 60;
    for (var x = 0; x <= mw - 20; x += 1.5) {
      var tt = t - (mw - 20 - x) / (mw - 20) * 2.2;
      var y = my + mh * 0.36 - ecg(tt * bps) * mh * 0.2;
      if (x === 0) g.moveTo(mx + 10 + x, y); else g.lineTo(mx + 10 + x, y);
    }
    g.stroke();
    // EMG trace: bursts during knee extension of the near leg
    g.beginPath(); g.strokeStyle = V.blue; g.lineWidth = 1;
    for (var x2 = 0; x2 <= mw - 20; x2 += 1.5) {
      var t2 = t - (mw - 20 - x2) / (mw - 20) * 2.2;
      var env = Math.pow(Math.max(0, Math.sin(t2 * Math.PI * 2 * 0.85 + 0.6)), 2);
      var noise = Math.sin(t2 * 917) * Math.sin(t2 * 433 + x2) ;
      var y2 = my + mh * 0.8 - noise * (2 + env * mh * 0.13);
      if (x2 === 0) g.moveTo(mx + 10 + x2, y2); else g.lineTo(mx + 10 + x2, y2);
    }
    g.stroke();
    chip(g, "Delta-2 analog mission", mx, my + mh + 12);
  }

  var DRAW = { biomech: drawBiomech, dvs: drawDVS, ice: drawICE };

  $$("[data-visual]").forEach(function (box) {
    var fn = DRAW[box.getAttribute("data-visual")];
    if (!fn) return;
    var c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    box.appendChild(c);
    var g = c.getContext("2d");
    var w = 0, h = 0, on = true, st = {};
    var fit = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = box.getBoundingClientRect();
      w = r.width; h = r.height;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    window.addEventListener("resize", fit);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { on = e[0].isIntersecting; }).observe(box);
    }
    var last = 0;
    var frame = function (ms) {
      if (!reduced) requestAnimationFrame(frame);
      if (!reduced && (!on || ms - last < 30)) return;
      last = ms;
      g.clearRect(0, 0, w, h);
      g.save();
      fn(g, w, h, reduced ? 1.95 : ms / 1000, st);
      g.restore();
    };
    requestAnimationFrame(frame);
  });

  /* ---------- Publications (from publications.json, updated by GitHub Action) ---------- */
  var pubList = $("#pub-list");
  if (pubList) {
    var esc = function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    var arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 8h12M9 3l5 5-5 5"/></svg>';

    fetch("publications.json?ts=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("publications.json not found"); return r.json(); })
      .then(function (data) {
        var pubs = Array.isArray(data) ? data : (data.publications || []);
        var countEl = $("[data-pub-count]");
        if (countEl && pubs.length) countEl.textContent = pubs.length;
        if (!pubs.length) {
          pubList.innerHTML = '<li class="muted">No publications found yet.</li>';
          return;
        }
        pubs.sort(function (a, b) { return (b.year || 0) - (a.year || 0); });
        pubList.innerHTML = pubs.slice(0, 7).map(function (p, i) {
          var authors = Array.isArray(p.authors) ? p.authors : (p.authors ? [p.authors] : []);
          var authorHtml = authors.map(function (a) {
            return /sugiarto/i.test(a) ? "<b>" + esc(a) + "</b>" : esc(a);
          }).join(", ");
          var venue = p.venue ? " · <em>" + esc(p.venue) + "</em>" : "";
          var href = p.url && /^https?:\/\//i.test(p.url) ? esc(p.url) : "https://scholar.google.com/citations?user=oPSq5PQAAAAJ&hl=en";
          return '<li class="pub" data-reveal style="--d:' + i * 60 + '">' +
            '<a href="' + href + '" target="_blank" rel="noopener">' +
            '<span class="pub-year">' + esc(p.year || "") + "</span>" +
            '<span><p class="pub-title">' + esc(p.title) + '</p><p class="pub-authors">' + authorHtml + venue + "</p></span>" +
            '<span class="pub-arrow" aria-hidden="true">' + arrow + "</span>" +
            "</a></li>";
        }).join("");
        var items = $$(".pub", pubList);
        if ("IntersectionObserver" in window && !reduced) {
          var pio = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); pio.unobserve(e.target); } });
          }, { rootMargin: "0px 0px -8% 0px" });
          items.forEach(function (el) { pio.observe(el); });
        } else {
          items.forEach(function (el) { el.classList.add("in"); });
        }
        setupAwards(); onScroll();
      })
      .catch(function (e) {
        console.warn(e);
        pubList.innerHTML = '<li class="muted" style="padding:24px 0">Publications will appear after the first sync.</li>';
      });
  }
})();
