(() => {
  "use strict";

  const introEl = document.getElementById("rpm-intro");
  const flashEl = document.getElementById("intro-flash");
  const gaugeStage = document.getElementById("gauge-stage");
  const rpmNeedle = document.getElementById("rpm-needle");
  const rpmArc = document.getElementById("rpm-arc");
  const rpmReadout = document.getElementById("rpm-readout");
  const introWord = document.getElementById("intro-word");
  const dustLayer = document.getElementById("dust-layer");
  const scrollProgress = document.getElementById("scroll-progress");
  const toastBox = document.getElementById("toast-box");
  const videoModal = document.getElementById("video-modal");
  const modalIframe = document.getElementById("modal-iframe");
  const modalTitle = document.getElementById("modal-title");
  const modalCloseBtn = document.getElementById("modal-close-btn");

  const timers = [];
  let isIntroFinished = false;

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
      if (rpmValue >= targetRpm) {
        node.classList.add("is-active");
      } else {
        node.classList.remove("is-active");
      }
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

  function finishIntro() {
    if (isIntroFinished) return;
    isIntroFinished = true;
    clearIntroTimers();

    if (flashEl) {
      flashEl.classList.add("is-active");
      window.setTimeout(() => flashEl.classList.remove("is-active"), 350);
    }

    if (introEl) {
      introEl.classList.add("is-done", "is-hidden");
      window.setTimeout(() => {
        introEl.style.display = "none";
      }, 450);
    }

    document.body.classList.remove("intro-locked");
  }

  function runRpmIntro() {
    if (!introEl) {
      finishIntro();
      return;
    }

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

    // أمان إضافي عشان الإنترو ما يفضلش معلق لو حصل أي تأخير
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

  document.addEventListener("click", (e) => {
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
        navigator.clipboard.writeText(textToCopy).then(() => {
          showToast("Copied!");
        }).catch(() => {
          showToast("Ready to copy");
        });
      }
    }
  });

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

  window.addEventListener("DOMContentLoaded", runRpmIntro);
})();
