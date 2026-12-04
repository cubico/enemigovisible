import { describe, it, expect } from 'vitest';
import * as J from '../src/game/partida.js';

const TS = '2026-12-24T20:00:00.000Z';
const nueva = () => J.crearPartida({ id: 'partida', ts: TS });

describe('crearPartida', () => {
  it('empieza vacía y en configuración', () => {
    expect(nueva()).toMatchObject({
      id: 'partida', creada: TS, terminada: null, fase: J.FASES.CONFIG,
      regalos: [], personas: [], orden: [], sobrantes: [], abiertos: [], revancha: null,
    });
  });
});

describe('regalos', () => {
  it('numera de forma correlativa', () => {
    let p = nueva();
    p = J.anadirRegalo(p, { id: 'a' });
    p = J.anadirRegalo(p, { id: 'b', fotoId: 'f1' });
    expect(p.regalos).toEqual([
      { id: 'a', numero: 1, fotoId: null },
      { id: 'b', numero: 2, fotoId: 'f1' },
    ]);
  });

  it('renumera al quitar', () => {
    let p = nueva();
    for (const id of ['a', 'b', 'c']) p = J.anadirRegalo(p, { id });
    p = J.quitarRegalo(p, 'a');
    expect(p.regalos.map((r) => [r.id, r.numero])).toEqual([['b', 1], ['c', 2]]);
  });

  it('cambia la foto sin mutar la partida original', () => {
    const p = J.anadirRegalo(nueva(), { id: 'a' });
    const q = J.editarRegalo(p, 'a', { fotoId: 'f9' });
    expect(q.regalos[0].fotoId).toBe('f9');
    expect(p.regalos[0].fotoId).toBeNull();
  });
});

describe('personas', () => {
  it('guarda el nombre sin espacios sobrantes', () => {
    const p = J.anadirPersona(nueva(), { id: 'x', nombre: '  Marta  ' });
    expect(p.personas).toEqual([{ id: 'x', numero: 1, nombre: 'Marta', fotoId: null }]);
  });

  it('rechaza un nombre vacío', () => {
    expect(() => J.anadirPersona(nueva(), { nombre: '   ' })).toThrow('nombre');
  });

  it('edita nombre y foto', () => {
    let p = J.anadirPersona(nueva(), { id: 'x', nombre: 'Marta' });
    p = J.editarPersona(p, 'x', { nombre: 'Marta G.', fotoId: 'f1' });
    expect(p.personas[0]).toEqual({ id: 'x', numero: 1, nombre: 'Marta G.', fotoId: 'f1' });
  });

  it('no deja un nombre vacío al editar', () => {
    const p = J.anadirPersona(nueva(), { id: 'x', nombre: 'Marta' });
    expect(() => J.editarPersona(p, 'x', { nombre: '' })).toThrow('nombre');
  });

  it('renumera al quitar', () => {
    let p = nueva();
    for (const id of ['x', 'y', 'z']) p = J.anadirPersona(p, { id, nombre: id });
    p = J.quitarPersona(p, 'y');
    expect(p.personas.map((x) => [x.id, x.numero])).toEqual([['x', 1], ['z', 2]]);
  });
});

describe('motivoNoEmpezar', () => {
  const con = (nPersonas, nRegalos) => {
    let p = nueva();
    for (let i = 0; i < nRegalos; i++) p = J.anadirRegalo(p);
    for (let i = 0; i < nPersonas; i++) p = J.anadirPersona(p, { nombre: `P${i}` });
    return p;
  };

  it('pide al menos 2 personas', () => {
    expect(J.motivoNoEmpezar(con(1, 3))).toMatch(/2 personas/);
  });

  it('pide al menos tantos regalos como personas', () => {
    expect(J.motivoNoEmpezar(con(3, 2))).toMatch(/Faltan regalos/);
  });

  it('deja empezar con los mismos o más regalos', () => {
    expect(J.motivoNoEmpezar(con(3, 3))).toBeNull();
    expect(J.motivoNoEmpezar(con(3, 5))).toBeNull();
  });
});
