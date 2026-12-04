import { h } from '../dom.js';

/** Botón que abre la cámara o la galería (sin `capture`, así el móvil deja elegir entre las dos). */
export function botonFoto({ etiqueta, alElegir, etiquetaAccesible }) {
  const input = h('input', {
    type: 'file',
    accept: 'image/*',
    class: 'oculto',
    'aria-label': etiquetaAccesible,
    onChange: () => {
      const archivo = input.files?.[0];
      input.value = '';
      if (archivo) alElegir(archivo);
    },
  });
  return h('label', { class: 'boton boton-mini boton-secundario' }, etiqueta, input);
}
