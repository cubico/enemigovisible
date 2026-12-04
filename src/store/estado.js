import { FASES } from '../game/partida.js';

export const CLAVE_ACTUAL = 'ev:partida-actual';
export const CLAVE_HISTORICO = 'ev:historico';

const FASES_CONOCIDAS = new Set(Object.values(FASES));

function esPartidaValida(x) {
  return (
    x != null &&
    typeof x === 'object' &&
    typeof x.id === 'string' &&
    Array.isArray(x.regalos) &&
    Array.isArray(x.personas) &&
    FASES_CONOCIDAS.has(x.fase)
  );
}

function localStorageSeguro() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Partida en curso e histórico en `storage` (localStorage por defecto).
 * Si el almacenamiento no está o falla, todo sigue funcionando en memoria y `disponible` pasa a false.
 */
export function crearAlmacen(storage = localStorageSeguro()) {
  let disponible = storage != null;

  const leer = (clave, defecto) => {
    if (!storage) return defecto;
    try {
      const texto = storage.getItem(clave);
      return texto ? JSON.parse(texto) : defecto;
    } catch (error) {
      if (!(error instanceof SyntaxError)) disponible = false;
      return defecto;
    }
  };

  const leerHistorico = () => {
    const lista = leer(CLAVE_HISTORICO, []);
    return Array.isArray(lista) ? lista : [];
  };

  const escribir = (clave, valor) => {
    if (!storage) return false;
    try {
      storage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch {
      disponible = false;
      return false;
    }
  };

  const borrar = (clave) => {
    if (!storage) return;
    try {
      storage.removeItem(clave);
    } catch {
      disponible = false;
    }
  };

  return {
    get disponible() {
      return disponible;
    },
    cargarActual() {
      const actual = leer(CLAVE_ACTUAL, null);
      return esPartidaValida(actual) ? actual : null;
    },
    guardarActual: (partida) => escribir(CLAVE_ACTUAL, partida),
    historico: leerHistorico,
    archivar(partida) {
      const resto = leerHistorico().filter((p) => p.id !== partida.id);
      const ok = escribir(CLAVE_HISTORICO, [partida, ...resto]);
      if (ok) borrar(CLAVE_ACTUAL);
      return ok;
    },
  };
}
