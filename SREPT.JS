document.addEventListener("DOMContentLoaded", () => {
    const introScreen = document.getElementById("rpm-intro");
    const cameraRig = document.getElementById("camera-rig");
    const introFlash = document.getElementById("intro-flash");
    const gaugeStage = document.getElementById("gauge-stage");
    const exhaustBurst = document.getElementById("exhaust-burst");
    const cloudLayer = document.getElementById("cloud-layer");
    const egyptReveal = document.getElementById("egypt-reveal");
    const slamWordBox = document.getElementById("slam-word-box");
    const ghostSlamWord = document.getElementById("ghost-slam-word");
    const egyptSlamWord = document.getElementById("egypt-slam-word");
    const slamDustLayer = document.getElementById("slam-dust-layer");
    const rpmNeedle = document.getElementById("rpm-needle");
    const rpmArc = document.getElementById("rpm-progress-arc");
    const rpmNumber = document.getElementById("rpm-number");
    const rpmTicks = document.getElementById("rpm-ticks");
    const skipIntroBtn = document.getElementById("skip-intro-btn");
    const replayIntroBtn = document.getElementById("replay-intro-btn");

    let introTimers = [];
    let introRaf = null;
    const tickLabels = [];

    function buildWordLetters(container, word) {
        if (!container) return [];
        container.innerHTML = "";
        return word.split("").map((ch) => {
            const span = document.createElement("span");
            span.className = "slam-char";
            span.textContent = ch;
            container.appendChild(span);
            return span;
        });
    }

    const ghostChars = buildWordLetters(ghostSlamWord, "GHOST");
    const egyptChars = buildWordLetters(egyptSlamWord, "EGYPT");
    const allSlamChars = [...ghostChars, ...egyptChars];

    if (rpmTicks) {
        const cx = 180;
        const cy = 195;

        for (let i = 0; i <= 8; i++) {
            const angle = (-130 + (i / 8) * 260) * (Math.PI / 180);
            const rOuter = 136;
            const rInner = 124;
            const rLabel = 156;

            const x1 = cx + rInner * Math.sin(angle);
            const y1 = cy - rInner * Math.cos(angle);
            const x2 = cx + rOuter * Math.sin(angle);
            const y2 = cy - rOuter * Math.cos(angle);

            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", x1.toFixed(1));
            line.setAttribute("y1", y1.toFixed(1));
            line.setAttribute("x2", x2.toFixed(1));
            line.setAttribute("y2", y2.toFixed(1));
            line.setAttribute("stroke", i >= 7 ? "#ef4444" : "#ffb703");
            line.setAttribute("stroke-width", "3");
            line.setAttribute("stroke-linecap", "round");
            rpmTicks.appendChild(line);

            const lx = cx + rLabel * Math.sin(angle);
            const ly = cy - rLabel * Math.cos(angle) + 5;

            const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
            label.setAttribute("x", lx.toFixed(1));
            label.setAttribute("y", ly.toFixed(1));
            label.setAttribute("text-anchor", "middle");
            label.setAttribute("fill", i >= 7 ? "#ff5252" : "#b8a89e");
            label.setAttribute("font-family", "JetBrains Mono, monospace");
            label.setAttribute("font-size", "14");
            label.setAttribute("font-weight", "700");
            label.textContent = String(i);
            rpmTicks.appendChild(label);
            tickLabels.push(label);
        }
    }

    function highlightGaugeNumbers(ratio) {
        const currentMark = ratio * 8;
        tickLabels.forEach((lbl, idx) => {
            const active = idx <= currentMark + 0.15;
            if (idx >= 7) {
                lbl.setAttribute("fill", active ? "#ff3b30" : "#8f342d");
            } else {
                lbl.setAttribute("fill", active ? "#ffb703" : "#7e7068");
            }
        });
    }

    function spawnDustAt(el) {
        if (!slamDustLayer || !slamWordBox || !el) return;
        const boxRect = slamWordBox.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const baseX = elRect.left - boxRect.left + elRect.width / 2;
        const baseY = elRect.bottom - boxRect.top - 4;

        for (let i = 0; i < 6; i++) {
            const puff = document.createElement("span");
            puff.className = "dust-puff";
            const spreadX = (Math.random() - 0.5) * 90;
            const liftY = -10 - Math.random() * 26;
            puff.style.left = `${baseX.toFixed(1)}px`;
            puff.style.top = `${baseY.toFixed(1)}px`;
            puff.style.setProperty("--dx", `${spreadX.toFixed(1)}px`);
            puff.style.setProperty("--dy", `${liftY.toFixed(1)}px`);
            slamDustLayer.appendChild(puff);

            setTimeout(() => {
                puff.remove();
            }, 600);
        }

        slamWordBox.classList.remove("ground-hit");
        void slamWordBox.offsetWidth;
        slamWordBox.classList.add("ground-hit");
    }

    function playRevAudio() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(55, now);
            osc.frequency.exponentialRampToValueAtTime(220, now + 1.55);
            osc.frequency.exponentialRampToValueAtTime(160, now + 2.0);
            osc.frequency.exponentialRampToValueAtTime(350, now + 3.25);

            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 3.35);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 3.4);
        } catch (err) {
            // Audio blocked until user gesture
        }
    }

    function clearIntroTimers() {
        introTimers.forEach((t) => clearTimeout(t));
        introTimers = [];
        if (introRaf) {
            cancelAnimationFrame(introRaf);
            introRaf = null;
        }
    }

    function finishIntro() {
        clearIntroTimers();
        if (!introScreen) return;
        if (cameraRig) {
            cameraRig.classList.remove("cam-tilt-left");
            cameraRig.classList.add("cam-center");
        }
        introScreen.classList.add("fade-out");
        document.body.classList.remove("intro-active");
    }

    function runRpmIntro() {
        if (!introScreen) return;
        clearIntroTimers();

        document.body.classList.add("intro-active");
        introScreen.classList.remove("hidden", "fade-out", "shake");
        if (cameraRig) {
            cameraRig.classList.remove("cam-tilt-left", "cam-center");
        }
        if (introFlash) introFlash.classList.remove("bang");
        if (exhaustBurst) exhaustBurst.classList.remove("active");
        if (cloudLayer) {
            cloudLayer.classList.add("hidden");
            cloudLayer.classList.remove("sweep");
        }
        if (gaugeStage) gaugeStage.classList.remove("hidden");
        if (egyptReveal) egyptReveal.classList.add("hidden");
        if (slamDustLayer) slamDustLayer.innerHTML = "";

        allSlamChars.forEach((ch) => {
            ch.classList.remove("planted");
        });
        highlightGaugeNumbers(0);

        playRevAudio();

        const revDuration = 3250;
        const startTime = performance.now();

        function animateNeedle(now) {
            const elapsed = now - startTime;
            const t = Math.min(1, elapsed / revDuration);

            let ratio = 0;
            if (t < 0.54) {
                const p = t / 0.54;
                ratio = 0.625 * (1 - Math.pow(1 - p, 1.65));
            } else if (t < 0.68) {
                const p = (t - 0.54) / 0.14;
                ratio = 0.625 - 0.14 * Math.sin(p * Math.PI);
            } else {
                const p = (t - 0.68) / 0.32;
                ratio = 0.625 + 0.375 * (1 - Math.pow(1 - p, 1.5));
            }

            const bounce = t > 0.9 ? Math.sin(elapsed * 0.08) * 0.02 : 0;
            ratio = Math.min(1, Math.max(0, ratio + bounce));

            const deg = -130 + ratio * 260;
            const dashOffset = 515 - ratio * 515;
            const rpmVal = Math.round(ratio * 8000);

            if (rpmNeedle) rpmNeedle.style.transform = `rotate(${deg.toFixed(1)}deg)`;
            if (rpmArc) rpmArc.style.strokeDashoffset = dashOffset.toFixed(1);
            if (rpmNumber) rpmNumber.textContent = rpmVal.toLocaleString("en-US");
            highlightGaugeNumbers(ratio);

            if (t < 1) {
                introRaf = requestAnimationFrame(animateNeedle);
            }
        }

        introRaf = requestAnimationFrame(animateNeedle);

        introTimers.push(
            setTimeout(() => {
                introScreen.classList.add("shake");
                if (introFlash) introFlash.classList.add("bang");
                if (exhaustBurst) exhaustBurst.classList.add("active");
            }, 3180)
        );

        introTimers.push(
            setTimeout(() => {
                if (exhaustBurst) {
                    exhaustBurst.classList.remove("active");
                    void exhaustBurst.offsetWidth;
                    exhaustBurst.classList.add("active");
                }
                if (cameraRig) {
                    cameraRig.classList.add("cam-tilt-left");
                }
                if (cloudLayer) {
                    cloudLayer.classList.remove("hidden");
                    void cloudLayer.offsetWidth;
                    cloudLayer.classList.add("sweep");
                }
            }, 3620)
        );

        introTimers.push(
            setTimeout(() => {
                if (gaugeStage) gaugeStage.classList.add("hidden");
                if (egyptReveal) egyptReveal.classList.remove("hidden");

                allSlamChars.forEach((charEl, idx) => {
                    const dropDelay = idx * 145;
                    introTimers.push(
                        setTimeout(() => {
                            charEl.classList.add("planted");
                            spawnDustAt(charEl);
                        }, dropDelay)
                    );
                });
            }, 4200)
        );

        introTimers.push(
            setTimeout(() => {
                if (cameraRig) {
                    cameraRig.classList.remove("cam-tilt-left");
                    cameraRig.classList.add("cam-center");
                }
            }, 5950)
        );

        introTimers.push(
            setTimeout(() => {
                finishIntro();
            }, 6750)
        );
    }

    if (skipIntroBtn) {
        skipIntroBtn.addEventListener("click", finishIntro);
    }

    if (replayIntroBtn) {
        replayIntroBtn.addEventListener("click", runRpmIntro);
    }

    runRpmIntro();

    const progressBar = document.getElementById("scroll-progress");
    window.addEventListener("scroll", () => {
        if (!progressBar) return;
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        progressBar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    });

    document.querySelectorAll(".counter").forEach((el) => {
        const target = Number(el.getAttribute("data-target")) || 0;
        let current = 0;
        const step = Math.max(1, Math.ceil(target / 30));
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                el.textContent = String(target);
                clearInterval(timer);
            } else {
                el.textContent = String(current);
            }
        }, 30);
    });

    const toastBox = document.getElementById("toast-box");
    let toastTimer = null;

    function showToast(message) {
        if (!toastBox) return;
        toastBox.textContent = message;
        toastBox.classList.remove("hidden");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastBox.classList.add("hidden");
        }, 2400);
    }

    document.querySelectorAll(".copy-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const handle = btn.getAttribute("data-copy") || "";
            if (!handle) return;
            try {
                await navigator.clipboard.writeText(handle);
                showToast(`Copied ${handle}`);
            } catch (err) {
                showToast(handle);
            }
        });
    });

    const heroExploreBtn = document.getElementById("hero-explore-btn");
    if (heroExploreBtn) {
        heroExploreBtn.addEventListener("click", (e) => {
            const target = document.getElementById("edits-sec");
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    }

    const filterButtons = document.querySelectorAll(".filter-btn");
    const editCards = document.querySelectorAll(".edit-card");

    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const filter = btn.getAttribute("data-filter");
            filterButtons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");

            editCards.forEach((card) => {
                const cat = card.getAttribute("data-category");
                const show = filter === "all" || cat === filter;
                card.classList.toggle("hidden", !show);
            });
        });
    });

    const videoModal = document.getElementById("video-modal");
    const modalIframe = document.getElementById("modal-iframe");
    const modalTitle = document.getElementById("modal-video-title");
    const closeModalBtn = document.getElementById("close-modal-btn");

    function closeVideoModal() {
        if (!videoModal || !modalIframe) return;
        modalIframe.src = "";
        videoModal.classList.add("hidden");
    }

    document.querySelectorAll(".preview-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const videoId = btn.getAttribute("data-video-id");
            const title = btn.getAttribute("data-title") || "Video Preview";
            if (!videoId || !videoModal || !modalIframe) return;
            if (modalTitle) modalTitle.textContent = title;
            modalIframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1`;
            videoModal.classList.remove("hidden");
        });
    });

    if (closeModalBtn) {
        closeModalBtn.addEventListener("click", closeVideoModal);
    }

    if (videoModal) {
        videoModal.addEventListener("click", (e) => {
            if (e.target === videoModal) closeVideoModal();
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeVideoModal();
    });

    document.querySelectorAll(".edit-card img").forEach((img) => {
        img.addEventListener("error", function () {
            const label = encodeURIComponent(this.alt || "Ghost Egypt");
            this.src = `https://placehold.co/500x300/14100e/ffb703?text=${label}`;
        });
    });
});
  function createNoiseBuffer(ctx, durationSec) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playGhostEgyptIntroSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  const noiseBuffer = createNoiseBuffer(ctx, 2.2);

  // 1) صوت الموتور والـ RPM وهو بيعلى: "فام.. فام.. فام"
  const revs = [
    { start: 0.00, dur: 0.24, fStart: 68,  fEnd: 135, peak: 0.11 },
    { start: 0.24, dur: 0.24, fStart: 105, fEnd: 195, peak: 0.13 },
    { start: 0.48, dur: 0.30, fStart: 150, fEnd: 290, peak: 0.16 }
  ];

  revs.forEach((rev) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(rev.fStart, now + rev.start);
    osc.frequency.exponentialRampToValueAtTime(rev.fEnd, now + rev.start + rev.dur);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(320, now + rev.start);
    filter.frequency.exponentialRampToValueAtTime(1150, now + rev.start + rev.dur);

    gain.gain.setValueAtTime(0.0001, now + rev.start);
    gain.gain.linearRampToValueAtTime(rev.peak, now + rev.start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + rev.start + rev.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + rev.start);
    osc.stop(now + rev.start + rev.dur + 0.02);
  });

  // 2) دريفت وخبط في النص ("بوم بوم بوم...") عند الثانية 0.78
  const driftStart = 0.78;
  const driftDur = 0.34;

  // صوت احتكاك/دريفت عالي شوية
  const driftNoise = ctx.createBufferSource();
  driftNoise.buffer = noiseBuffer;
  const driftFilter = ctx.createBiquadFilter();
  driftFilter.type = "bandpass";
  driftFilter.frequency.setValueAtTime(1400, now + driftStart);
  driftFilter.frequency.linearRampToValueAtTime(920, now + driftStart + driftDur);
  driftFilter.Q.value = 4.5;

  const driftGain = ctx.createGain();
  driftGain.gain.setValueAtTime(0.0001, now + driftStart);
  driftGain.gain.linearRampToValueAtTime(0.09, now + driftStart + 0.05);
  driftGain.gain.exponentialRampToValueAtTime(0.001, now + driftStart + driftDur);

  driftNoise.connect(driftFilter);
  driftFilter.connect(driftGain);
  driftGain.connect(ctx.destination);
  driftNoise.start(now + driftStart);
  driftNoise.stop(now + driftStart + driftDur + 0.02);

  // سلسلة خبطات "بوم بوم بوم..." في المنتصف
  const boomTimes = [0.84, 0.94, 1.04, 1.13, 1.21, 1.28];
  boomTimes.forEach((t, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const isMainHit = idx === boomTimes.length - 1;

    osc.type = "sine";
    osc.frequency.setValueAtTime(isMainHit ? 145 : 120, now + t);
    osc.frequency.exponentialRampToValueAtTime(36, now + t + (isMainHit ? 0.28 : 0.14));

    const amp = isMainHit ? 0.34 : 0.18;
    gain.gain.setValueAtTime(0.001, now + t);
    gain.gain.linearRampToValueAtTime(amp, now + t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + t + (isMainHit ? 0.30 : 0.15));

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + t);
    osc.stop(now + t + (isMainHit ? 0.32 : 0.16));
  });

  // 3) صوت هواء عالي السرعة عند الفتح (يبدأ عند الثانية 1.32)
  const rushStart = 1.32;
  const rushDur = 0.75;

  const airSource = ctx.createBufferSource();
  airSource.buffer = noiseBuffer;

  const airFilter = ctx.createBiquadFilter();
  airFilter.type = "bandpass";
  airFilter.Q.value = 1.1;
  airFilter.frequency.setValueAtTime(420, now + rushStart);
  airFilter.frequency.exponentialRampToValueAtTime(2600, now + rushStart + 0.28);
  airFilter.frequency.exponentialRampToValueAtTime(650, now + rushStart + rushDur);

  const airGain = ctx.createGain();
  airGain.gain.setValueAtTime(0.0001, now + rushStart);
  airGain.gain.linearRampToValueAtTime(0.22, now + rushStart + 0.22);
  airGain.gain.exponentialRampToValueAtTime(0.001, now + rushStart + rushDur);

  airSource.connect(airFilter);
  airFilter.connect(airGain);
  airGain.connect(ctx.destination);

  airSource.start(now + rushStart);
  airSource.stop(now + rushStart + rushDur + 0.02);

  return ctx;
}

let hasTriggeredIntroAudio = false;

function triggerIntroAudioOnce() {
  if (hasTriggeredIntroAudio) return;
  hasTriggeredIntroAudio = true;
  playGhostEgyptIntroSound();
}

window.addEventListener("DOMContentLoaded", () => {
  const ctx = playGhostEgyptIntroSound();
  if (ctx && ctx.state === "running") {
    hasTriggeredIntroAudio = true;
  }
});

["pointerdown", "keydown", "touchstart"].forEach((evtName) => {
  document.addEventListener(evtName, triggerIntroAudioOnce, { once: true });
});
}, { once: true });
