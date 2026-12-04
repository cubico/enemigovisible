/**
 * Crea un elemento DOM. `props`: `class`, `style`, atributos y manejadores `onClick`, `onChange`…
 * Los hijos de texto se insertan como texto (nunca como HTML).
 */
export function h(tag, props = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [clave, valor] of Object.entries(props ?? {})) {
    if (valor == null || valor === false) continue;
    if (clave.startsWith('on') && typeof valor === 'function') {
      el.addEventListener(clave.slice(2).toLowerCase(), valor);
    } else if (clave === 'class') {
      el.className = valor;
    } else if (clave === 'style') {
      el.style.cssText = valor;
    } else {
      el.setAttribute(clave, valor === true ? '' : String(valor));
    }
  }
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo == null || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : String(hijo));
  }
  return el;
}

export function montar(raiz, nodo) {
  raiz.replaceChildren(nodo);
}

export const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

export const movimientoReducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
