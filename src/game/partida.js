import { barajar, cryptoRandom, nuevoId } from './rng.js';

export const FASES = Object.freeze({
  CONFIG: 'config',
  PERSONA: 'persona',
  REGALO: 'regalo',
  DECISION: 'decision',
  REVANCHA: 'revancha',
  FIN: 'fin',
});

const MIN_PERSONAS = 2;

const ahoraISO = () => new Date().toISOString();
const renumerar = (lista) => lista.map((x, i) => ({ ...x, numero: i + 1 }));

function exigirFase(p, ...fases) {
  if (!fases.includes(p.fase)) throw new Error(`Acción no válida en la fase «${p.fase}»`);
}

function limpiarNombre(nombre) {
  const limpio = String(nombre ?? '').trim();
  if (!limpio) throw new Error('La persona necesita un nombre');
  return limpio;
}

export function crearPartida({ id = nuevoId(), ts = ahoraISO() } = {}) {
  return {
    id,
    creada: ts,
    terminada: null,
    regalos: [],
    personas: [],
    orden: [],
    asignacion: {},
    sobrantes: [],
    turno: 0,
    fase: FASES.CONFIG,
    abiertos: [],
    revancha: null,
    historial: [],
  };
}

export function anadirRegalo(p, { id = nuevoId(), fotoId = null } = {}) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, regalos: renumerar([...p.regalos, { id, numero: 0, fotoId }]) };
}

export function editarRegalo(p, id, { fotoId }) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, regalos: p.regalos.map((r) => (r.id === id ? { ...r, fotoId } : r)) };
}

export function quitarRegalo(p, id) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, regalos: renumerar(p.regalos.filter((r) => r.id !== id)) };
}

export function anadirPersona(p, { nombre, id = nuevoId(), fotoId = null }) {
  exigirFase(p, FASES.CONFIG);
  const persona = { id, numero: 0, nombre: limpiarNombre(nombre), fotoId };
  return { ...p, personas: renumerar([...p.personas, persona]) };
}

export function editarPersona(p, id, { nombre, fotoId } = {}) {
  exigirFase(p, FASES.CONFIG);
  return {
    ...p,
    personas: p.personas.map((x) => {
      if (x.id !== id) return x;
      return {
        ...x,
        ...(nombre !== undefined && { nombre: limpiarNombre(nombre) }),
        ...(fotoId !== undefined && { fotoId }),
      };
    }),
  };
}

export function quitarPersona(p, id) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, personas: renumerar(p.personas.filter((x) => x.id !== id)) };
}

/** Texto con el motivo por el que no se puede empezar, o `null` si se puede. */
export function motivoNoEmpezar(p) {
  if (p.personas.length < MIN_PERSONAS) return `Hacen falta al menos ${MIN_PERSONAS} personas`;
  if (p.regalos.length < p.personas.length) {
    return `Faltan regalos: hay ${p.regalos.length} para ${p.personas.length} personas`;
  }
  return null;
}

// ── Consultas ────────────────────────────────────────────────────────────────

export const hayRegalosDeMas = (p) => p.regalos.length > p.personas.length;
export const regalosDeMas = (p) => Math.max(0, p.regalos.length - p.personas.length);
export const buscarPersona = (p, id) => p.personas.find((x) => x.id === id) ?? null;
export const buscarRegalo = (p, id) => p.regalos.find((r) => r.id === id) ?? null;
export const puedeCambiar = (p) => p.fase === FASES.DECISION && p.turno > 0;
export const sobrantesSinAbrir = (p) => p.sobrantes.filter((s) => !s.abierto).map((s) => s.regaloId);

/** En la revancha juega la primera persona; en el resto, la del turno. */
export function personaActualId(p) {
  return p.fase === FASES.REVANCHA ? p.orden[0] : p.orden[p.turno];
}

/** Regalos por los que puede cambiar la persona actual: los ya abiertos de otras personas. */
export function opcionesCambio(p) {
  exigirFase(p, FASES.DECISION, FASES.REVANCHA);
  const actual = personaActualId(p);
  const yaAbrieron = p.fase === FASES.REVANCHA ? p.orden : p.orden.slice(0, p.turno);
  return yaAbrieron
    .filter((id) => id !== actual)
    .map((personaId) => ({ personaId, regaloId: p.asignacion[personaId] }));
}

// ── Transiciones ─────────────────────────────────────────────────────────────

const intercambiar = (asignacion, a, b) => ({ ...asignacion, [a]: asignacion[b], [b]: asignacion[a] });
const terminar = (p, ts) => ({ ...p, fase: FASES.FIN, terminada: ts });

function avanzar(p, ts) {
  const turno = p.turno + 1;
  if (turno < p.orden.length) return { ...p, turno, fase: FASES.PERSONA };
  if (hayRegalosDeMas(p)) return { ...p, turno, fase: FASES.REVANCHA };
  return terminar({ ...p, turno }, ts);
}

/** Sortea en secreto el orden de las personas y el reparto de regalos. */
export function empezar(p, random = cryptoRandom) {
  exigirFase(p, FASES.CONFIG);
  const motivo = motivoNoEmpezar(p);
  if (motivo) throw new Error(motivo);
  const orden = barajar(p.personas.map((x) => x.id), random);
  const regalos = barajar(p.regalos.map((r) => r.id), random);
  return {
    ...p,
    orden,
    asignacion: Object.fromEntries(orden.map((personaId, i) => [personaId, regalos[i]])),
    sobrantes: regalos.slice(orden.length).map((regaloId) => ({ regaloId, abierto: false })),
    turno: 0,
    fase: FASES.PERSONA,
  };
}

