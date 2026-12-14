// Keep interactive elements mounted when their contents have not changed.
// This also keeps a touch or keyboard focus on the same physical button.
const values = new WeakMap();
export function markup(node, html) {
  if (values.get(node) === html) return;
  node.innerHTML = html;
  values.set(node, html);
}

export function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
