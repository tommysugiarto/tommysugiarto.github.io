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
    if (heroImg && y < vh * 1.5) heroImg.style.setProperty("--py", Math.min(y * 0.05, 18).toFixed(1) + "px");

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
  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  }
  function drawICE(g, w, h, t, st) {
    /* ---- outside: deep space, stars, Earth far below ---- */
    st.stars = st.stars || Array.from({ length: 70 }, function () { return [Math.random(), Math.random(), Math.random()]; });
    st.stars.forEach(function (sx) {
      var x = ((sx[0] + t * 0.004 * (0.4 + sx[2])) % 1) * w;
      g.fillStyle = V.white(0.15 + sx[2] * 0.55 * (0.7 + 0.3 * Math.sin(t * 2 + sx[1] * 20)));
      g.fillRect(x, sx[1] * h, 1.3, 1.3);
    });
    var er = w * 1.4;
    var eg = g.createRadialGradient(w * 0.5, h + er * 0.82, er * 0.6, w * 0.5, h + er * 0.82, er);
    eg.addColorStop(0, "#1f4fb8"); eg.addColorStop(0.93, "#173a86"); eg.addColorStop(0.97, "rgba(120,190,255,0.75)"); eg.addColorStop(1, "rgba(120,190,255,0)");
    g.fillStyle = eg; g.beginPath(); g.arc(w * 0.5, h + er * 0.82, er, 0, Math.PI * 2); g.fill();

    /* ---- station module: hull cutaway ---- */
    var M = { x: w * 0.06, y: h * 0.2, w: w * 0.88, h: h * 0.54 };
    var wall = Math.max(8, M.h * 0.05);
    // solar arrays on a truss above the hull
    var tx = M.x + M.w * 0.5, ty = M.y - h * 0.08;
    g.strokeStyle = V.white(0.35); g.lineWidth = 2;
    seg(g, [tx, M.y], [tx, ty]); seg(g, [M.x + M.w * 0.12, ty], [M.x + M.w * 0.88, ty]);
    [-1, 1].forEach(function (side) {
      for (var p = 0; p < 3; p++) {
        var px = tx + side * (M.w * 0.08 + p * M.w * 0.11) - (side < 0 ? M.w * 0.1 : 0);
        g.fillStyle = "rgba(60,90,190,0.55)"; g.fillRect(px, ty - h * 0.045, M.w * 0.1, h * 0.09);
        g.strokeStyle = V.blueA(0.5); g.lineWidth = 1; g.strokeRect(px, ty - h * 0.045, M.w * 0.1, h * 0.09);
        seg(g, [px + M.w * 0.05, ty - h * 0.045], [px + M.w * 0.05, ty + h * 0.045]);
      }
    });
    // hull shell
    var hg = g.createLinearGradient(0, M.y, 0, M.y + M.h);
    hg.addColorStop(0, "#c9ced8"); hg.addColorStop(0.5, "#8d94a3"); hg.addColorStop(1, "#4b505c");
    g.fillStyle = hg; rrect(g, M.x, M.y, M.w, M.h, M.h * 0.42); g.fill();
    // interior (cutaway)
    var I = { x: M.x + wall, y: M.y + wall, w: M.w - wall * 2, h: M.h - wall * 2 };
    var ig = g.createLinearGradient(0, I.y, 0, I.y + I.h);
    ig.addColorStop(0, "#1b2030"); ig.addColorStop(1, "#10131c");
    g.fillStyle = ig; rrect(g, I.x, I.y, I.w, I.h, I.h * 0.4); g.fill();
    g.save(); rrect(g, I.x, I.y, I.w, I.h, I.h * 0.4); g.clip();
    // ribs + racks: cramped walls
    g.strokeStyle = V.white(0.06); g.lineWidth = 1;
    for (var rx = I.x; rx < I.x + I.w; rx += I.w / 14) seg(g, [rx, I.y], [rx, I.y + I.h]);
    for (var k = 0; k < 9; k++) {
      var bx = I.x + I.w * (0.05 + k * 0.1), byTop = I.y + 4, byBot = I.y + I.h - I.h * 0.13;
      g.fillStyle = "rgba(255,255,255,0.05)";
      g.fillRect(bx, byTop, I.w * 0.085, I.h * 0.12);
      g.fillRect(bx, byBot, I.w * 0.085, I.h * 0.12);
      var blink = (Math.sin(t * (1.5 + k * 0.7) + k) > 0.6);
      g.fillStyle = blink ? (k % 3 ? "#5fe3a1" : "#ffb84d") : V.white(0.15);
      g.fillRect(bx + 4, byTop + 4, 3, 3);
    }
    // cables along the ceiling
    g.strokeStyle = "rgba(255,184,77,0.35)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(I.x, I.y + I.h * 0.17);
    for (var cx2 = 0; cx2 <= I.w; cx2 += I.w / 6) g.quadraticCurveTo(I.x + cx2 - I.w / 12, I.y + I.h * 0.24, I.x + cx2, I.y + I.h * 0.17);
    g.stroke();
    // hatch at the left end with warning stripes
    var hx = I.x + I.w * 0.035, hy = I.y + I.h * 0.28, hw = I.w * 0.05, hh = I.h * 0.44;
    g.fillStyle = "#2a3040"; rrect(g, hx, hy, hw, hh, 6); g.fill();
    g.save(); rrect(g, hx, hy, hw, hh, 6); g.clip();
    g.strokeStyle = "rgba(255,184,77,0.6)"; g.lineWidth = 3;
    for (var sy = hy - hw; sy < hy + hh; sy += 9) seg(g, [hx, sy + hw], [hx + hw, sy]);
    g.restore();
    // porthole looking at Earth
    var wx = I.x + I.w * 0.47, wy = I.y + I.h * 0.36, wr = I.h * 0.12;
    g.save(); g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.clip();
    g.fillStyle = "#03040a"; g.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
    g.fillStyle = "#2a62d0"; g.beginPath(); g.arc(wx + wr * 0.3, wy + wr * 2.1, wr * 1.6, 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = "#9aa1af"; g.lineWidth = 3; g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.stroke();

    /* ---- crew member on the cycle ergometer ---- */
    var s = I.h / 260;
    var floorY = I.y + I.h * 0.86;
    var C = [I.x + I.w * 0.3, floorY - 46 * s];
    var seat = [C[0] - 44 * s, C[1] - 52 * s];
    var bar = [C[0] + 34 * s, C[1] - 70 * s];
    g.strokeStyle = V.white(0.3); g.lineWidth = 4 * s; g.lineCap = "round";
    seg(g, [seat[0] + 4 * s, seat[1] + 6 * s], C); seg(g, C, [bar[0] - 4 * s, bar[1] + 6 * s]);
    seg(g, [C[0] - 44 * s, floorY], [C[0] + 50 * s, floorY]); seg(g, C, [C[0], floorY]);
    g.fillStyle = V.white(0.35); g.fillRect(seat[0] - 15 * s, seat[1], 30 * s, 6 * s);
    g.lineWidth = 1.5 * s; g.beginPath(); g.arc(C[0], C[1], 24 * s, 0, Math.PI * 2); g.stroke();

    var th = t * Math.PI * 2 * 0.85, cr = 18 * s;
    var hip = [seat[0], seat[1] - 2 * s];
    var sh = [hip[0] + 26 * s, hip[1] - 62 * s];
    var head = [sh[0] + 12 * s, sh[1] - 15 * s];
    var L1 = 46 * s, L2 = 48 * s;
    var pedals = [th, th + Math.PI].map(function (a) { return [C[0] + Math.cos(a) * cr, C[1] + Math.sin(a) * cr]; });
    g.lineJoin = "round";
    [1, 0].forEach(function (idx) {
      var P = pedals[idx];
      var knee = ik(hip, P, L2, L1, -1);
      g.strokeStyle = idx ? "rgba(255,255,255,0.35)" : "#e9ecf2"; g.lineWidth = 8 * s;
      seg(g, hip, knee); seg(g, knee, P);
      if (!idx) { st.knee = knee; st.pedal = P; }
    });
    // waist restraint strap (no gravity)
    g.strokeStyle = "rgba(255,184,77,0.8)"; g.lineWidth = 2 * s;
    seg(g, [hip[0] - 10 * s, hip[1] + 4 * s], [seat[0] - 18 * s, seat[1] + 20 * s]);
    seg(g, [hip[0] + 8 * s, hip[1] + 2 * s], [seat[0] + 18 * s, seat[1] + 20 * s]);
    g.strokeStyle = "#e9ecf2"; g.lineWidth = 11 * s; seg(g, hip, sh);
    var elbow = ik(sh, bar, 28 * s, 26 * s, 1);
    g.lineWidth = 6 * s; seg(g, sh, elbow); seg(g, elbow, bar);
    g.fillStyle = "#e9ecf2"; dot(g, head, 12 * s);

    // sensors wired to a logger
    var logger = [hip[0] + 6 * s, hip[1] - 16 * s];
    var ecgPads = [[sh[0] - 4 * s, sh[1] + 14 * s], [sh[0] - 12 * s, sh[1] + 30 * s]];
    var thigh = [lerp(hip[0], st.knee[0], 0.55), lerp(hip[1], st.knee[1], 0.55) - 3 * s];
    var calf = [lerp(st.knee[0], st.pedal[0], 0.4) - 3 * s, lerp(st.knee[1], st.pedal[1], 0.4)];
    g.strokeStyle = V.blueA(0.7); g.lineWidth = 1;
    ecgPads.concat([thigh, calf]).forEach(function (p) { seg(g, p, logger); });
    g.fillStyle = "#1a1d26"; g.strokeStyle = V.blueA(0.9); g.lineWidth = 1.2;
    g.fillRect(logger[0] - 6 * s, logger[1] - 4 * s, 12 * s, 8 * s); g.strokeRect(logger[0] - 6 * s, logger[1] - 4 * s, 12 * s, 8 * s);
    var pulse = 0.5 + 0.5 * Math.sin(t * 6);
    ecgPads.forEach(function (p) { g.fillStyle = V.pink(0.35 * pulse); dot(g, p, 7 * s); g.fillStyle = "#ff7a8a"; dot(g, p, 3 * s); });
    [thigh, calf].forEach(function (p) { g.fillStyle = V.blueA(0.3); dot(g, p, 7 * s); g.fillStyle = V.blue; g.fillRect(p[0] - 4 * s, p[1] - 2.5 * s, 8 * s, 5 * s); });

    /* ---- wall-mounted biosignal monitor ---- */
    var mx = I.x + I.w * 0.58, mw = I.w * 0.34, my = I.y + I.h * 0.2, mh = I.h * 0.56;
    g.fillStyle = "rgba(6,8,12,0.92)"; rrect(g, mx, my, mw, mh, 8); g.fill();
    g.strokeStyle = V.white(0.18); g.lineWidth = 1; g.stroke();
    var hr = 112 + Math.round(6 * Math.sin(t * 0.4));
    label(g, "ECG", mx + 10, my + 17, "#ff7a8a");
    label(g, hr + " bpm", mx + mw - 10, my + 17, V.white(0.65), "right");
    label(g, "EMG", mx + 10, my + mh * 0.56 + 4, V.blue);
    var tw = mw - 20;
    g.beginPath(); g.strokeStyle = "#ff7a8a"; g.lineWidth = 1.5;
    var bps = hr / 60;
    for (var x = 0; x <= tw; x += 1.5) {
      var tt = t - (tw - x) / tw * 2.2;
      var y = my + mh * 0.38 - ecg(tt * bps) * mh * 0.2;
      if (x === 0) g.moveTo(mx + 10 + x, y); else g.lineTo(mx + 10 + x, y);
    }
    g.stroke();
    g.beginPath(); g.strokeStyle = V.blue; g.lineWidth = 1;
    for (var x2 = 0; x2 <= tw; x2 += 1.5) {
      var t2 = t - (tw - x2) / tw * 2.2;
      var env = Math.pow(Math.max(0, Math.sin(t2 * Math.PI * 2 * 0.85 + 0.6)), 2);
      var noise = Math.sin(t2 * 917) * Math.sin(t2 * 433 + x2);
      var y2 = my + mh * 0.8 - noise * (2 + env * mh * 0.12);
      if (x2 === 0) g.moveTo(mx + 10 + x2, y2); else g.lineTo(mx + 10 + x2, y2);
    }
    g.stroke();
    g.restore(); // end interior clip

    // hull rim highlight
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1;
    rrect(g, M.x + 0.5, M.y + 0.5, M.w - 1, M.h - 1, M.h * 0.42); g.stroke();

    /* ---- ICE readouts under the module ---- */
    var ry = M.y + M.h + 14;
    var o2 = (20.6 + 0.2 * Math.sin(t * 0.3)).toFixed(1);
    var tags = ["Isolated", "Confined", "Extreme", "Cabin O₂ " + o2 + "%"];
    var cx3 = M.x;
    g.font = "600 11px Inter, system-ui, sans-serif";
    tags.forEach(function (tg) {
      var tw2 = g.measureText(tg).width + 16;
      if (cx3 + tw2 > w - 6) { cx3 = M.x; ry += 28; }
      chip(g, tg, cx3, ry);
      cx3 += tw2 + 6;
    });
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

  /* ---------- Research impact (from scholar_metrics.json, updated by GitHub Action) ---------- */
  var impact = $("#impact-root");
  if (impact) {
    var escM = function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    var countUp = function (el, to) {
      if (reduced || !("IntersectionObserver" in window)) { el.textContent = to; return; }
      el.textContent = "0";
      var cio = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        cio.disconnect();
        var t0 = performance.now(), dur = 1400;
        var step = function (now) {
          var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(to * e);
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.4 });
      cio.observe(el);
    };
    fetch("scholar_metrics.json?ts=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("scholar_metrics.json not found"); return r.json(); })
      .then(function (m) {
        ["citations", "h_index", "i10_index"].forEach(function (k) {
          var v = m[k] || {};
          var b = $('[data-metric="' + k + '"]');
          if (b && typeof v.all === "number") countUp(b, v.all);
          var sm = $('[data-metric-since="' + k + '"]');
          if (sm && typeof v.since === "number") sm.textContent = v.since + " since " + (m.since_year || "");
        });
        var up = $("#impact-updated");
        if (up && m.updated) {
          var d = new Date(m.updated + "T00:00:00");
          up.textContent = "Updated " + d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        }
        var cpy = m.cites_per_year || {};
        var years = Object.keys(cpy).sort();
        var max = Math.max.apply(null, years.map(function (y) { return +cpy[y] || 0; }).concat([1]));
        var bars = $("#cites-bars");
        if (bars) {
          bars.innerHTML = years.map(function (y, i) {
            var v = +cpy[y] || 0;
            return '<div class="bar' + (v === max ? " is-peak" : "") + '" style="--k:' + i + '" title="' + escM(y) + ": " + v + ' citations">' +
              "<span>" + v + '</span><i style="--h:' + Math.max(2, (v / max) * 82).toFixed(1) + '%"></i><em>' + escM(y) + "</em></div>";
          }).join("");
          bars.setAttribute("aria-label", "Citations per year: " + years.map(function (y) { return y + " " + cpy[y]; }).join(", "));
        }
        var top = $("#top-cited");
        if (top) {
          top.innerHTML = (m.top_cited || []).map(function (p, i) {
            return '<li data-reveal style="--d:' + i * 80 + '"><span class="n">' + escM(p.citations) + "<small>citations</small></span>" +
              '<div><p class="t">' + escM(p.title) + '</p><p class="v">' + escM([p.venue, p.year].filter(Boolean).join(" · ")) + "</p></div></li>";
          }).join("");
          var lis = $$("li", top);
          if ("IntersectionObserver" in window && !reduced) {
            var tio = new IntersectionObserver(function (es) {
              es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); tio.unobserve(e.target); } });
            }, { rootMargin: "0px 0px -8% 0px" });
            lis.forEach(function (el) { tio.observe(el); });
          } else { lis.forEach(function (el) { el.classList.add("in"); }); }
        }
        setupAwards(); onScroll();
      })
      .catch(function (e) { console.warn(e); });
  }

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
        if (pubs.length) $$("[data-pub-count]").forEach(function (el) { el.textContent = pubs.length; });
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
