// ── Drawing the page again in place ──
// The states the page shows change many times a minute. Rewriting it whole each time replaces every node: icons drawn
// again, a hover or a focus lost, the folded bar put back. Here the nodes in place are brought in line with the new
// markup: same node, text and attributes updated; an item is matched by its key, the rest by position and tag.

// What the folded bar adds to the page (see homelabPanelFold): not in the panel's HTML, left where it is.
const homelabIsOwn = (n) => n?.nodeType === 1 && n.matches("#pf-style, .pf-sense, .pf-fold");
const HOMELAB_KEYS = ["data-tab", "data-detail", "data-id", "data-entity", "data-key", "data-k"];
const homelabKeyOf = (n) => {
  if (n.nodeType !== 1) return null;
  for (const k of HOMELAB_KEYS) {
    const v = n.getAttribute(k);
    if (v != null) return `${k}=${v}`;
  }
  return null;
};


// A form control shows the value of the new markup, but a text being typed is left alone.
const homelabSyncControl = (a, b) => {
  if (a.nodeName === "SELECT") {
    if (a.value !== b.value) a.value = b.value;
  } else if (a.nodeName === "INPUT" || a.nodeName === "TEXTAREA") {
    if (a.type === "checkbox" || a.type === "radio") a.checked = b.checked;
    else if (a.value !== b.value && (a.type === "range" || a.getRootNode().activeElement !== a)) a.value = b.value;
  }
};

const homelabPatchNode = (a, b) => {
  if (a.nodeType !== 1) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  // The detailed sections draw themselves: their places are filled by homelabMount
  if (a.classList.contains("hl-modules") && b.classList.contains("hl-modules")) return;
  for (const { name, value } of b.attributes) {
    // The classes of the folded bar stay
    const wanted = name === "class" ? [value.trim(), ...[...a.classList].filter((c) => c.startsWith("pf-"))].join(" ") : value;
    if (a.getAttribute(name) !== wanted) a.setAttribute(name, wanted);
  }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  // A custom element drawn empty fills itself: what it holds is its own.
  if (b.childNodes.length || !a.localName.includes("-")) homelabMorphChildren(a, b);
  homelabSyncControl(a, b);
};

// A key only counts when it is unique among the siblings (three buttons of one device share its data-entity): the
// others are matched by position and tag.
const homelabUniqueKeys = (nodes) => {
  const seen = new Map();
  const name = (n) => {
    const k = homelabKeyOf(n);
    return k == null ? null : `${n.nodeName}|${k}`;
  };
  for (const n of nodes) seen.set(name(n), (seen.get(name(n)) ?? 0) + 1);
  return (n) => (seen.get(name(n)) === 1 ? name(n) : null);
};

const homelabMorphChildren = (from, to) => {
  const old = [...from.childNodes].filter((n) => !homelabIsOwn(n));
  const fresh = [...to.childNodes];
  const oldKey = homelabUniqueKeys(old);
  const newKey = homelabUniqueKeys(fresh);
  const keyed = new Map(old.map((n) => [oldKey(n), n]));
  const used = new Set();
  let cursor = 0;
  let prev = null;
  for (const n of fresh) {
    const k = newKey(n);
    let match = k == null ? null : keyed.get(k);
    if (k == null) {
      while (cursor < old.length && (used.has(old[cursor]) || oldKey(old[cursor]) != null)) cursor++;
      if (old[cursor]?.nodeName === n.nodeName) match = old[cursor++];
    }
    if (match) {
      used.add(match);
      homelabPatchNode(match, n);
    } else match = n;
    // Where it goes: right after the previous node, the panel's own nodes staying where they are.
    let ref = prev ? prev.nextSibling : from.firstChild;
    while (homelabIsOwn(ref)) ref = ref.nextSibling;
    if (ref !== match) from.insertBefore(match, ref);
    prev = match;
  }
  for (const n of old) if (!used.has(n) && n.parentNode === from) n.remove();
};

/** The content of `el` brought in line with `html`, in place. */
export const homelabMorph = (el, html) => {
  const next = document.createElement("template");
  next.innerHTML = html;
  homelabMorphChildren(el, next.content);
};
