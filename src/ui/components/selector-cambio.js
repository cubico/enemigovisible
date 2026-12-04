import { h, movimientoReducido } from '../dom.js';
import * as J from '../../game/partida.js';
import { crearRueda } from './rueda.js';
import { tarjetaPersona, tarjetaRegalo } from './tarjetas.js';

/** Rueda con los regalos ya abiertos y quién los tiene, más los botones «Volver» y «Cambio». */
export function selectorCambio(ctx, p, opciones, alCambiar, alVolver) {
  const rueda = crearRueda(opciones, ({ personaId, regaloId }) =>
    h(
      'div',
      { class: 'opcion-cambio' },
      tarjetaRegalo(ctx.galeria, J.buscarRegalo(p, regaloId), 'mini'),
      h('span', { class: 'flecha', 'aria-hidden': 'true' }, '←'),
      tarjetaPersona(ctx.galeria, J.buscarPersona(p, personaId), 'mini'),
    ),
  );
  /** Espera a que la rueda se pare para no cambiar por el regalo que pasaba por el centro. */
  async function cambiar(evento) {
    const boton = evento.currentTarget;
    if (boton.disabled) return;
    boton.disabled = true;
    const elegido = await rueda.valorFinal();
    alCambiar(elegido.personaId);
  }
  const seccion = h(
    'section',
    { class: 'selector-cambio entra', 'aria-label': 'Elige el regalo por el que cambiar' },
    h('h3', { class: 'subtitulo' }, '¿Cuál te quedas?'),
    rueda.el,
    h(
      'div',
      { class: 'fila-botones' },
      h('button', { class: 'boton boton-secundario', onClick: alVolver }, '← Volver'),
      h('button', { class: 'boton boton-primario', onClick: cambiar }, '🔄 Cambio'),
    ),
  );
  // En el móvil la rueda queda bajo el regalo: se lleva a la vista al aparecer.
  requestAnimationFrame(() => seccion.scrollIntoView({ block: 'end', behavior: movimientoReducido() ? 'auto' : 'smooth' }));
  return seccion;
}
