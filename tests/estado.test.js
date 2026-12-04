import { describe, it, expect } from 'vitest';
import { crearAlmacen, CLAVE_ACTUAL } from '../src/store/estado.js';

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
const partida = (id) => ({ id, fase: 'config', regalos: [] });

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
});
