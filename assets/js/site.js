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
    if (heroImg && y < vh * 1.5) heroImg.style.setProperty("--py", (y * 0.18).toFixed(1) + "px");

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

  /* ---------- Project card visuals (tiny generative canvases) ---------- */
  $$("[data-visual]").forEach(function (box) {
    var kind = box.getAttribute("data-visual");
    var c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    box.appendChild(c);
    var g = c.getContext("2d");
    var w = 0, h = 0, dpr = 1, on = true;

    var fit = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    // DVS: a fast object streaking across, leaving event spikes
    var trail = [];

    var frame = function (ms) {
      if (!reduced) requestAnimationFrame(frame);
      if (!on && !reduced) return;
      var t = reduced ? 2.2 : ms / 1000;
      g.clearRect(0, 0, w, h);

      if (kind === "gait") {
        // Gait signals: three IMU-like waveforms
        var colors = ["#8ea6ff", "rgba(255,255,255,0.75)", "rgba(142,166,255,0.45)"];
        for (var k = 0; k < 3; k++) {
          g.beginPath();
          g.lineWidth = k === 0 ? 2.2 : 1.4;
          g.strokeStyle = colors[k];
          var base = h * (0.3 + k * 0.2);
          for (var x = 0; x <= w; x += 3) {
            var ph = x / w * Math.PI * 4 - t * 1.6 + k * 0.9;
            var yv = Math.sin(ph) * 0.6 + Math.sin(ph * 2 + 0.4) * 0.3 + Math.max(0, Math.sin(ph)) ** 8 * 0.9;
            var yy = base - yv * h * 0.08;
            if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
          g.stroke();
        }
        // scanning cursor
        var sx = ((t * 0.18) % 1) * w;
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(sx, 0, 1.5, h);
      }

      if (kind === "dvs") {
        var px = ((t * 0.45) % 1.3 - 0.15) * w;
        var py = h * 0.5 + Math.sin(t * 2.4) * h * 0.22;
        trail.push({ x: px, y: py, life: 1 });
        if (trail.length > 60) trail.shift();
        var cell = 8;
        trail.forEach(function (p, idx) {
          p.life *= 0.94;
          for (var n = 0; n < 4; n++) {
            var gx = Math.round((p.x + (Math.random() - 0.5) * 34) / cell) * cell;
            var gy = Math.round((p.y + (Math.random() - 0.5) * 34) / cell) * cell;
            g.fillStyle = (idx + n) % 2 ? "rgba(142,166,255," + p.life + ")" : "rgba(255,255,255," + p.life * 0.6 + ")";
            g.fillRect(gx, gy, cell - 2, cell - 2);
          }
        });
        // background noise
        for (var m = 0; m < 14; m++) {
          g.fillStyle = "rgba(255,255,255,0.18)";
          g.fillRect(Math.round(Math.random() * w / cell) * cell, Math.round(Math.random() * h / cell) * cell, cell - 2, cell - 2);
        }
      }

      if (kind === "orbit") {
        // ICE environments / analog missions: an orbiting habitat + vitals ring
        var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.32;
        g.strokeStyle = "rgba(255,255,255,0.12)";
        g.lineWidth = 1;
        for (var ring = 1; ring <= 3; ring++) {
          g.beginPath(); g.arc(cx, cy, R * ring / 2.2, 0, Math.PI * 2); g.stroke();
        }
        // heart-rate like ring
        g.beginPath();
        g.strokeStyle = "#8ea6ff"; g.lineWidth = 2;
        for (var a = 0; a <= Math.PI * 2 + 0.01; a += 0.02) {
          var beat = Math.max(0, Math.sin(a * 12 - t * 3)) ** 16 * 14;
          var rr = R * 0.9 + beat;
          var X = cx + Math.cos(a) * rr, Y = cy + Math.sin(a) * rr;
          if (a === 0) g.moveTo(X, Y); else g.lineTo(X, Y);
        }
        g.stroke();
        // satellites
        for (var s = 0; s < 3; s++) {
          var ang = t * (0.5 + s * 0.25) + s * 2;
          var rad = R * (0.6 + s * 0.35);
          g.beginPath();
          g.fillStyle = s === 0 ? "#fff" : "rgba(142,166,255,0.8)";
          g.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.9, 4 - s, 0, Math.PI * 2);
          g.fill();
        }
        g.beginPath(); g.fillStyle = "rgba(255,255,255,0.9)"; g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill();
      }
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
