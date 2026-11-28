(() => {
  "use strict";

  const introEl = document.getElementById("rpm-intro");
  const flashEl = document.getElementById("intro-flash");
  const gaugeStage = document.getElementById("gauge-stage");
  const rpmNeedle =
    document.getElementById("rpm-needle") ||
    document.querySelector("[data-rpm-needle]");
  const rpmArc =
    document.getElementById("rpm-arc") ||
    document.getElementById("rpm-progress-arc");
  const rpmReadout =
    document.getElementById("rpm-readout") ||
    document.getElementById("rpm-number");
  const introWord =
    document.getElementById("intro-word") ||
    document.getElementById("ghost-slam-word");
  const dustLayer =
    document.getElementById("dust-layer") ||
    document.getElementById("slam-dust-layer");
  const scrollProgress = document.getElementById("scroll-progress");
  const toastBox = document.getElementById("toast-box");
  const videoModal = document.getElementById("video-modal");
  const modalIframe = document.getElementById("modal-iframe");
  const modalTitle = document.getElementById("modal-title");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const replayBtn = document.getElementById("replay-intro-btn");
  const skipBtn = document.getElementById("skip-intro-btn");

  const timers = [];
  let isIntroRunning = false;
  let statsAnimated = false;

  function schedule(fn, delay) {
    const id = window.setTimeout(fn, delay);
    timers.push(id);
    return id;
  }

  function clearIntroTimers() {
    while (timers.length > 0) {
      window.clearTimeout(timers.pop());
    }
  }

  function buildWordLetters(text) {
    if (!introWord) return;
    introWord.innerHTML = "";
    const chars = Array.from(text || "GHOST EGYPT");
    chars.forEach((ch, idx) => {
      const span = document.createElement("span");
      span.className = "intro-letter";
      span.style.setProperty("--i", idx);
      span.textContent = ch === " " ? "\u00A0" : ch;
      introWord.appendChild(span);
    });
  }

  function highlightGaugeNumbers(rpmValue) {
    const numNodes = document.querySelectorAll("[data-rpm]");
    numNodes.forEach((node) => {
      const targetRpm = Number(node.getAttribute("data-rpm")) || 0;
      node.classList.toggle("is-active", rpmValue >= targetRpm);
    });
  }

  function spawnDustAt(count = 14) {
    if (!dustLayer) return;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "dust-particle";
      const angle = Math.random() * Math.PI * 2;
      const dist = 35 + Math.random() * 110;
      dot.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      dot.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      dot.style.setProperty("--size", `${3 + Math.random() * 5}px`);
      dot.style.left = `${45 + (Math.random() * 10 - 5)}%`;
      dot.style.top = `${45 + (Math.random() * 10 - 5)}%`;
      dustLayer.appendChild(dot);
      window.setTimeout(() => dot.remove(), 900);
    }
  }

  function animateNeedle(fromRpm, toRpm, durationMs, onDone) {
    const maxRpm = 8000;
    const minAngle = -125;
    const maxAngle = 125;
    const arcTotalLen = 560;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / Math.max(1, durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentRpm = Math.round(fromRpm + (toRpm - fromRpm) * eased);
      const ratio = Math.max(0, Math.min(1, currentRpm / maxRpm));
      const angle = minAngle + (maxAngle - minAngle) * ratio;

      if (rpmNeedle) {
        rpmNeedle.style.transform = `rotate(${angle}deg)`;
      }
      if (rpmArc) {
        const dashOffset = arcTotalLen - arcTotalLen * ratio;
        rpmArc.style.strokeDashoffset = String(dashOffset);
      }
      if (rpmReadout) {
        rpmReadout.textContent = String(currentRpm);
      }
      highlightGaugeNumbers(currentRpm);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else if (typeof onDone === "function") {
        onDone();
      }
    }

    requestAnimationFrame(step);
  }

  function animateStatNumber(el, targetValue, durationMs = 900) {
    if (!el || Number.isNaN(targetValue)) return;
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(targetValue * eased);
      el.textContent = `${prefix}${val}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = `${prefix}${targetValue}${suffix}`;
      }
    }

    requestAnimationFrame(step);
  }

  function populateStats(force = false) {
    if (statsAnimated && !force) return;
    statsAnimated = true;

    const videoCards = document.querySelectorAll("[data-category], .video-card, .edit-card");
    const totalEdits = videoCards.length > 0 ? videoCards.length : 3;

    const statNodes = document.querySelectorAll("[data-target], [data-count], .stat-value, .stat-number");
    statNodes.forEach((node) => {
      const rawAttr =
        node.getAttribute("data-target") ||
        node.getAttribute("data-count") ||
        node.textContent.trim();
      const parsed = Number(String(rawAttr).replace(/[^\d.-]/g, ""));

      if (!Number.isNaN(parsed) && parsed > 0) {
        animateStatNumber(node, parsed, 950);
      } else {
        const cardText = (node.closest(".stat-card, .stat-item, div") || node).textContent || "";
        if (/fps|motion|smooth/i.test(cardText)) {
          animateStatNumber(node, 120, 950);
        } else if (/featured|edits|drops/i.test(cardText)) {
          animateStatNumber(node, totalEdits, 950);
        } else if (/channels|active/i.test(cardText)) {
          animateStatNumber(node, 2, 950);
        }
      }
    });
  }

  function finishIntro() {
    isIntroRunning = false;
    clearIntroTimers();

    if (flashEl) {
      flashEl.classList.add("is-active");
      window.setTimeout(() => flashEl.classList.remove("is-active"), 350);
    }

    if (introEl) {
      introEl.classList.add("is-done", "is-hidden");
      introEl.style.display = "none";
    }

    document.body.classList.remove("intro-locked");
    populateStats();
  }

  function runRpmIntro() {
    clearIntroTimers();
    isIntroRunning = true;

    if (!introEl) {
      finishIntro();
      return;
    }

    introEl.style.display = "";
    introEl.classList.remove("is-done", "is-hidden");
    document.body.classList.add("intro-locked");

    buildWordLetters(introWord ? introWord.dataset.word || "GHOST EGYPT" : "GHOST EGYPT");
    spawnDustAt(12);

    if (gaugeStage) {
      gaugeStage.classList.add("is-ready");
    }

    animateNeedle(900, 5200, 450, () => {
      schedule(() => {
        animateNeedle(5200, 2600, 260, () => {
          schedule(() => {
            animateNeedle(2600, 7800, 520, () => {
              spawnDustAt(20);
              if (introWord) {
                introWord.classList.add("is-visible");
              }
              schedule(finishIntro, 650);
            });
          }, 120);
        });
      }, 120);
    });

    schedule(finishIntro, 2600);
  }

  function showToast(message) {
    if (!toastBox || !message) return;
    toastBox.textContent = message;
    toastBox.classList.remove("hidden");
    toastBox.classList.add("is-visible");
    window.setTimeout(() => {
      toastBox.classList.remove("is-visible");
      window.setTimeout(() => toastBox.classList.add("hidden"), 250);
    }, 2400);
  }

  function closeVideoModal() {
    if (!videoModal) return;
    videoModal.classList.add("hidden");
    videoModal.classList.remove("is-open");
    if (modalIframe) {
      modalIframe.src = "";
    }
  }

  function openVideoModal(src, title) {
    if (!videoModal || !modalIframe) return;
    if (modalTitle) {
      modalTitle.textContent = title || "Preview";
    }
    modalIframe.src = src || "";
    videoModal.classList.remove("hidden");
    videoModal.classList.add("is-open");
  }

  function setupFilters() {
    const filterButtons = document.querySelectorAll("[data-filter]");
    const items = document.querySelectorAll("[data-category]");
    if (!filterButtons.length || !items.length) return;

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filterValue = btn.getAttribute("data-filter") || "all";
        filterButtons.forEach((b) => b.classList.remove("active", "is-active"));
        btn.classList.add("active", "is-active");

        items.forEach((item) => {
          const itemCat = item.getAttribute("data-category") || "all";
          const show = filterValue === "all" || itemCat === filterValue;
          item.style.display = show ? "" : "none";
        });
      });
    });
  }

  document.addEventListener("click", (e) => {
    const replayTrigger = e.target.closest("#replay-intro-btn, [data-replay-intro]");
    if (replayTrigger) {
      e.preventDefault();
      runRpmIntro();
      return;
    }

    const skipTrigger = e.target.closest("#skip-intro-btn, [data-skip-intro]");
    if (skipTrigger) {
      e.preventDefault();
      finishIntro();
      return;
    }

    const trigger = e.target.closest("[data-video-src]");
    if (trigger) {
      e.preventDefault();
      openVideoModal(
        trigger.getAttribute("data-video-src"),
        trigger.getAttribute("data-video-title")
      );
      return;
    }

    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      const textToCopy = copyBtn.getAttribute("data-copy") || "";
      if (textToCopy && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(textToCopy)
          .then(() => showToast("Copied!"))
          .catch(() => showToast("Ready to copy"));
      }
    }
  });

  if (replayBtn) {
    replayBtn.addEventListener("click", (e) => {
      e.preventDefault();
      runRpmIntro();
    });
  }

  if (skipBtn) {
    skipBtn.addEventListener("click", (e) => {
      e.preventDefault();
      finishIntro();
    });
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeVideoModal);
  }

  if (videoModal) {
    videoModal.addEventListener("click", (e) => {
      if (e.target === videoModal) {
        closeVideoModal();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeVideoModal();
    }
  });

  window.addEventListener("scroll", () => {
    if (!scrollProgress) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
    scrollProgress.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  });

  window.addEventListener("DOMContentLoaded", () => {
    setupFilters();
    runRpmIntro();
    schedule(() => {
      if (isIntroRunning) {
        finishIntro();
      }
      populateStats();
    }, 2800);
  });
})();
