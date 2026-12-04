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
