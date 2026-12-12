/* dc-lite: a tiny runtime that plays the Dawenha design screens in any browser.
   It reads the screen's <template id="dc-tpl"> and its Component class, fills in
   {{holes}}, <sc-if> and <sc-for>, wires on* handlers, and re-renders on setState
   while keeping the <canvas> (and any focused input) untouched. */
(function () {
  'use strict';
  let comp = null, host = null, tpl = null, queued = false, handlers = new Map(), hid = 0, refs = [];
  class DCLogic {
    constructor() { this.state = {}; }
    setState(p) { this.state = Object.assign({}, this.state, typeof p === 'function' ? p(this.state) : p); schedule(); }
  }
  window.DCLogic = DCLogic;
  const lookup = (scope, path) => {
    path = path.trim();
    if (path === 'true') return true; if (path === 'false') return false; if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    let v = scope; for (const k of path.split('.')) { if (v == null) return undefined; v = v[k]; } return v;
  };
  const interp = (str, scope) => {
    const m = str.match(/^\s*\{\{([^}]*)\}\}\s*$/); if (m) return lookup(scope, m[1]);
    return str.replace(/\{\{([^}]*)\}\}/g, (_, p) => { const v = lookup(scope, p); return v == null ? '' : String(v); });
  };
  const EV = { onclick: 'click', oninput: 'input', onchange: 'change', onsubmit: 'submit', onpointerdown: 'pointerdown', onpointerup: 'pointerup', onpointerleave: 'pointerleave', onkeydown: 'keydown' };
  const build = (node, scope, out) => {
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) { const v = interp(ch.nodeValue, scope); out.appendChild(document.createTextNode(v == null ? '' : String(v))); continue; }
      if (ch.nodeType !== 1) continue;
      const tag = ch.localName;
      if (tag === 'sc-if') { if (interp(ch.getAttribute('value') || '', scope)) build(ch, scope, out); continue; }
      if (tag === 'sc-for') {
        const list = interp(ch.getAttribute('list') || '', scope) || [], as = ch.getAttribute('as') || 'item';
        list.forEach((it, i) => { const s = Object.create(scope); s[as] = it; s.$index = i; build(ch, s, out); });
        continue;
      }
      const el = document.createElementNS(ch.namespaceURI, tag);
      for (const a of ch.attributes) {
        const n = a.name;
        if (n.startsWith('hint-')) continue;
        if (EV[n]) { const fn = interp(a.value, scope); if (typeof fn === 'function') { const id = String(++hid); handlers.set(id, fn); el.setAttribute('data-dc-' + EV[n], id); } continue; }
        if (n === 'ref') { const fn = interp(a.value, scope); if (typeof fn === 'function') refs.push([el, fn]); continue; }
        if (n === 'key') { el.setAttribute('data-dc-key', String(interp(a.value, scope))); continue; }
        const v = interp(a.value, scope);
        if (v === false || v == null) continue;
        el.setAttribute(n, v === true ? '' : String(v));
      }
      if (tag === 'textarea') { el.textContent = interp(ch.textContent, scope); }
      else build(ch.content || ch, scope, el);
      out.appendChild(el);
    }
  };
  const same = (l, n) => l.nodeType === n.nodeType && (l.nodeType !== 1 || (l.localName === n.localName && l.getAttribute('data-dc-key') === n.getAttribute('data-dc-key')));
  const keep = new Map();
  const syncAttrs = (l, n) => {
    for (const a of [...l.attributes]) if (!n.hasAttribute(a.name)) l.removeAttribute(a.name);
    for (const a of n.attributes) if (l.getAttribute(a.name) !== a.value) l.setAttribute(a.name, a.value);
    if (l.localName === 'input' && document.activeElement !== l && n.hasAttribute('value') && l.value !== n.getAttribute('value')) l.value = n.getAttribute('value');
  };
  const patch = (lp, np) => {
    const L = [...lp.childNodes], N = [...np.childNodes];
    N.forEach((n, i) => {
      const l = L[i];
      if (!l) { lp.appendChild(n); return; }
      if (!same(l, n)) { lp.replaceChild(n, l); return; }
      keep.set(n, l);
      if (n.nodeType === 3) { if (l.nodeValue !== n.nodeValue) l.nodeValue = n.nodeValue; return; }
      if (l.localName === 'canvas') return;          // the scene owns its canvas
      syncAttrs(l, n);
      if (l.localName !== 'textarea') patch(l, n);
    });
    for (let i = N.length; i < L.length; i++) L[i].remove();
  };
  const render = () => {
    queued = false; handlers = new Map(); refs = []; keep.clear();
    let vals; try { vals = comp.renderVals() || {}; } catch (e) { console.error(e); return; }
    const frag = document.createElement('div'); build(tpl.content, vals, frag); patch(host, frag);
    refs.forEach(([el, fn]) => fn(keep.get(el) || el));
  };
  function schedule() { if (!queued && host) { queued = true; requestAnimationFrame(render); } }
  const fire = (type) => (e) => {
    let t = e.target;
    while (t && t !== host.parentNode) {
      const id = t.getAttribute && t.getAttribute('data-dc-' + type);
      if (id && handlers.get(id)) { handlers.get(id)(e); return; }
      if (type === 'pointerleave') return;           // does not bubble: only the element itself
      t = t.parentNode;
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    tpl = document.getElementById('dc-tpl'); host = document.getElementById('dc-root');
    const src = document.querySelector('script[type="text/x-dc"]');
    const Component = new Function('DCLogic', src.textContent + '\n;return Component;')(DCLogic);
    comp = new Component(); comp.state = comp.state || {};
    ['click', 'input', 'change', 'submit', 'pointerdown', 'pointerup', 'keydown'].forEach((t) => host.addEventListener(t, fire(t)));
    host.addEventListener('pointerleave', fire('pointerleave'), true);
    render();
    if (comp.componentDidMount) comp.componentDidMount();
    // keep the phone-sized screen centred and scaled to fit any window
    const fit = () => { const s = Math.min(1, innerWidth / 390, innerHeight / 844); host.style.transform = 'scale(' + s + ')'; };
    fit(); addEventListener('resize', fit);
  });
})();
