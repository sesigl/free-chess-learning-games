/** Chess words that a beginner may not know. The first one of each kind on a screen can be tapped and explains itself. */
import { section } from '../../../src/kit/i18n.js';
import { calm } from './party.js';

const TERMS = Object.entries(section('terms'));
const pattern = new RegExp(
  `(?<![\\p{L}-])(?:${TERMS.map(([, { words }]) => `(${words})`).join('|')})(?![\\p{L}-])`,
  'iu',
);
let seen = new Set();

/** A new screen starts: every word can be explained again. */
export const newScreen = () => {
  seen = new Set();
};

/** Makes the unknown words inside `element` tappable. */
export function explainTerms(element) {
  const nodes = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode())
    if (!walker.currentNode.parentElement.closest('a, button, h1, h2, h3, .crumb, .term-note'))
      nodes.push(walker.currentNode);
  for (let node of nodes)
    for (let match = pattern.exec(node.data); match; match = pattern.exec(node.data)) {
      const word = node.splitText(match.index);
      node = word.splitText(match[0].length);
      const [id, term] = TERMS[match.slice(1).findIndex(Boolean)];
      if (seen.has(id)) continue;
      seen.add(id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'term';
      button.textContent = word.data;
      button.setAttribute('aria-expanded', 'false');
      button.onclick = () => toggle(button, term);
      word.replaceWith(button);
    }
}

function toggle(button, { name, text }) {
  const open = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!open));
  if (open) return button.note?.remove();
  const note = document.createElement('span');
  note.className = 'term-note';
  note.setAttribute('role', 'status');
  note.append(Object.assign(document.createElement('strong'), { textContent: name }), ` ${text}`);
  button.note = note;
  (button.closest('p, li, dd') ?? button.parentElement).after(note);
  if (!calm())
    note.animate([{ transform: 'scaleY(0.6)', opacity: 0 }, { transform: 'none' }], {
      duration: 220,
      easing: 'cubic-bezier(.2,1.4,.5,1)',
    });
}
