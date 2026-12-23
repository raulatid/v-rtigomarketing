/** A piece of the drawing: nothing anybody can reach or hear. */
export function part(className: string, ...children: Node[]): HTMLElement {
  const element = document.createElement('div')
  element.className = className
  element.ariaHidden = 'true'
  element.append(...children)
  return element
}

/** A copy of something of the page is nobody: no id, name or role is there twice. */
export function nameless(copy: HTMLElement): void {
  for (const node of [copy, ...copy.querySelectorAll('[id], [name], [role], [for]')]) {
    for (const name of ['id', 'name', 'role', 'for', 'aria-modal', 'aria-labelledby']) node.removeAttribute(name)
  }
}
