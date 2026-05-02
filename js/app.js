/* ============================================
   VITAMIX — Scroll-Driven Landing Page
   Lenis + GSAP + ScrollTrigger + Canvas
   ============================================ */

(function () {
  "use strict";

  /* ---------- Constants ---------- */
  const FRAME_COUNT = 121;
  const FRAME_SPEED = 2.0;
  const IMAGE_SCALE = 0.88;
  const BG_COLOR = "#000000";

  /* ---------- DOM ---------- */
  const loader = document.getElementById("loader");
  const loaderBar = document.getElementById("loader-bar");
  const loaderPercent = document.getElementById("loader-percent");
  const heroSection = document.getElementById("hero");
  const canvasWrap = document.getElementById("canvas-wrap");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const darkOverlay = document.getElementById("dark-overlay");
  const scrollContainer = document.getElementById("scroll-container");
  const marqueeWrap = document.getElementById("marquee-wrap");

  /* ---------- State ---------- */
  const frames = new Array(FRAME_COUNT);
  let currentFrame = -1;
  let loadedCount = 0;
  let allLoaded = false;

  /* ---------- Canvas Sizing ---------- */
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvasWrap.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    ctx.scale(dpr, dpr);
    if (currentFrame >= 0) drawFrame(currentFrame);
  }

  window.addEventListener("resize", resizeCanvas);

  /* ---------- Frame Loading ---------- */
  function framePath(i) {
    return "frames/frame_" + String(i).padStart(4, "0") + ".webp";
  }

  function loadFrame(index) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        frames[index] = img;
        loadedCount++;
        const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
        loaderBar.style.width = pct + "%";
        loaderPercent.textContent = pct + "%";
        resolve();
      };
      img.onerror = () => {
        loadedCount++;
        resolve();
      };
      img.src = framePath(index + 1); // frames are 1-indexed
    });
  }

  async function preloadFrames() {
    // Phase 1: first 10 frames for quick first paint
    const phase1 = [];
    for (let i = 0; i < Math.min(10, FRAME_COUNT); i++) {
      phase1.push(loadFrame(i));
    }
    await Promise.all(phase1);

    // Draw first frame immediately
    resizeCanvas();
    drawFrame(0);
    currentFrame = 0;

    // Phase 2: remaining frames
    const phase2 = [];
    for (let i = 10; i < FRAME_COUNT; i++) {
      phase2.push(loadFrame(i));
    }
    await Promise.all(phase2);

    allLoaded = true;
    loader.classList.add("hidden");
    initAll();
  }

  /* ---------- Canvas Renderer ---------- */
  function drawFrame(index) {
    const img = frames[index];
    if (!img) return;

    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Padded cover mode
    const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);

    // Edge feathering for seamless blend
    const grad = 60;
    // Left edge
    const leftGrad = ctx.createLinearGradient(0, 0, grad, 0);
    leftGrad.addColorStop(0, BG_COLOR);
    leftGrad.addColorStop(1, "transparent");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, grad, ch);

    // Bottom edge
    const bottomGrad = ctx.createLinearGradient(0, ch - grad, 0, ch);
    bottomGrad.addColorStop(0, "transparent");
    bottomGrad.addColorStop(1, BG_COLOR);
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, ch - grad, cw, grad);

    // Top edge
    const topGrad = ctx.createLinearGradient(0, 0, 0, grad);
    topGrad.addColorStop(0, BG_COLOR);
    topGrad.addColorStop(1, "transparent");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, cw, grad);
  }

  /* ---------- Lenis Smooth Scroll ---------- */
  let lenis;
  function initLenis() {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Hero Animations ---------- */
  function initHero() {
    const words = heroSection.querySelectorAll(".hero-heading .word");
    const tagline = heroSection.querySelector(".hero-tagline");
    const label = heroSection.querySelector(".section-label");
    const scrollInd = heroSection.querySelector(".scroll-indicator");

    const tl = gsap.timeline({ delay: 0.3 });

    tl.to(label, { opacity: 1, duration: 0.6, ease: "power2.out" })
      .to(
        words,
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.15,
          ease: "power3.out",
        },
        "-=0.3"
      )
      .to(
        tagline,
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
        "-=0.4"
      )
      .to(
        scrollInd,
        { opacity: 1, duration: 0.6, ease: "power2.out" },
        "-=0.3"
      );
  }

  /* ---------- Hero → Canvas Transition (Circle Wipe) ---------- */
  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;

        // Hero fades out quickly
        const heroOpacity = Math.max(0, 1 - p * 15);
        heroSection.style.opacity = heroOpacity;
        heroSection.style.pointerEvents = heroOpacity > 0.1 ? "auto" : "none";

        // Canvas circle-wipe reveal
        const wipeStart = 0.005;
        const wipeEnd = 0.07;
        const wipeProgress = Math.min(
          1,
          Math.max(0, (p - wipeStart) / (wipeEnd - wipeStart))
        );
        const radius = wipeProgress * 80;
        canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
      },
    });
  }

  /* ---------- Frame-to-Scroll Binding ---------- */
  function initFrameScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
        const index = Math.min(
          Math.floor(accelerated * FRAME_COUNT),
          FRAME_COUNT - 1
        );
        if (index !== currentFrame) {
          currentFrame = index;
          requestAnimationFrame(() => drawFrame(currentFrame));
        }
      },
    });
  }

  /* ---------- Section Positioning & Animation ---------- */
  function positionSections() {
    const containerHeight = scrollContainer.offsetHeight;
    const vh = window.innerHeight;

    document.querySelectorAll(".scroll-section").forEach((section) => {
      const enter = parseFloat(section.dataset.enter) / 100;
      const leave = parseFloat(section.dataset.leave) / 100;
      const mid = (enter + leave) / 2;
      const topPx = mid * containerHeight - vh / 2;
      section.style.top = topPx + "px";
      section.style.height = vh + "px";
    });
  }

  function initSectionAnimations() {
    document.querySelectorAll(".scroll-section").forEach((section) => {
      const type = section.dataset.animation;
      const persist = section.dataset.persist === "true";
      const enter = parseFloat(section.dataset.enter) / 100;
      const leave = parseFloat(section.dataset.leave) / 100;
      const fadeRange = 0.03;

      const children = section.querySelectorAll(
        ".section-label, .section-heading, .section-body, .section-note, .cta-button, .stat"
      );

      // Build entrance timeline
      const tl = gsap.timeline({ paused: true });

      switch (type) {
        case "fade-up":
          tl.from(children, {
            y: 50,
            opacity: 0,
            stagger: 0.12,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "slide-left":
          tl.from(children, {
            x: -80,
            opacity: 0,
            stagger: 0.14,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "slide-right":
          tl.from(children, {
            x: 80,
            opacity: 0,
            stagger: 0.14,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "scale-up":
          tl.from(children, {
            scale: 0.85,
            opacity: 0,
            stagger: 0.12,
            duration: 1.0,
            ease: "power2.out",
          });
          break;
        case "rotate-in":
          tl.from(children, {
            y: 40,
            rotation: 3,
            opacity: 0,
            stagger: 0.1,
            duration: 0.9,
            ease: "power3.out",
          });
          break;
        case "stagger-up":
          tl.from(children, {
            y: 60,
            opacity: 0,
            stagger: 0.15,
            duration: 0.8,
            ease: "power3.out",
          });
          break;
        case "clip-reveal":
          tl.from(children, {
            clipPath: "inset(100% 0 0 0)",
            opacity: 0,
            stagger: 0.15,
            duration: 1.2,
            ease: "power4.inOut",
          });
          break;
      }

      let isPlayed = false;
      let isPersisted = false;

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: false,
        onUpdate: (self) => {
          const p = self.progress;
          const inRange = p >= enter - fadeRange && p <= leave + fadeRange;
          const pastLeave = p > leave + fadeRange;

          if (inRange) {
            section.classList.add("visible");
            if (!isPlayed) {
              tl.play();
              isPlayed = true;
            }
          } else if (pastLeave && persist) {
            section.classList.add("visible");
            isPersisted = true;
          } else if (!isPersisted) {
            section.classList.remove("visible");
            if (isPlayed && !persist) {
              tl.reverse();
              isPlayed = false;
            }
          }
        },
      });
    });
  }

  /* ---------- Counter Animations ---------- */
  function initCounters() {
    document.querySelectorAll(".stat-number").forEach((el) => {
      const target = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0");

      const trigger = el.closest(".scroll-section");
      const enter = parseFloat(trigger.dataset.enter) / 100;

      ScrollTrigger.create({
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          const p = self.progress;
          if (p >= enter && p <= enter + 0.12) {
            const localProgress = Math.min(
              1,
              (p - enter) / 0.1
            );
            const eased =
              localProgress < 1
                ? 1 - Math.pow(2, -10 * localProgress)
                : 1;
            const current = target * eased;
            el.textContent =
              decimals > 0 ? current.toFixed(decimals) : Math.round(current);
          } else if (p < enter) {
            el.textContent = decimals > 0 ? (0).toFixed(decimals) : "0";
          }
        },
      });
    });
  }

  /* ---------- Dark Overlay ---------- */
  function initDarkOverlay() {
    // Covers stats section: enter 60%, leave 74%
    const enter = 0.6;
    const leave = 0.74;
    const fadeRange = 0.04;

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;

        if (p >= enter - fadeRange && p <= enter) {
          opacity = (p - (enter - fadeRange)) / fadeRange * 0.85;
        } else if (p > enter && p < leave) {
          opacity = 0.85;
        } else if (p >= leave && p <= leave + fadeRange) {
          opacity = 0.85 * (1 - (p - leave) / fadeRange);
        }

        darkOverlay.style.opacity = opacity;
      },
    });
  }

  /* ---------- Marquee ---------- */
  function initMarquee() {
    const marqueeText = marqueeWrap.querySelector(".marquee-text");
    const speed = parseFloat(marqueeWrap.dataset.scrollSpeed) || -30;

    // Marquee visible BEFORE stats, fades out before stats enter
    const showStart = 0.42;
    const showEnd = 0.57;
    const fadeRange = 0.04;

    gsap.to(marqueeText, {
      xPercent: speed,
      ease: "none",
      scrollTrigger: {
        trigger: scrollContainer,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
      },
    });

    ScrollTrigger.create({
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        let opacity = 0;

        if (p >= showStart - fadeRange && p <= showStart) {
          opacity = (p - (showStart - fadeRange)) / fadeRange;
        } else if (p > showStart && p < showEnd) {
          opacity = 1;
        } else if (p >= showEnd && p <= showEnd + fadeRange) {
          opacity = 1 - (p - showEnd) / fadeRange;
        }

        marqueeWrap.style.opacity = opacity;
      },
    });
  }

  /* ---------- Init Everything ---------- */
  function initAll() {
    initLenis();
    resizeCanvas();
    drawFrame(0);
    initHero();
    initHeroTransition();
    initFrameScroll();
    positionSections();
    initSectionAnimations();
    initCounters();
    initDarkOverlay();
    initMarquee();

    // Recalculate on resize
    window.addEventListener("resize", () => {
      positionSections();
      ScrollTrigger.refresh();
    });
  }

  /* ---------- Start ---------- */
  preloadFrames();
})();
