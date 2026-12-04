import { it, expect } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { abrirFotos } from '../src/store/fotos.js';

it('guarda, lee y borra fotos', async () => {
  const fotos = abrirFotos(new IDBFactory());
  expect(await fotos.guardar('f1', 'datos-de-imagen')).toBe('f1');
  expect(await fotos.leer('f1')).toBe('datos-de-imagen');
  await fotos.borrar('f1');
  expect(await fotos.leer('f1')).toBeUndefined();
});

it('sin IndexedDB las operaciones fallan con un error claro', async () => {
  const fotos = abrirFotos(null);
  await expect(fotos.guardar('f1', 'x')).rejects.toThrow('fotos');
});
