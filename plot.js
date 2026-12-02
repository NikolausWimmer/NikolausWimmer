/* Interaktive Regressionsgrafik: Punkte ziehen, Gerade und Kennzahlen rechnen mit. */
(function () {
  var svg = document.getElementById("plot");
  if (!svg) return;

  var NS = "http://www.w3.org/2000/svg";
  var lang = document.documentElement.lang === "en" ? "en" : "de";
  var T = {
    de: {
      x: "Übungsstunden pro Woche",
      y: "Testpunkte",
      point: "Punkt",
      hint: "Mit Pfeiltasten verschiebbar",
      moved: "Gerade aktualisiert"
    },
    en: {
      x: "Practice hours per week",
      y: "Test score",
      point: "Point",
      hint: "Move with arrow keys",
      moved: "Line updated"
    }
  }[lang];

  var nf = new Intl.NumberFormat(lang === "en" ? "en-GB" : "de-AT", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  var nf2 = new Intl.NumberFormat(lang === "en" ? "en-GB" : "de-AT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  var W = 560, H = 400;
  var m = { l: 52, r: 16, t: 14, b: 54 };
  var X0 = 0, X1 = 10, Y0 = 0, Y1 = 100;

  function sx(x) { return m.l + ((x - X0) / (X1 - X0)) * (W - m.l - m.r); }
  function sy(y) { return H - m.b - ((y - Y0) / (Y1 - Y0)) * (H - m.t - m.b); }
  function ix(px) { return X0 + ((px - m.l) / (W - m.l - m.r)) * (X1 - X0); }
  function iy(py) { return Y0 + ((H - m.b - py) / (H - m.t - m.b)) * (Y1 - Y0); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  var START = [
    [0.8, 31], [1.4, 22], [2.0, 44], [2.6, 38], [3.2, 59], [3.8, 47], [4.4, 68],
    [5.0, 56], [5.7, 64], [6.3, 79], [6.9, 61], [7.6, 82], [8.4, 71], [9.2, 90]
  ];
  var pts = START.map(function (p) { return { x: p[0], y: p[1] }; });

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  svg.setAttribute("viewBox", "0 0 " + W + " " + H);

  var defs = el("defs", {}, svg);
  var clip = el("clipPath", { id: "plot-clip" }, defs);
  el("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b }, clip);

  // Raster, Achsen, Beschriftung
  var back = el("g", {}, svg);
  var i, v;
  for (v = 0; v <= 10; v += 2) {
    el("line", { class: "gridline", x1: sx(v), x2: sx(v), y1: sy(Y0), y2: sy(Y1) }, back);
    var tx = el("text", { class: "tick", x: sx(v), y: sy(Y0) + 20, "text-anchor": "middle" }, back);
    tx.textContent = v;
  }
  for (v = 0; v <= 100; v += 20) {
    el("line", { class: "gridline", x1: sx(X0), x2: sx(X1), y1: sy(v), y2: sy(v) }, back);
    var ty = el("text", { class: "tick", x: sx(X0) - 10, y: sy(v) + 4, "text-anchor": "end" }, back);
    ty.textContent = v;
  }
  el("line", { class: "axis", x1: sx(X0), x2: sx(X1), y1: sy(Y0), y2: sy(Y0) }, back);
  el("line", { class: "axis", x1: sx(X0), x2: sx(X0), y1: sy(Y0), y2: sy(Y1) }, back);
  var xt = el("text", { class: "axis-title", x: (sx(X0) + sx(X1)) / 2, y: H - 8, "text-anchor": "middle" }, back);
  xt.textContent = T.x;
  var yt = el("text", {
    class: "axis-title",
    transform: "translate(14 " + (sy(Y0) + sy(Y1)) / 2 + ") rotate(-90)",
    "text-anchor": "middle"
  }, back);
  yt.textContent = T.y;

  var plotArea = el("g", { "clip-path": "url(#plot-clip)" }, svg);
  var residG = el("g", {}, plotArea);
  var fit = el("line", { class: "fit" }, plotArea);
  var ptG = el("g", {}, svg);

  var nodes = pts.map(function (p, idx) {
    var g = el("g", {
      class: "pt",
      tabindex: "0",
      role: "button",
      "aria-label": T.point + " " + (idx + 1) + ". " + T.hint
    }, ptG);
    el("circle", { class: "hit", r: 20 }, g);
    var dot = el("circle", { class: "dot", r: 8 }, g);
    dot.style.setProperty("--i", idx);
    var r = el("line", { class: "resid" }, residG);
    return { g: g, resid: r, p: p };
  });
  nodes.forEach(function (n, idx) { n.p = pts[idx]; });

  var eqOut = document.getElementById("plot-eq");
  var rOut = document.getElementById("plot-r");
  var live = document.getElementById("plot-live");
  var liveTimer = null;

  function update() {
    var n = pts.length, mx = 0, my = 0;
    pts.forEach(function (p) { mx += p.x; my += p.y; });
    mx /= n; my /= n;
    var sxy = 0, sxx = 0, syy = 0;
    pts.forEach(function (p) {
      sxy += (p.x - mx) * (p.y - my);
      sxx += (p.x - mx) * (p.x - mx);
      syy += (p.y - my) * (p.y - my);
    });
    var b = sxx ? sxy / sxx : 0;
    var a = my - b * mx;
    var r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;

    fit.setAttribute("x1", sx(X0));
    fit.setAttribute("y1", sy(a + b * X0));
    fit.setAttribute("x2", sx(X1));
    fit.setAttribute("y2", sy(a + b * X1));

    nodes.forEach(function (nd) {
      var px = sx(nd.p.x), py = sy(nd.p.y);
      nd.g.setAttribute("transform", "translate(" + px + " " + py + ")");
      nd.resid.setAttribute("x1", px);
      nd.resid.setAttribute("x2", px);
      nd.resid.setAttribute("y1", py);
      nd.resid.setAttribute("y2", sy(a + b * nd.p.x));
    });

    var minus = "\u2212";
    var aTxt = (a < 0 ? minus : "") + nf.format(Math.abs(a));
    var bTxt = (b < 0 ? minus : "+") + " " + nf.format(Math.abs(b));
    if (eqOut) eqOut.textContent = "\u0177 = " + aTxt + " " + bTxt + " \u00b7 x";
    if (rOut) rOut.textContent = "r = " + nf2.format(r).replace("-", minus);
  }

  function announce() {
    if (!live) return;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      live.textContent = T.moved + ": " + (eqOut ? eqOut.textContent : "") + ", " + (rOut ? rOut.textContent : "");
    }, 400);
  }

  function toSvg(evt) {
    var pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  nodes.forEach(function (nd) {
    var g = nd.g;
    g.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      g.setPointerCapture(e.pointerId);
      g.classList.add("drag");
      g.focus({ preventScroll: true });
      stopIntro();
    });
    g.addEventListener("pointermove", function (e) {
      if (!g.classList.contains("drag")) return;
      var s = toSvg(e);
      nd.p.x = clamp(ix(s.x), X0, X1);
      nd.p.y = clamp(iy(s.y), Y0, Y1);
      update();
    });
    function end(e) {
      if (!g.classList.contains("drag")) return;
      g.classList.remove("drag");
      try { g.releasePointerCapture(e.pointerId); } catch (err) { /* ignorieren */ }
      announce();
    }
    g.addEventListener("pointerup", end);
    g.addEventListener("pointercancel", end);
    g.addEventListener("keydown", function (e) {
      var dx = 0, dy = 0;
      var step = e.shiftKey ? 5 : 1;
      if (e.key === "ArrowLeft") dx = -0.2 * step;
      else if (e.key === "ArrowRight") dx = 0.2 * step;
      else if (e.key === "ArrowUp") dy = 2 * step;
      else if (e.key === "ArrowDown") dy = -2 * step;
      else return;
      e.preventDefault();
      stopIntro();
      nd.p.x = clamp(nd.p.x + dx, X0, X1);
      nd.p.y = clamp(nd.p.y + dy, Y0, Y1);
      update();
      announce();
    });
  });

  var card = svg.closest(".plot-card");
  function stopIntro() {
    if (card) card.classList.remove("plot-intro");
  }

  var reset = document.getElementById("plot-reset");
  if (reset) {
    reset.addEventListener("click", function () {
      stopIntro();
      START.forEach(function (p, idx) { pts[idx].x = p[0]; pts[idx].y = p[1]; });
      update();
      announce();
    });
  }

  update();

  // Einmaliger Auftritt beim Laden – danach bleibt die Grafik ruhig.
  if (card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    card.classList.add("plot-intro");
    setTimeout(stopIntro, 2200);
  }
})();