export function revelarPersona(p) {
  exigirFase(p, FASES.PERSONA);
  return { ...p, fase: FASES.REGALO };
}

export function abrirRegalo(p, ts = ahoraISO()) {
  exigirFase(p, FASES.REGALO);
  const personaId = personaActualId(p);
  const regaloId = p.asignacion[personaId];
  return {
    ...p,
    fase: FASES.DECISION,
    abiertos: [...p.abiertos, regaloId],
    historial: [...p.historial, { tipo: 'abre', personaId, regaloId, ts }],
  };
}

export function aceptar(p, ts = ahoraISO()) {
  exigirFase(p, FASES.DECISION);
  return avanzar(p, ts);
}

export function cambiar(p, otraPersonaId, ts = ahoraISO()) {
  exigirFase(p, FASES.DECISION);
  if (!puedeCambiar(p)) throw new Error('Este turno no puede cambiar de regalo');
  if (!opcionesCambio(p).some((o) => o.personaId === otraPersonaId)) {
    throw new Error('Solo se puede cambiar por un regalo ya abierto');
  }
  const personaId = personaActualId(p);
  return avanzar(
    {
      ...p,
      asignacion: intercambiar(p.asignacion, personaId, otraPersonaId),
      historial: [...p.historial, { tipo: 'cambio', personaId, conPersonaId: otraPersonaId, ts }],
    },
    ts,
  );
}

export function sortearRevancha(p, { random = cryptoRandom, ts = ahoraISO() } = {}) {
  exigirFase(p, FASES.REVANCHA);
  if (p.revancha) throw new Error('La revancha ya está sorteada');
  const candidatos = sobrantesSinAbrir(p);
  const regaloId = candidatos[Math.floor(random() * candidatos.length)];
  return {
    ...p,
    revancha: { regaloId },
    abiertos: [...p.abiertos, regaloId],
    sobrantes: p.sobrantes.map((s) => (s.regaloId === regaloId ? { ...s, abierto: true } : s)),
    historial: [...p.historial, { tipo: 'revancha', personaId: p.orden[0], regaloId, ts }],
  };
}

/** opcion: 'nuevo' (se queda el sorteado), 'mio' (conserva el suyo) o 'cambio' (con otra persona). */
export function resolverRevancha(p, opcion, { otraPersonaId, ts = ahoraISO() } = {}) {
  exigirFase(p, FASES.REVANCHA);
  if (!p.revancha) throw new Error('Primero hay que sortear la revancha');
  const primera = p.orden[0];
  const mio = p.asignacion[primera];
  const nuevo = p.revancha.regaloId;

  const decision = { tipo: 'decisionRevancha', personaId: primera, opcion, ts };

  if (opcion === 'mio') return terminar({ ...p, historial: [...p.historial, decision] }, ts);
  if (opcion === 'nuevo') {
    return terminar(
      {
        ...p,
        historial: [...p.historial, decision],
        asignacion: { ...p.asignacion, [primera]: nuevo },
        sobrantes: p.sobrantes.map((s) => (s.regaloId === nuevo ? { regaloId: mio, abierto: true } : s)),
      },
      ts,
    );
  }
  if (opcion === 'cambio') {
    if (!opcionesCambio(p).some((o) => o.personaId === otraPersonaId)) {
      throw new Error('Solo se puede cambiar con otra persona');
    }
    return terminar(
      {
        ...p,
        asignacion: intercambiar(p.asignacion, primera, otraPersonaId),
        historial: [...p.historial, { tipo: 'cambio', personaId: primera, conPersonaId: otraPersonaId, ts }],
      },
      ts,
    );
  }
  throw new Error(`Opción de revancha desconocida: ${opcion}`);
}

// ── Resultado ────────────────────────────────────────────────────────────────

export function resultado(p) {
  return {
    reparto: [...p.personas]
      .sort((a, b) => a.numero - b.numero)
      .map((persona) => ({ persona, regalo: buscarRegalo(p, p.asignacion[persona.id]) })),
    sobrantes: p.sobrantes.map((s) => ({ regalo: buscarRegalo(p, s.regaloId), abierto: s.abierto })),
  };
}

/** Datos para descargar en JSON (sin fotos). */
export function exportable(p) {
  const { reparto, sobrantes } = resultado(p);
  return {
    id: p.id,
    creada: p.creada,
    terminada: p.terminada,
    reparto: reparto.map(({ persona, regalo }) => ({
      persona: persona.nombre,
      numeroPersona: persona.numero,
      regalo: regalo?.numero ?? null,
    })),
    sobrantes: sobrantes.map(({ regalo, abierto }) => ({ regalo: regalo?.numero ?? null, abierto })),
    cambios: p.historial
      .filter((h) => h.tipo === 'cambio')
      .map((h) => ({
        persona: buscarPersona(p, h.personaId)?.nombre ?? null,
        con: buscarPersona(p, h.conPersonaId)?.nombre ?? null,
        ts: h.ts,
      })),
  };
}
