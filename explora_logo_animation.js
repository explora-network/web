const logo = document.querySelector("#logo");
const status = document.querySelector("#status");
const soundToggle = document.querySelector("#sound-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const dots = Array.from(logo.querySelectorAll("circle"), (element) => ({
  element,
  x: Number(element.getAttribute("cx")),
  y: Number(element.getAttribute("cy")),
  baseRadius: 0,
  duration: 0,
  delay: 0,
  pulses: false
}));
const palette = ["#E69F00", "#56B4E9", "#009E73", "#0072B2", "#D55E00", "#CC79A7"];
let animationFrame = 0;
let animationRun = 0;
let audioContext;
let soundEnabled = true;

function playPop() {
  if (!soundEnabled) return;

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    soundEnabled = false;
    soundToggle.disabled = true;
    soundToggle.textContent = "Sound unavailable";
    soundToggle.setAttribute("aria-pressed", "false");
    return;
  }

  audioContext ??= new AudioContextConstructor();
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(620, now);
  oscillator.frequency.exponentialRampToValueAtTime(280, now + 0.045);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.08);
}

dots.forEach((dot, index) => {
  const paletteIndex = (index * 37 + Math.floor(index / palette.length) * 11) % palette.length;
  dot.element.setAttribute("fill", palette[paletteIndex]);
  const sizeVariation = 0.8 + ((index * 11) % 51) / 100;
  dot.baseRadius = 3.954 * sizeVariation;
  dot.element.setAttribute("r", String(dot.baseRadius));
  const hitArea = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  hitArea.setAttribute("cx", String(dot.x));
  hitArea.setAttribute("cy", String(dot.y));
  hitArea.setAttribute("r", String(dot.baseRadius));
  hitArea.setAttribute("fill", "transparent");
  hitArea.setAttribute("pointer-events", "all");
  dot.element.parentNode.insertBefore(hitArea, dot.element.nextSibling);
  dot.element.setAttribute("pointer-events", "none");

  hitArea.addEventListener("pointerenter", () => {
    playPop();
    dot.element.classList.add("is-hovered");
  });
  hitArea.addEventListener("pointerleave", () => {
    dot.element.classList.remove("is-hovered");
  });
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  const label = soundEnabled ? "Turn sound off" : "Turn sound on";
  soundToggle.setAttribute("aria-label", label);
  soundToggle.setAttribute("title", label);
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.innerHTML = soundEnabled
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4z"></path><path d="M16 9a5 5 0 0 1 0 6"></path><path d="M18.5 6.5a8.5 8.5 0 0 1 0 11"></path></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4z"></path><path d="m17 9 5 6"></path><path d="m22 9-5 6"></path></svg>';
});

function stopAnimation(message) {
  animationRun += 1;
  cancelAnimationFrame(animationFrame);
  for (const dot of dots) {
    dot.element.setAttribute("r", String(dot.baseRadius));
    dot.element.setAttribute("opacity", "1");
  }
  status.textContent = message;
}

function playAnimation() {
  if (reducedMotion.matches) {
    stopAnimation("Animation skipped because reduced motion is enabled");
    return;
  }

  const run = ++animationRun;
  cancelAnimationFrame(animationFrame);

  function startCycle(startTime) {
    if (run !== animationRun) return;

    for (const dot of dots) {
      dot.pulses = false;
      dot.element.setAttribute("r", String(dot.baseRadius));
      dot.element.setAttribute("opacity", "1");
    }
    const shuffledDots = [...dots];
    for (let index = shuffledDots.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffledDots[index], shuffledDots[swapIndex]] = [shuffledDots[swapIndex], shuffledDots[index]];
    }
    const pulseDots = shuffledDots.slice(0, Math.round(dots.length * 0.3));
    pulseDots.forEach((dot, index) => {
      dot.pulses = true;
      dot.duration = 1200 + Math.random() * 300;
      dot.delay = index * 110 + Math.random() * 80;
    });
    for (const dot of dots) {
      if (!dot.pulses) {
        dot.duration = 0;
        dot.delay = 0;
      }
    }

    status.textContent = "Mouse over the dots to explore.";

    function frame(now) {
      if (run !== animationRun) return;
      let running = false;
      for (const dot of pulseDots) {
        const elapsed = now - startTime - dot.delay;
        if (elapsed < 0) {
          dot.element.setAttribute("opacity", "1");
          running = true;
          continue;
        }

        const progress = Math.min(1, elapsed / dot.duration);
        if (progress >= 1) {
          dot.element.setAttribute("r", String(dot.baseRadius));
          dot.element.setAttribute("opacity", "1");
          continue;
        }

        running = true;
        const pulse = Math.sin(progress * Math.PI);
        const sizeScale = 1 + pulse;
        dot.element.setAttribute("r", String(dot.baseRadius * sizeScale));
        dot.element.setAttribute("opacity", String(1 - pulse * 0.65));
      }

      animationFrame = requestAnimationFrame(running
        ? frame
        : (nextStart) => startCycle(nextStart));
    }

    animationFrame = requestAnimationFrame(frame);
  }

  startCycle(performance.now());
}

reducedMotion.addEventListener("change", (event) => {
  if (event.matches) {
    stopAnimation("Animation stopped because reduced motion is enabled");
  }
});

if (dots.length !== 80) {
  status.textContent = `Expected 80 logo dots but found ${dots.length}`;
} else {
  status.textContent = "Mouse over the dots to explore.";
  playAnimation();
}
