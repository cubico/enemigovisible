import { h, pausa } from '../dom.js';
import * as J from '../../game/partida.js';
import { crearTragaperras } from '../components/tragaperras.js';
import { tarjetaPersona, tarjetaRegalo } from '../components/tarjetas.js';
import { selectorCambio } from '../components/selector-cambio.js';
import { avisar } from '../aviso.js';

const { FASES } = J;
const PAUSA_TRAS_GIRO_MS = 700;

export function pantallaJuego(ctx) {
  const p = ctx.partida;
  if (!p) return sinPartida(ctx);
  if (p.fase === FASES.PERSONA) return fasePersona(ctx, p);
  if (p.fase === FASES.REGALO) return faseRegalo(ctx, p);
  if (p.fase === FASES.DECISION) return faseDecision(ctx, p);
  if (p.fase === FASES.REVANCHA) return p.revancha ? faseRevanchaDecision(ctx, p) : faseRevanchaSorteo(ctx, p);
  return sinPartida(ctx);
}

// ── Utilidades ───────────────────────────────────────────────────────────────

function sinPartida(ctx) {
  return h(
    'main',
    { class: 'pantalla' },
    h('p', { class: 'ayuda' }, 'No hay ninguna partida en juego.'),
    h('button', { class: 'boton boton-primario', onClick: () => ctx.ir('inicio') }, 'Inicio'),
  );
}

/** Devuelve una función que dice si la pantalla actual sigue siendo la misma (para animaciones async). */
function vigente(ctx) {
  const id = ctx.renders;
  return () => ctx.renders === id;
}

const personaActual = (p) => J.buscarPersona(p, J.personaActualId(p));
const pantalla = (...hijos) => h('main', { class: 'pantalla pantalla-juego' }, ...hijos);
const marcador = (p) =>
  h('header', { class: 'cabecera' }, h('span', { class: 'chapa' }, `Turno ${Math.min(p.turno + 1, p.orden.length)} de ${p.orden.length}`));

function revelacion(p, persona) {
  if (p.turno > 0) return [h('p', { class: 'nombre-gigante entra' }, `¡Te toca, ${persona.nombre}!`)];
  if (J.hayRegalosDeMas(p)) {
    const n = J.regalosDeMas(p);
    return [
      h('p', { class: 'banner banner-salvado entra' }, `¡Hay ${n} ${n === 1 ? 'regalo' : 'regalos'} de más: hoy nadie pringa!`),
      h('p', { class: 'ayuda' }, `${persona.nombre}, abres primero, pero al final tendrás tu revancha.`),
    ];
  }
  return [
    h('p', { class: 'banner banner-pringado sacude' }, '💀 ¡EL MÁS PRINGADO! 💀'),
    h('p', { class: 'ayuda' }, `${persona.nombre}, abres primero y no podrás cambiar tu regalo.`),
  ];
}

// ── Fases ────────────────────────────────────────────────────────────────────

function fasePersona(ctx, p) {
  const persona = personaActual(p);
  const primero = p.turno === 0;
  const sigue = vigente(ctx);
  const slot = crearTragaperras();
  const zona = h('div', { class: 'zona-final' });
  const titulo = !primero ? '¡Siguiente víctima!' : J.hayRegalosDeMas(p) ? '¿Quién abre primero?' : '¿Quién será el MÁS PRINGADO?';
  const boton = h('button', { class: 'boton boton-primario boton-gigante' }, '¡Girar!');

  const girar = async () => {
    boton.hidden = true;
    try {
      const destino = p.personas.findIndex((x) => x.id === persona.id);
      await slot.girar(p.personas.length, (i) => tarjetaPersona(ctx.galeria, p.personas[i]), destino);
    } catch {
      avisar('La animación ha fallado, pero el sorteo sigue en pie.');
    }
    if (!sigue()) return;
    zona.replaceChildren(
      ...revelacion(p, persona),
      h(
        'button',
        { class: 'boton boton-primario boton-gigante entra', onClick: () => ctx.intentar(() => ctx.actualizar(J.revelarPersona(ctx.partida))) },
        'Tu regalo 🎁',
      ),
    );
  };

  boton.addEventListener('click', girar);
  zona.append(boton);
  if (primero) requestAnimationFrame(girar);
  return pantalla(marcador(p), h('h2', { class: 'titulo-pantalla' }, titulo), slot.el, zona);
}

function faseRegalo(ctx, p) {
  const persona = personaActual(p);
  const regaloId = p.asignacion[persona.id];
  const sigue = vigente(ctx);
  const slot = crearTragaperras();

  requestAnimationFrame(async () => {
    try {
      const destino = p.regalos.findIndex((r) => r.id === regaloId);
      await slot.girar(p.regalos.length, (i) => tarjetaRegalo(ctx.galeria, p.regalos[i]), destino);
      await pausa(PAUSA_TRAS_GIRO_MS);
    } catch {
      avisar('La animación ha fallado, pero el sorteo sigue en pie.');
    }
    if (sigue()) ctx.intentar(() => ctx.actualizar(J.abrirRegalo(ctx.partida)));
  });

  return pantalla(marcador(p), tarjetaPersona(ctx.galeria, persona, 'protagonista'), h('h2', { class: 'titulo-pantalla' }, 'Tu regalo es…'), slot.el);
}

