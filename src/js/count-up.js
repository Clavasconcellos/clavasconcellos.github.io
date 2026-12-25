/* Stats on the home page and in the case studies: numbers count up once when they scroll into view ("5 yrs", "5+"), and "Gold medal" rolls up
   through bronze and silver like a slot machine, and "Human & AI" rolls Human, AI, Human & AI (Figma: Portfolio Redesign 1157:94748).
   Only the moving part changes, so the text and its translation stay as they are; the roll is aria-hidden
   while a hidden copy of the final text is read out. Nothing moves with reduced motion. */
import { reducedMotion, on } from './utils.js';
import { getLang } from './i18n.js';

/* last item is the final text */
const ROLLS = {
  pair: {
    en: ['Human', 'AI', 'Human & AI'],
    pt: ['Humano', 'IA', 'Humano & IA'],
  },
  medal: {
    en: ['Bronze medal', 'Silver medal', 'Gold medal'],
    pt: ['Medalha de bronze', 'Medalha de prata', 'Medalha de ouro'],
  },
};
const ROLL_STEP = 420;
/* how long the first word stays before the roll starts, so it registers */
const ROLL_HOLD = 600;
const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

let runId = 0;

const DURATION = 1100;
/* the stat fades in with the scroll reveal (0.6s plus its stagger); start counting once it is mostly visible */
const AFTER_REVEAL = 500;
const REVEAL_WAIT_MAX = 2000;
const ease = (t) => 1 - Math.pow(1 - t, 3);

/* wait for the stat's own reveal (class "in") and its stagger delay before counting */
function whenRevealed(el, callback) {
  const block = el.closest('.reveal');
  if (!block) return callback();
  const begin = performance.now();
  const check = () => {
    if (block.classList.contains('in') || performance.now() - begin > REVEAL_WAIT_MAX) {
      const stagger = parseFloat(block.style.getPropertyValue('--rd')) || 0;
      const instant = block.classList.contains('instant');
      setTimeout(callback, instant ? 0 : stagger + AFTER_REVEAL);
    } else {
      requestAnimationFrame(check);
    }
  };
  check();
}

/* The first number in the element, wherever it sits ("5+ yrs", "323:1", "~1.5M" with its own span for the tilde).
   `node` is the piece of text that holds it, so the rest of the markup is left alone. Counting to 1 says nothing. */
function findNumber(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const match = node.data.match(/^(\D*)(\d+)(?:([.,])(\d))?(.*)$/s);
    if (!match) continue;
    const [, before, whole, mark = '', decimal = '', after] = match;
    const end = Number(decimal ? `${whole}.${decimal}` : whole);
    if (end <= 1) return null;
    const write = (value) => {
      const text = decimal ? value.toFixed(1).replace('.', mark) : String(Math.round(value));
      node.data = before + text + after;
    };
    return { end, write };
  }
  return null;
}

function run({ end, write }) {
  const start = performance.now();
  const id = runId;
  const step = (now) => {
    /* the language may change mid-count; stop and leave the translated text alone */
    if (id !== runId) return;
    const t = Math.min(1, Math.max(0, (now - start) / DURATION));
    write(end * ease(t));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* the column lists the final text first, so it ends at translateY(0) */
function buildRoll(el) {
  const items = ROLLS[el.dataset.roll]?.[getLang()];
  if (!items) return null;
  const col = [...items].reverse();
  el.innerHTML =
    '<span class="roll" aria-hidden="true"><span class="roll-col">' +
    col.map((text) => `<span>${esc(text)}</span>`).join('') +
    `</span></span><span class="visually-hidden">${esc(items[items.length - 1])}</span>`;
  const column = el.querySelector('.roll-col');
  column.style.transform = `translateY(-${((col.length - 1) / col.length) * 100}%)`;
  return { column, steps: col.length - 1, final: items[items.length - 1] };
}

function roll(el) {
  const built = el.querySelector('.roll-col') ? null : buildRoll(el);
  const column = built ? built.column : el.querySelector('.roll-col');
  if (!column) return;
  const steps = column.children.length - 1;
  const final = column.children[0].textContent;
  const id = runId;
  let left = steps;
  const next = () => {
    if (id !== runId) return;
    left -= 1;
    column.style.transform = `translateY(-${(left / (steps + 1)) * 100}%)`;
    if (left > 0) setTimeout(next, ROLL_STEP);
    else
      setTimeout(() => {
        if (id === runId) el.textContent = final;
      }, ROLL_STEP + 200);
  };
  setTimeout(next, ROLL_HOLD);
}

export function initCountUp() {
  const numbers = new Map(
    [...document.querySelectorAll('.stat b:not([data-roll]), .impact-stat b')]
      .map((el) => [el, findNumber(el)])
      .filter(([, number]) => number),
  );
  const rolls = [...document.querySelectorAll('.stat b[data-roll]')];
  if (!(numbers.size + rolls.length) || reducedMotion.matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const id = runId;
        whenRevealed(entry.target, () => {
          if (id !== runId) return;
          if (entry.target.dataset.roll) roll(entry.target);
          else run(numbers.get(entry.target));
        });
      });
    },
    { threshold: 0.6, rootMargin: '0px 0px -10% 0px' },
  );
  numbers.forEach((number, el) => {
    /* start below the fold at zero, so the count never jumps back after the block has appeared */
    if (el.getBoundingClientRect().top > window.innerHeight) number.write(0);
    io.observe(el);
  });
  rolls.forEach((el) => {
    /* below the fold, start on the first item so nothing jumps after the block appears */
    if (el.getBoundingClientRect().top > window.innerHeight) buildRoll(el);
    io.observe(el);
  });
  /* a language switch rewrites the stats with their final text, so the count is simply dropped */
  on('cpv:langchange', () => {
    runId += 1;
    io.disconnect();
    /* numbers that are the same in both languages are not rewritten, so finish them here */
    numbers.forEach(({ end, write }) => write(end));
  });
}
