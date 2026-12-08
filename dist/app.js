const opening = document.querySelector('.opening');
const field = document.querySelector('.hero-field');
const fieldContext = field.getContext('2d');
const fieldMotion = { phase: 0 };
let fieldWidth = 0;
let fieldHeight = 0;

function drawField() {
  if (!fieldContext || !fieldWidth || !fieldHeight) return;
  fieldContext.clearRect(0, 0, fieldWidth, fieldHeight);
  const wash = fieldContext.createLinearGradient(fieldWidth * .18, fieldHeight * .15, fieldWidth, fieldHeight * .72);
  wash.addColorStop(0, 'rgba(50, 56, 168, 0)');
  wash.addColorStop(.45, 'rgba(61, 72, 193, .4)');
  wash.addColorStop(1, 'rgba(51, 68, 166, .55)');
  fieldContext.strokeStyle = wash;
  fieldContext.lineWidth = .9;

  const phase = fieldMotion.phase;
  const lineCount = fieldWidth < 650 ? 26 : 40;
  for (let index = 0; index < lineCount; index++) {
    const offset = index / (lineCount - 1) - .5;
    fieldContext.beginPath();
    for (let step = 0; step <= 88; step++) {
      const t = step / 88;
      const envelope = Math.sin(Math.PI * (.06 + t * .91));
      const slide = .59 + t * .77 - phase * .045;
      const x = fieldWidth * (slide + offset * envelope * .1 + Math.sin(t * 9 + phase) * .12);
      const y = fieldHeight * (.04 + t * .94 + Math.sin(t * 7.4 + phase * .72) * .195 + offset * (.18 + envelope * .44));
      if (step === 0) fieldContext.moveTo(x, y);
      else fieldContext.lineTo(x, y);
    }
    fieldContext.stroke();
  }
}

function resizeField() {
  if (!fieldContext) return;
  const { width, height } = field.getBoundingClientRect();
  const density = Math.min(window.devicePixelRatio || 1, 2);
  fieldWidth = width;
  fieldHeight = height;
  field.width = Math.round(width * density);
  field.height = Math.round(height * density);
  fieldContext.setTransform(density, 0, 0, density, 0, 0);
  drawField();
}

const fieldResize = new ResizeObserver(resizeField);
fieldResize.observe(opening);
resizeField();

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const scrollMotion = gsap.matchMedia();
  scrollMotion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.hero-layout', { y: 28, duration: .95, ease: 'power3.out' });
    gsap.fromTo(fieldMotion, { phase: 0 }, {
      phase: 1.9,
      ease: 'none',
      onUpdate: drawField,
      scrollTrigger: { trigger: opening, start: 'top top', end: 'bottom top', scrub: .65 },
    });

    const scenes = [...document.querySelectorAll('[data-scene]')];
    for (const [index, incoming] of scenes.slice(1).entries()) {
      const outgoing = scenes[index].querySelector('[data-scene-content]');
      const content = incoming.querySelector('[data-scene-content]');
      const edge = incoming.querySelector('.scene-edge');
      const distance = () => Math.min(100, window.innerHeight * .13);

      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id: `enter-${incoming.id}`,
          trigger: incoming,
          start: 'top bottom',
          end: 'clamp(top 18%)',
          scrub: .45,
          invalidateOnRefresh: true,
        },
      })
        .fromTo(content, { '--scene-enter': () => `${distance()}px`, opacity: .65 }, { '--scene-enter': '0px', opacity: 1, duration: 1 }, 0)
        .fromTo(outgoing, { '--scene-exit': '0px' }, { '--scene-exit': () => `${-distance() * .5}px`, duration: 1 }, 0)
        .fromTo(edge, { scaleX: 0, opacity: .85 }, { scaleX: 1, opacity: 0, duration: 1 }, 0);
    }

    for (const preview of document.querySelectorAll('.project-preview')) {
      gsap.fromTo(preview.querySelector('.preview-motif'), { yPercent: -9 }, {
        yPercent: 9,
        ease: 'none',
        scrollTrigger: { trigger: preview, start: 'top bottom', end: 'bottom top', scrub: .55 },
      });
    }

    return () => {
      fieldMotion.phase = 0;
      drawField();
    };
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

const wordmark = document.querySelector('.wordmark');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let glyphs = [];
let pendingPointer;
let frame;

function prepareLetters() {
  for (const line of wordmark.querySelectorAll('.name-line')) {
    const characters = [...line.textContent];
    line.replaceChildren(...characters.map((character) => {
      const box = document.createElement('span');
      const letter = document.createElement('span');
      box.className = 'letter-box';
      letter.className = character === '.' ? 'letter name-period' : 'letter';
      letter.textContent = character;
      box.append(letter);
      return box;
    }));
  }

  glyphs = [...wordmark.querySelectorAll('.letter-box')].map((box) => ({ box, letter: box.firstElementChild }));
}

function resetLetters() {
  if (frame) cancelAnimationFrame(frame);
  frame = undefined;
  wordmark.classList.remove('magnetic-active');
  for (const { letter } of glyphs) letter.style.removeProperty('transform');
}

function deformLetters() {
  frame = undefined;
  const radius = Math.min(215, wordmark.offsetHeight * .49);
  for (const { box, letter } of glyphs) {
    const rect = box.getBoundingClientRect();
    const x = pendingPointer.clientX - rect.left - rect.width / 2;
    const y = pendingPointer.clientY - rect.top - rect.height / 2;
    const distance = Math.hypot(x, y);
    if (distance >= radius) {
      letter.style.removeProperty('transform');
      continue;
    }

    const pull = (1 - distance / radius) ** 1.6;
    letter.style.transform = `translate(${x * pull * .65}px, ${y * pull * .8}px) rotate(${x * pull * .13}deg) scale(${1 + .38 * pull}, ${1 - .24 * pull})`;
  }
}

wordmark.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches || event.pointerType === 'touch') return;
  if (!glyphs.length) prepareLetters();
  wordmark.classList.add('magnetic-active');
  pendingPointer = event;
  if (!frame) frame = requestAnimationFrame(deformLetters);
});
wordmark.addEventListener('pointerleave', resetLetters);
reducedMotion.addEventListener('change', resetLetters);
window.addEventListener('hashchange', resetLetters);

const arcade = document.querySelector('.arcade');
const arcadeButton = document.querySelector('.secret-button');
let previousFocus;
let typed = '';

function openArcade() {
  if (arcade.open) return;
  previousFocus = document.activeElement;
  arcade.showModal();
  initializeSnake(arcade);
}

arcadeButton.addEventListener('click', openArcade);
arcade.querySelector('.game-close').addEventListener('click', () => arcade.close());
arcade.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  arcade.close();
});
arcade.addEventListener('close', () => previousFocus?.focus());
document.addEventListener('keydown', (event) => {
  if (arcade.open || event.ctrlKey || event.metaKey || event.altKey || event.repeat ||
      event.target.closest('input, textarea, [contenteditable]')) return;
  if (event.key.length !== 1) return;
  typed = (typed + event.key.toLowerCase()).slice(-5);
  if (typed === 'snake') {
    typed = '';
    openArcade();
  }
});
