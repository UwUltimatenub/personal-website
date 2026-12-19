const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector('.drawing canvas');
const coords = document.querySelector('#coords');
import './gallery.js';
const heading = document.querySelector('h1');

let letterIndex = 0;
for (const word of heading.querySelectorAll(':scope > span')) {
  const letters = Array.from(word.textContent, character => {
    const letter = document.createElement('span');
    letter.textContent = character;
    letter.style.setProperty('--index', letterIndex++);
    return letter;
  });
  word.replaceChildren(...letters);
}

// Stretch each word to the same optical width, including after the font swap.
function fitHeading() {
  for (const word of heading.querySelectorAll(':scope > span')) {
    word.style.transform = 'scaleX(' + (heading.clientWidth * .425 / word.offsetWidth) + ')';
  }
}
document.fonts.ready.then(fitHeading);
const fitObserver = new ResizeObserver(fitHeading);
fitObserver.observe(heading);
heading.querySelectorAll(':scope > span').forEach(word => fitObserver.observe(word));

import { createMetal } from './metal.js';
createMetal(canvas, coords, reduced);
