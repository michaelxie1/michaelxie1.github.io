(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.querySelector(".theme-toggle");

  function currentTheme() {
    var set = root.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
  });

  /* ---------- Nav: border on scroll, progress bar, active link ---------- */
  var nav = document.querySelector(".nav");
  var progress = document.querySelector(".scroll-progress");

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 8);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var navLinks = document.querySelectorAll(".nav-links a");
  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            link.classList.toggle("is-current", link.getAttribute("href") === "#" + entry.target.id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main section[id]").forEach(function (s) {
      sectionObserver.observe(s);
    });
  }

  /* ---------- Scroll reveal (staggered) ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    // Stagger siblings that share a parent
    var groups = new Map();
    reveals.forEach(function (el) {
      var list = groups.get(el.parentElement) || [];
      list.push(el);
      groups.set(el.parentElement, list);
    });
    groups.forEach(function (list) {
      list.forEach(function (el, i) {
        el.style.setProperty("--delay", Math.min(i * 90, 360) + "ms");
      });
    });

    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ---------- Typing effect in the headline ---------- */
  var typed = document.querySelector(".typed");
  var phrases = ["Python & SQL", "Power BI", "NYC Open Data", "AI tools", "Chrome extensions"];

  if (typed && !reduceMotion) {
    var p = 0;
    var c = phrases[0].length;
    var deleting = true;

    var tick = function () {
      var word = phrases[p];
      typed.textContent = word.slice(0, c);
      var delay = deleting ? 45 : 85;

      if (deleting) {
        c--;
        if (c < 0) {
          deleting = false;
          p = (p + 1) % phrases.length;
          c = 0;
          delay = 300;
        }
      } else {
        c++;
        if (c > phrases[p].length) {
          deleting = true;
          c = phrases[p].length;
          delay = 2200;
        }
      }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2600);
  }

  /* ---------- Project filters ---------- */
  var chips = document.querySelectorAll(".chip");
  var cards = document.querySelectorAll(".card");
  var emptyNote = document.querySelector(".empty-note");

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var filter = chip.getAttribute("data-filter");
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });

      var shown = 0;
      cards.forEach(function (card) {
        var tags = card.getAttribute("data-tags").split(" ");
        var match = filter === "all" || tags.indexOf(filter) !== -1;
        card.classList.toggle("is-hidden", !match);
        if (match) {
          shown++;
          card.classList.add("is-visible");
          if (!reduceMotion && card.animate) {
            card.animate(
              [
                { opacity: 0, transform: "translateY(12px) scale(0.98)" },
                { opacity: 1, transform: "none" }
              ],
              { duration: 350, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }
            );
          }
        }
      });
      emptyNote.hidden = shown !== 0;
    });
  });

  /* ---------- Card tilt on hover ---------- */
  if (finePointer && !reduceMotion) {
    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.removeProperty("--ry");
        card.style.removeProperty("--rx");
      });
    });
  }

  /* ---------- Copy email ---------- */
  var copyBtn = document.querySelector(".copy-btn");
  if (copyBtn) {
    var label = copyBtn.querySelector(".copy-label");
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy");
      var done = function () {
        copyBtn.classList.add("is-copied");
        label.textContent = "Copied!";
        setTimeout(function () {
          copyBtn.classList.remove("is-copied");
          label.textContent = "Copy";
        }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* ---------- Footer year ---------- */
  var year = document.querySelector(".year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Hero "data points" canvas ---------- */
  var canvas = document.querySelector(".hero-canvas");
  if (canvas && canvas.getContext && !reduceMotion) {
    var ctx = canvas.getContext("2d");
    var hero = canvas.parentElement;
    var points = [];
    var mouse = { x: -9999, y: -9999 };
    var w = 0;
    var h = 0;
    var dpr = 1;
    var running = false;
    var rgb = "37, 99, 235";

    var readColor = function () {
      var v = getComputedStyle(root).getPropertyValue("--dot").trim();
      if (v) rgb = v;
    };

    var resize = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(70, (w * h) / 14000));
      points = [];
      for (var i = 0; i < count; i++) {
        points.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.6 + 1
        });
      }
    };

    var draw = function () {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      var linkDist = 120;

      for (var i = 0; i < points.length; i++) {
        var a = points[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        // Gently pull points toward the cursor
        var mdx = mouse.x - a.x;
        var mdy = mouse.y - a.y;
        var md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 160) {
          a.x += mdx * 0.012;
          a.y += mdy * 0.012;
        }

        for (var j = i + 1; j < points.length; j++) {
          var b = points[j];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < linkDist) {
            ctx.strokeStyle = "rgba(" + rgb + "," + (0.22 * (1 - d / linkDist)).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = "rgba(" + rgb + "," + (md < 160 ? 0.9 : 0.5) + ")";
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };

    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    hero.addEventListener("pointerleave", function () {
      mouse.x = -9999;
      mouse.y = -9999;
    });

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });

    // Re-read the dot color when the theme changes
    new MutationObserver(readColor).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readColor);

    // Only animate while the hero is on screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var visible = entries[0].isIntersecting;
        if (visible && !running) {
          running = true;
          requestAnimationFrame(draw);
        } else if (!visible) {
          running = false;
        }
      }).observe(hero);
    } else {
      running = true;
      requestAnimationFrame(draw);
    }

    readColor();
    resize();
  }
})();
