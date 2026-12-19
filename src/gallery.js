import './gallery.css';

const gallery = document.querySelector('#projects');
const stage = gallery.querySelector('.stage');
const letters = gallery.querySelector('.letters');
const cards = [...gallery.querySelectorAll('.previews a')];
const details = document.querySelector('#details');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const rows = Array.from(letters.textContent, letter => {
  const row = document.createElement('div');
  row.textContent = letter;
  return row;
});
letters.replaceChildren(...rows);

function layout() {
  if (reduced.matches) return;
  const { width, height } = stage.getBoundingClientRect();
  // Uniform columns let even the narrow I row wrap seamlessly.
  const count = Math.max(5, Math.round(width / (height * .154)));
  rows.forEach((row, index) => {
    const n = index === 2 ? Math.round(count * 1.5) : count;
    const glyph = row.textContent[0];
    const cells = Array.from({ length: n + 4 }, () => {
      const cell = document.createElement('span');
      cell.textContent = glyph;
      cell.dataset.glyph = glyph;
      return cell;
    });
    row.replaceChildren(...cells);

    const fill = index === 2 ? .46 : .68;
    row.style.setProperty('--stretch', width / n * fill / cells[0].offsetWidth);
  });
  draw();
}

const entranceScreens = .85;
// U and L drift against the project travel to separate the depth planes.
const rowSpeeds = [.56, -.20, .78, -.33, .16];
function smooth(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

// Keep native scroll authoritative. Let the whole scene trail it briefly
// so the foreground letters and project cards stay in step.
let position = 0;
let frame = 0;
let lastTime = 0;
function scheduleDraw() {
  if (!frame && !reduced.matches) frame = requestAnimationFrame(draw);
}

function draw(time) {
  cancelAnimationFrame(frame);
  frame = 0;
  if (reduced.matches) return;
  const { top, height } = gallery.getBoundingClientRect();
  const h = stage.offsetHeight;
  if (top > h || top < -height) {
    lastTime = 0;
    return;
  }
  const intro = h * entranceScreens;
  const target = Math.max(0, Math.min(height - h, -top));
  const dt = time - lastTime;
  lastTime = time || 0;
  if (!time || target <= intro || top < h - height) {
    position = target;
  } else {
    const lag = Math.max(-h * .24, Math.min(h * .24, target - position));
    position = Math.max(intro, target - lag * Math.exp(-(dt > 150 ? 16 : dt) / 105));
    if (Math.abs(position - target) > .1) scheduleDraw();
    else position = target;
  }
  const entry = Math.max(0, Math.min(1, position / intro));
  const p = Math.max(0, Math.min(1, (position - intro) / (height - h - intro)));
  // Let the existing grid show through until the letters separate.
  stage.style.setProperty('--reveal', smooth(entry / .86));

  const width = stage.offsetWidth;
  const distance = width + cards[0].offsetWidth;
  const travel = distance + (cards.length - 1) * .58 * width;
  const scroll = p * travel;
  // Keep the previews interleaved with the second and fourth letter bands.
  cards.forEach((card, i) => {
    const x = width / 2 + i * width * .58 + distance / 2 - scroll;
    const side = (x / width - .5) * 2;
    const y = h * ((i % 2 ? .70 : .30) + .032 * Math.sin(side * 2 + i));
    card.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) perspective(1100px) rotateY(${-side * 12}deg) rotate(${-side * 2}deg)`;
  });

  rows.forEach((row, i) => {
    const cells = row.children;
    const step = width / (cells.length - 4);
    // The stack opens from the middle, then spreads beyond the viewport.
    const burst = smooth((entry - Math.abs(i - 2) * .025) / .91);
    const spread = burst * (1 + .23 * Math.sin(Math.PI * burst));
    const speed = rowSpeeds[i];
    const phase = scroll * speed / step;
    const column = Math.floor(phase);

    // Assign depth by permanent column number, never by proximity or hover.
    // Recycled DOM slots change identity only beyond the clipped edges.
    const foreground = new Set();
    cards.forEach((_, index) => {
      if (i !== (index % 2) * 2) return;
      const anchor = width * [.64, .36, .32, .68][index];
      const crossing = distance / 2 + index * width * .58 + width / 2 - anchor;
      const id = Math.round((anchor + crossing * speed) / step - .5);
      foreground.add(id);
    });

    for (let j = 0; j < cells.length; j++) {
      // Avoid stacking identical shadows on the initial five glyphs.
      const opacity = j === Math.floor(cells.length / 2) ? 1 : smooth(spread / .32);
      cells[j].style.opacity = opacity;
      if (!opacity) continue;
      const id = column + j - 2;
      const x = width / 2 + ((id + .5 - phase) * step - width / 2) * spread;
      const side = x / width - .5;
      const bend = (1 - 5 * side ** 2) * (2 - i) * .024;
      const y = h * (.5 + (i - 2) * (.15 + .05 * burst)
        + burst * (bend + .012 * Math.sin(p * 10 + side * 5 + i)));
      cells[j].classList.toggle('in-front', foreground.has(id));
      const scale = .75 + .25 * burst;
      cells[j].style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) perspective(95svh) rotateY(${-side*43}deg) rotateX(${(i-2)*4*burst}deg) rotate(${(i-2)*side*5}deg) scaleX(var(--stretch)) scale(${scale})`;
    }
  });
}

