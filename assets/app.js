// Capital Bulls — site behaviour
(function () {
  "use strict";

  // Logo (embedded as data so the whole site pushes as text files)
  if (window.CB_LOGO) {
    document.querySelectorAll("img[data-logo]").forEach(function (img) { img.src = window.CB_LOGO; });
    document.querySelectorAll("link[data-logo-favicon]").forEach(function (l) { l.href = window.CB_LOGO; });
  }

  // Copy buttons
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-copy");
      function done() { b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = "Copy"; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(done).catch(done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        ta.remove(); done();
      }
    });
  });

  // Guide tabs (home page)
  var tabs = document.querySelectorAll(".tab[data-panel]");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.classList.remove("active"); });
      tab.classList.add("active");
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.remove("active"); });
      var panel = document.getElementById(tab.getAttribute("data-panel"));
      if (panel) panel.classList.add("active");
    });
  });

  // Reveal on scroll
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el) {
    if (io) io.observe(el); else el.classList.add("in");
  });

  // Animated gold chart line in hero
  var canvas = document.getElementById("chart");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d"), pts = [], t = 0;
    function resize() { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; }
    resize(); window.addEventListener("resize", resize);
    for (var i = 0; i < 90; i++) pts.push(0.55 + Math.sin(i / 9) * 0.12 + (Math.random() - 0.5) * 0.08);
    (function draw() {
      t += 0.008;
      if (Math.random() < 0.25) { pts.shift(); pts.push(Math.max(0.18, Math.min(0.85, pts[pts.length - 1] + (Math.random() - 0.54) * 0.07))); }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(43,255,125,0.10)"; ctx.lineWidth = 1;
      for (var gy = 0; gy < canvas.height; gy += 56) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke(); }
      var grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
      grad.addColorStop(0, "rgba(43,255,125,0.15)"); grad.addColorStop(1, "rgba(255,213,74,0.8)");
      ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.beginPath();
      pts.forEach(function (p, i) {
        var x = (i / (pts.length - 1)) * canvas.width, y = p * canvas.height;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      var lx = canvas.width, ly = pts[pts.length - 1] * canvas.height;
      ctx.fillStyle = "#ffd54a"; ctx.beginPath(); ctx.arc(lx - 4, ly, 4 + Math.sin(t * 6) * 1.4, 0, Math.PI * 2); ctx.fill();
      requestAnimationFrame(draw);
    })();
  }

  // Trade screenshots (data chunks load on demand)
  window.CB_TRADES = window.CB_TRADES || [];
  var TOTAL_CHUNKS = window.CB_TOTAL_CHUNKS || 1;
  var loadedChunks = 1, loading = false;

  function loadChunk(n, cb) {
    if (n > TOTAL_CHUNKS) { cb(false); return; }
    if (loading) return;
    loading = true;
    var s = document.createElement("script");
    s.src = "assets/trades-data-" + n + ".js";
    s.onload = function () { loading = false; loadedChunks = n; cb(true); };
    s.onerror = function () { loading = false; cb(false); };
    document.body.appendChild(s);
  }

  // Home page proof strip: first 8 screenshots
  var proof = document.getElementById("proofGrid");
  if (proof) {
    window.CB_TRADES.slice(0, 8).forEach(function (tr) {
      var a = document.createElement("a");
      a.href = "trades.html";
      a.innerHTML = '<img loading="lazy" alt="Capital Bulls gold trade screenshot — ' + tr.label + '">';
      a.querySelector("img").src = tr.src;
      proof.appendChild(a);
    });
  }

  // Trade history gallery
  var gallery = document.getElementById("gallery");
  if (gallery) {
    var PAGE = 12, shown = 0, filter = "all";
    var btn = document.getElementById("loadMore");
    var count = document.getElementById("count");
    var lb = document.getElementById("lightbox"), lbImg = document.getElementById("lbImg");

    function filtered() {
      return window.CB_TRADES.filter(function (tr) { return filter === "all" || tr.month === filter; });
    }
    function render() {
      var list = filtered();
      gallery.innerHTML = "";
      list.slice(0, shown).forEach(function (tr) {
        var fig = document.createElement("figure");
        fig.className = "shot";
        fig.innerHTML = '<img loading="lazy" alt="Capital Bulls XAUUSD trade screenshot — ' + tr.label + '"><figcaption>🥇 XAUUSD • ' + tr.label + "</figcaption>";
        fig.querySelector("img").src = tr.src;
        fig.addEventListener("click", function () { lbImg.src = tr.src; lb.classList.add("open"); });
        gallery.appendChild(fig);
      });
      var total = window.CB_TOTAL_TRADES || list.length;
      count.textContent = "Showing " + Math.min(shown, list.length) + " of " + (filter === "all" ? total : list.length) + " screenshots";
      var moreInMemory = shown < list.length;
      var moreChunks = loadedChunks < TOTAL_CHUNKS;
      btn.style.display = (moreInMemory || (filter === "all" && moreChunks)) ? "" : "none";
    }
    function showMore() {
      var list = filtered();
      if (shown + PAGE <= list.length || loadedChunks >= TOTAL_CHUNKS) {
        shown += PAGE; render();
      } else {
        btn.textContent = "Loading…";
        loadChunk(loadedChunks + 1, function () {
          btn.textContent = "Load More Screenshots";
          shown += PAGE; render();
        });
      }
    }
    btn.addEventListener("click", showMore);

    document.querySelectorAll(".tab[data-filter]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        document.querySelectorAll(".tab[data-filter]").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        filter = tab.getAttribute("data-filter");
        shown = PAGE;
        if (filter !== "all") {
          // Month filters need every chunk loaded to be complete
          (function loadAll() {
            if (loadedChunks < TOTAL_CHUNKS) loadChunk(loadedChunks + 1, loadAll);
            else render();
          })();
        }
        render();
      });
    });

    document.getElementById("lbClose").addEventListener("click", function () { lb.classList.remove("open"); lbImg.src = ""; });
    lb.addEventListener("click", function (e) { if (e.target === lb) { lb.classList.remove("open"); lbImg.src = ""; } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { lb.classList.remove("open"); lbImg.src = ""; } });

    shown = PAGE;
    render();
  }
})();
