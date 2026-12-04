import { describe, it, expect } from 'vitest';
import { crearAlmacen, CLAVE_ACTUAL, CLAVE_HISTORICO } from '../src/store/estado.js';

function storageFalso() {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => { datos.set(k, String(v)); },
    removeItem: (k) => { datos.delete(k); },
  };
}
const storageRoto = {
  getItem() { throw new Error('bloqueado'); },
  setItem() { throw new Error('lleno'); },
  removeItem() { throw new Error('bloqueado'); },
};
const partida = (id) => ({ id, fase: 'config', regalos: [], personas: [] });

describe('crearAlmacen', () => {
  it('guarda y recupera la partida actual', () => {
    const almacen = crearAlmacen(storageFalso());
    expect(almacen.cargarActual()).toBeNull();
    expect(almacen.guardarActual(partida('x'))).toBe(true);
    expect(almacen.cargarActual()).toEqual(partida('x'));
    expect(almacen.disponible).toBe(true);
  });

  it('archivar la pone la primera del histórico y borra la actual', () => {
    const almacen = crearAlmacen(storageFalso());
    almacen.archivar(partida('a'));
    almacen.guardarActual(partida('b'));
    expect(almacen.archivar(partida('b'))).toBe(true);
    expect(almacen.historico().map((p) => p.id)).toEqual(['b', 'a']);
    expect(almacen.cargarActual()).toBeNull();
  });

  it('archivar dos veces la misma partida no la duplica', () => {
    const almacen = crearAlmacen(storageFalso());
    almacen.archivar(partida('a'));
    almacen.archivar(partida('a'));
    expect(almacen.historico()).toHaveLength(1);
  });

  it('ignora un JSON corrupto sin dejar de estar disponible', () => {
    const storage = storageFalso();
    storage.setItem(CLAVE_ACTUAL, '{roto');
    const almacen = crearAlmacen(storage);
    expect(almacen.cargarActual()).toBeNull();
    expect(almacen.disponible).toBe(true);
  });

  it('si el almacenamiento falla, sigue funcionando sin guardar', () => {
    const almacen = crearAlmacen(storageRoto);
    expect(almacen.cargarActual()).toBeNull();
    expect(almacen.guardarActual(partida('x'))).toBe(false);
    expect(almacen.historico()).toEqual([]);
    expect(almacen.disponible).toBe(false);
  });

  it('sin almacenamiento no guarda nada', () => {
    const almacen = crearAlmacen(null);
    expect(almacen.guardarActual(partida('x'))).toBe(false);
    expect(almacen.disponible).toBe(false);
  });

  it('si falla escribir el histórico, conserva la partida actual', () => {
    const base = storageFalso();
    const storage = {
      ...base,
      setItem(k, v) {
        if (k === CLAVE_HISTORICO) throw new Error('lleno');
        base.setItem(k, v);
      },
    };
    const almacen = crearAlmacen(storage);
    almacen.guardarActual(partida('b'));
    expect(almacen.archivar(partida('b'))).toBe(false);
    expect(almacen.cargarActual()).toEqual(partida('b'));
  });

  it('un histórico que no es un array se trata como vacío', () => {
    const storage = storageFalso();
    storage.setItem(CLAVE_HISTORICO, '{"a":1}');
    const almacen = crearAlmacen(storage);
    expect(almacen.historico()).toEqual([]);
    expect(almacen.archivar(partida('a'))).toBe(true);
    expect(almacen.historico().map((p) => p.id)).toEqual(['a']);
  });

  describe('cargarActual valida la forma', () => {
    const cargar = (valor) => {
      const storage = storageFalso();
      storage.setItem(CLAVE_ACTUAL, JSON.stringify(valor));
      return crearAlmacen(storage).cargarActual();
    };
    it.each([
      ['un número', 5],
      ['un array', []],
      ['sin id', { ...partida('x'), id: undefined }],
      ['id no string', { ...partida('x'), id: 7 }],
      ['regalos no array', { ...partida('x'), regalos: {} }],
      ['personas no array', { ...partida('x'), personas: null }],
      ['fase desconocida', { ...partida('x'), fase: 'inventada' }],
    ])('devuelve null con %s', (_, valor) => {
      expect(cargar(valor)).toBeNull();
    });
  });
});
