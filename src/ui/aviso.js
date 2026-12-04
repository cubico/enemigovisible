import { h } from './dom.js';

const DURACION_AVISO_MS = 3500;

export function avisar(texto) {
  const aviso = h('div', { class: 'aviso', role: 'status' }, texto);
  document.body.append(aviso);
  setTimeout(() => aviso.remove(), DURACION_AVISO_MS);
}
