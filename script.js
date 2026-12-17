// ARC — interactions
(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Year */
  document.getElementById("year").textContent = new Date().getFullYear();

  const nav = document.querySelector(".nav");

  /* Mobile menu */
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    links.classList.toggle("open", !open);
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      links.classList.remove("open");
    })
  );

  /* Active nav link by section in view */
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));
  const setActive = () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => { if (s && s.offsetTop <= y) current = s; });
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current.id));
  };
  setActive();
  window.addEventListener("scroll", setActive, { passive: true });

  /* Reveal on scroll (staggered) */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
        const i = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
        el.classList.add("in");
        el.addEventListener("transitionend", () => (el.style.transitionDelay = ""), { once: true });
        io.unobserve(el);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* Nav flips to dark glass while it sits over a black band */
  const darkZones = [...document.querySelectorAll(".dark-band, .footer")];
  const navOnDark = () => {
    const mid = nav.getBoundingClientRect().top + nav.offsetHeight / 2;
    const over = darkZones.some((z) => {
      const r = z.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
    nav.classList.toggle("on-dark", over);
  };
  navOnDark();
  window.addEventListener("scroll", navOnDark, { passive: true });
  window.addEventListener("resize", navOnDark);

  /* Glass sheen follows the cursor */
  document.querySelectorAll(".glass").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* Subtle 3D tilt on cards */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach((el) => {
      const max = el.classList.contains("float-card") ? 10 : 6;
      el.addEventListener("pointermove", (e) => {
        if (el.classList.contains("reveal") && !el.classList.contains("in")) return;
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = "transform 0.15s ease-out";
        el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transition = "";
        el.style.transform = "";
      });
    });
  }

  /* Jelly motion, driven by spring physics.
     The leading edge springs ahead, the trailing edge follows a little softer, so the pill
     stretches smoothly, thins as it stretches, and settles with one gentle overshoot. */
  const springPath = (from, to, k, c, frames, ms) => {
    const out = [], steps = 8, dt = ms / 1000 / frames / steps;
    let x = from, v = 0;
    for (let i = 0; i <= frames; i++) {
      out.push(x);
      for (let j = 0; j < steps; j++) { v += (-k * (x - to) - c * v) * dt; x += v * dt; }
    }
    out[frames] = to;
    return out;
  };
  const jellyMove = (el, x, w, instant) => {
    const fx = parseFloat(el.dataset.x), fw = parseFloat(el.dataset.w);
    el.dataset.x = x; el.dataset.w = w;
    el.style.width = `${w}px`;
    el.style.transform = `translateX(${x}px)`;
    if (instant || reduceMotion || Number.isNaN(fx) || (fx === x && fw === w)) return;
    const right = x > fx, n = 72, ms = 950;
    const lead = { k: 210, c: 19 }, trail = { k: 120, c: 16 };
    const L = springPath(fx, x, (right ? trail : lead).k, (right ? trail : lead).c, n, ms);
    const R = springPath(fx + fw, x + w, (right ? lead : trail).k, (right ? lead : trail).c, n, ms);
    const frames = L.map((l, i) => {
      const width = Math.max(8, R[i] - l);
      const rest = fw + (w - fw) * Math.min(1, i / (n * 0.5));
      const sy = Math.min(1.04, Math.max(0.9, 1 - ((width - rest) / rest) * 0.16));
      return { transform: `translateX(${l.toFixed(2)}px) scaleY(${sy.toFixed(3)})`, width: `${width.toFixed(2)}px` };
    });
    frames[n] = { transform: `translateX(${x}px) scaleY(1)`, width: `${w}px` };
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(frames, { duration: ms, easing: "linear" });
  };

  /* Squish on press for buttons and pills */
  if (!reduceMotion) {
    document.querySelectorAll(".btn, .tab, .nav-links a, .nav-toggle, .notify, .icon-btn").forEach((el) =>
      el.addEventListener("pointerdown", () => {
        el.animate(
          [
            { transform: "scale(1, 1)" },
            { transform: "scale(1.045, 0.95)", offset: 0.28 },
            { transform: "scale(0.985, 1.015)", offset: 0.6 },
            { transform: "scale(1.005, 0.997)", offset: 0.82 },
            { transform: "scale(1, 1)" },
          ],
          { duration: 700, easing: "cubic-bezier(0.25, 0.8, 0.35, 1)" }
        );
      })
    );
  }

  /* Tutoring tabs with a jelly indicator */
  const tabs = [...document.querySelectorAll(".tab")];
  const indicator = document.querySelector(".tab-indicator");
  const moveIndicator = (tab, instant) => jellyMove(indicator, tab.offsetLeft - 6, tab.offsetWidth, instant);
  const activate = (tab) => {
    if (tab.classList.contains("active")) return;
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
      const panel = document.getElementById(t.getAttribute("aria-controls"));
      panel.hidden = !on;
      panel.classList.toggle("active", on);
      if (on && !reduceMotion) {
        [panel.querySelector(".tutor-hero"), ...panel.querySelectorAll(".mini")].forEach((el, i) =>
          el.animate(
            [
              { opacity: 0, transform: "translateY(16px) scale(0.97, 0.95)" },
              { opacity: 1, transform: "translateY(-2px) scale(1.006, 1.012)", offset: 0.6 },
              { opacity: 1, transform: "none" },
            ],
            { duration: 820, delay: i * 60, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
          )
        );
      }
    });
    moveIndicator(tab);
  };
  tabs.forEach((t) => t.addEventListener("click", () => activate(t)));
  const syncIndicator = () => moveIndicator(document.querySelector(".tab.active"), true);
  window.addEventListener("resize", syncIndicator);
  document.fonts?.ready.then(syncIndicator);
  syncIndicator();

  /* Menu bar: a jelly pill follows the section you're in */
  const navPill = document.querySelector(".nav-pill");
  const placePill = (instant) => {
    const a = navLinks.find((l) => l.classList.contains("active"));
    if (!a || !navPill || !navPill.offsetParent) return;
    const x = a.getBoundingClientRect().left - links.getBoundingClientRect().left;
    jellyMove(navPill, x, a.offsetWidth, instant);
  };
  let lastActive = null;
  const followActive = () => {
    const a = navLinks.find((l) => l.classList.contains("active"));
    if (a !== lastActive) { placePill(lastActive === null); lastActive = a; }
  };
  followActive();
  window.addEventListener("scroll", followActive, { passive: true });
  window.addEventListener("resize", () => placePill(true));
  document.fonts?.ready.then(() => placePill(true));

  /* "Notify me" buttons */
  const toast = document.querySelector(".toast");
  let toastTimer;
  document.querySelectorAll(".notify").forEach((btn) =>
    btn.addEventListener("click", () => {
      const name = btn.closest(".soon").querySelector("h4").textContent;
      btn.classList.add("done");
      btn.textContent = "We'll let you know";
      toast.textContent = `${name}: we'll let you know when it opens.`;
      toast.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
    })
  );
})();

// WhatsApp group link not set yet: avoid jumping to top
document.querySelectorAll("[data-wa-group]").forEach((a) => {
  a.addEventListener("click", (e) => {
    if (a.getAttribute("href") === "#") {
      e.preventDefault();
      const t = document.querySelector(".toast");
      if (t) { t.textContent = "The group link will be added soon."; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2600); }
    }
  });
});

// QR popover: hover on desktop, tap to toggle on touch
document.querySelectorAll(".qr-wrap").forEach((w) => {
  const btn = w.querySelector(".qr-btn");
  btn.addEventListener("click", (e) => { e.stopPropagation(); w.classList.toggle("open"); });
  document.addEventListener("click", (e) => { if (!w.contains(e.target)) w.classList.remove("open"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { w.classList.remove("open"); btn.blur(); } });
});
