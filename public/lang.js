/** Shows the site in another language. `READY` is written by tools/build_lang.py, and only lists languages a fluent reader has checked.
 *  Whole phrases are looked up. Anything that isn't in the list, like college names, stays in English. */
export const READY = {};
const KEY = 'collego-language', was = new WeakMap(); let words = null;
const saved = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
/** Swaps one piece of text, keeping the spaces around it. */
export const say = (text, list) => { const t = text.trim(), to = t && list[t.replace(/\s+/g, ' ')]; return to ? text.replace(t, () => to) : text; };
function swap(node) {
  if (node.nodeType === 3) {
    const up = node.parentElement; if (!up || up.closest('script, style, [translate=no]')) return; const to = say(node.data, words); if (to === node.data || was.get(node) === node.data) return;
    if (up.tagName === 'OPTION' && !up.hasAttribute('value')) up.setAttribute('value', up.value); // an option with no value uses its words as one
    was.set(node, to); node.data = to; return;
  }
  if (node.nodeType !== 1) return;
  for (const a of ['placeholder', 'aria-label', 'title']) { const v = node.getAttribute(a), to = v && say(v, words); if (to && to !== v) node.setAttribute(a, to); }
  for (const n of node.childNodes) swap(n);
}
export async function start(at) {
  const pick = document.getElementById('language'); if (!Object.keys(READY).length || !pick) return; pick.closest('label').hidden = false;
  pick.append(...Object.entries(READY).map(([k, name]) => { const o = document.createElement('option'); o.value = k; o.textContent = name; o.lang = k; return o; })); const now = READY[saved()] ? saved() : ''; pick.value = now;
  pick.onchange = () => { try { localStorage.setItem(KEY, pick.value); } catch { /* it just won't be remembered */ } location.reload(); };
  if (!now) return; try { const r = await fetch(at(`lang/${now}.json`)); if (!r.ok) return; words = await r.json(); } catch { return; }
  document.documentElement.lang = now; swap(document.body);
  new MutationObserver((all) => { for (const m of all) { if (m.type === 'childList') m.addedNodes.forEach(swap); else swap(m.target); } }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