function faseDecision(ctx, p) {
  const persona = personaActual(p);
  const regalo = J.buscarRegalo(p, p.asignacion[persona.id]);
  const zona = h('div', { class: 'zona-final' });
  const aceptar = () => ctx.intentar(() => ctx.actualizar(J.aceptar(ctx.partida)));

  const botones = () => {
    if (p.turno === 0) {
      const sobran = J.hayRegalosDeMas(p);
      return [
        h('button', { class: 'boton boton-primario boton-gigante', onClick: aceptar }, sobran ? 'Te gusta (por ahora)' : 'Te gusta… (qué remedio)'),
        sobran && h('p', { class: 'ayuda' }, 'Al final tendrás tu revancha.'),
      ];
    }
    return [
      h('button', { class: 'boton boton-verde boton-gigante', onClick: aceptar }, '👍 Te gusta'),
      h('button', { class: 'boton boton-peligro boton-gigante', onClick: mostrarRueda }, '👎 No te gusta, cámbialo'),
    ];
  };
  const mostrarBotones = () => zona.replaceChildren(...botones().filter(Boolean));
  const mostrarRueda = () =>
    zona.replaceChildren(
      selectorCambio(
        ctx,
        p,
        J.opcionesCambio(p),
        (personaId) => ctx.intentar(() => ctx.actualizar(J.cambiar(ctx.partida, personaId))),
        mostrarBotones,
      ),
    );

  mostrarBotones();
  return pantalla(
    marcador(p),
    tarjetaPersona(ctx.galeria, persona, 'protagonista'),
    h('h2', { class: 'titulo-pantalla entra' }, '¡Ya puedes recoger tu regalo!'),
    tarjetaRegalo(ctx.galeria, regalo, 'grande entra'),
    zona,
  );
}

function faseRevanchaSorteo(ctx, p) {
  const persona = personaActual(p);
  const candidatos = J.sobrantesSinAbrir(p);
  const sigue = vigente(ctx);
  const slot = crearTragaperras();
  const boton = h('button', { class: 'boton boton-primario boton-gigante' }, '¡Girar sobrantes!');

  boton.addEventListener('click', async () => {
    boton.hidden = true;
    let nueva;
    try {
      nueva = J.sortearRevancha(ctx.partida);
    } catch (error) {
      avisar(error.message);
      return;
    }
    // Se guarda antes de animar: una recarga a mitad de giro no puede repetir el sorteo.
    ctx.partida = nueva;
    ctx.almacen.guardarActual(nueva);
    try {
      const destino = candidatos.indexOf(nueva.revancha.regaloId);
      await slot.girar(candidatos.length, (i) => tarjetaRegalo(ctx.galeria, J.buscarRegalo(p, candidatos[i])), destino);
      await pausa(PAUSA_TRAS_GIRO_MS);
    } catch {
      avisar('La animación ha fallado, pero el sorteo sigue en pie.');
    }
    if (sigue()) ctx.actualizar(nueva);
  });

  const n = candidatos.length;
  return pantalla(
    h('h2', { class: 'titulo-pantalla titulo-gigante' }, `¡Revancha de ${persona.nombre}!`),
    tarjetaPersona(ctx.galeria, persona, 'protagonista'),
    h('p', { class: 'ayuda' }, `${n === 1 ? 'Queda 1 regalo' : `Quedan ${n} regalos`} sin abrir. Te toca uno al azar.`),
    slot.el,
    boton,
  );
}

function faseRevanchaDecision(ctx, p) {
  const persona = personaActual(p);
  const mio = J.buscarRegalo(p, p.asignacion[persona.id]);
  const nuevo = J.buscarRegalo(p, p.revancha.regaloId);
  const zona = h('div', { class: 'zona-final' });
  const resolver = (opcion, extra = {}) => ctx.intentar(() => ctx.actualizar(J.resolverRevancha(ctx.partida, opcion, extra)));

  const mostrarBotones = () =>
    zona.replaceChildren(
      h('button', { class: 'boton boton-verde boton-gigante', onClick: () => resolver('nuevo') }, 'Me quedo el nuevo'),
      h('button', { class: 'boton boton-primario boton-gigante', onClick: () => resolver('mio') }, 'Me quedo el mío'),
      h('button', { class: 'boton boton-peligro boton-gigante', onClick: mostrarRueda }, 'Cambio con otro'),
    );
  const mostrarRueda = () =>
    zona.replaceChildren(
      selectorCambio(ctx, p, J.opcionesCambio(p), (otraPersonaId) => resolver('cambio', { otraPersonaId }), mostrarBotones),
    );

  mostrarBotones();
  return pantalla(
    h('h2', { class: 'titulo-pantalla' }, `¡Revancha de ${persona.nombre}!`),
    h(
      'div',
      { class: 'comparar entra' },
      h('figure', {}, tarjetaRegalo(ctx.galeria, mio, 'mini'), h('figcaption', {}, 'El tuyo')),
      h('span', { class: 'versus', 'aria-hidden': 'true' }, 'VS'),
      h('figure', {}, tarjetaRegalo(ctx.galeria, nuevo, 'mini'), h('figcaption', {}, 'El nuevo')),
    ),
    zona,
  );
}