new ResizeObserver(layout).observe(stage);
document.fonts.ready.then(layout);
document.fonts.addEventListener('loadingdone', layout);
reduced.addEventListener('change', layout);
addEventListener('scroll', scheduleDraw, {passive:true});

// Map horizontal pulls to the same scroll range as wheel and keyboard input.
let drag;
stage.addEventListener('pointerdown', event => {
  if (reduced.matches || !event.isPrimary || event.button !== 0) return;
  const {top, height} = gallery.getBoundingClientRect();
  const range = height - stage.offsetHeight;
  if (top > 1 || -top > range + 1) return;
  const travel = stage.offsetWidth * (1 + .58 * (cards.length - 1)) + cards[0].offsetWidth;
  const ratio = (range - stage.offsetHeight * entranceScreens) / travel;
  drag = {id:event.pointerId, x:event.clientX, y:event.clientY, range, ratio, active:false};
});
stage.addEventListener('dragstart', event => {
  if (drag) event.preventDefault();
});
stage.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const dx = drag.x - event.clientX;
  if (!drag.active) {
    if (Math.abs(dx) < 6) return;
    if (Math.abs(dx) < Math.abs(event.clientY - drag.y)) {
      drag = null;
      return;
    }
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
    drag.active = true;
  }
  drag.x = event.clientX;
  const current = -gallery.getBoundingClientRect().top;
  const next = Math.max(0, Math.min(drag.range, current + dx * drag.ratio));
  window.scrollBy({top:next - current, behavior:'instant'});
});
function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  stage.classList.remove('dragging');
  drag = null;
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
stage.addEventListener('lostpointercapture', endDrag);
layout();

function centerCard(i) {
  if (reduced.matches) return;
  const width = stage.offsetWidth;
  const distance = width + cards[i].offsetWidth;
  const progress = (distance / 2 + i * width * .58) / (distance + width * .58 * (cards.length - 1));
  const intro = stage.offsetHeight * entranceScreens;
  window.scrollBy({top: gallery.getBoundingClientRect().top + intro + progress * (gallery.offsetHeight - stage.offsetHeight - intro), behavior:'instant'});
  draw();
}

function openDetails(hash) {
  const project = document.getElementById(hash.slice(1));
  if (!project || !details.contains(project)) return;
  for (const article of details.querySelectorAll('article')) article.hidden = article !== project;
  details.setAttribute('aria-label', project.querySelector('h3').textContent);
  details.showModal();
  details.scrollTop = 0;
  details.querySelector('form button').focus({preventScroll:true});
}
cards.forEach((card, i) => {
  card.addEventListener('focus', () => {
    if (card.matches(':focus-visible')) centerCard(i);
  });
});
for (const link of document.querySelectorAll('a[href^="#"]')) {
  const i = cards.findIndex(card => card.hash === link.hash);
  if (i < 0) continue;
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openDetails(link.hash);
  });
}
function openLinkedProject() {
  const i = cards.findIndex(card => card.hash === location.hash);
  if (i < 0) return;
  centerCard(i);
  openDetails(location.hash);
}
addEventListener('hashchange', openLinkedProject);
addEventListener('load', () => document.fonts.ready.then(openLinkedProject));
details.addEventListener('close', () => {
  if (cards.some(card => card.hash === location.hash)) {
    history.replaceState(history.state, '', '#projects');
  }
});
