// Markdown → safe HTML, with PokeMMO-Helper extras:
//   [[Target]] / [[Target|label]]   wikilinks (pastes, Pokémon in the guide, moves, items, species)
//   ==highlight==                   <mark>
//   > [!TIP] / [!WARNING] / [!NOTE] / [!DANGER]   callouts
//   raw <span style="color:…">       colored text (sanitized)
import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ gfm: true, breaks: true });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * @param {string} md
 * @param {(target: string) => { kind: string, anchor?: string, title?: string, color?: string } | null} resolve
 */
export function renderMarkdown(md, resolve = () => null) {
  let src = String(md || '');
  src = src.replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]+))?\]\]/g, (_, target, label) => {
    const r = resolve(target.trim());
    const text = esc((label || target).trim());
    if (!r) return `<span class="wl wl-missing">${text}</span>`;
    const attrs = [`class="wl wl-${r.kind}"`];
    if (r.anchor) attrs.push(`href="#" data-anchor="${esc(r.anchor)}"`);
    if (r.title) attrs.push(`title="${esc(r.title)}"`);
    if (r.color) attrs.push(`style="--wl:${esc(r.color)}"`);
    return `<a ${attrs.join(' ')}>${text}</a>`;
  });
  src = src.replace(/==([^=\n]+)==/g, '<mark>$1</mark>');
  let html = marked.parse(src);
  html = html.replace(/<blockquote>\s*<p>\[!(\w+)\]\s*(?:<br>)?/gi, (_, kind) => `<blockquote class="callout callout-${kind.toLowerCase()}"><p><b class="callout-title">${kind.toUpperCase()}</b><br>`);
  return DOMPurify.sanitize(html, { ADD_ATTR: ['data-anchor', 'target'] });
}

/** Click handler for rendered containers: scroll to wikilink anchors. */
export function handleWikiClick(e) {
  const a = e.target.closest?.('a[data-anchor]');
  if (!a) return;
  e.preventDefault();
  const el = document.getElementById(a.dataset.anchor);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }
}
