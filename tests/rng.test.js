import { describe, it, expect } from 'vitest';
import { barajar, nuevoId } from '../src/game/rng.js';

describe('barajar', () => {
  it('devuelve una permutación sin mutar la lista original', () => {
    const original = [1, 2, 3, 4, 5];
    const barajada = barajar(original);
    expect(original).toEqual([1, 2, 3, 4, 5]);
    expect([...barajada].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('con un azar casi 1 conserva el orden (permite tests deterministas)', () => {
    expect(barajar(['a', 'b', 'c'], () => 0.999999)).toEqual(['a', 'b', 'c']);
  });

  it('con un azar 0 rota los elementos', () => {
    expect(barajar(['a', 'b', 'c'], () => 0)).toEqual(['b', 'c', 'a']);
  });

  it('acepta listas vacías', () => {
    expect(barajar([])).toEqual([]);
  });
});

describe('nuevoId', () => {
  it('genera ids distintos', () => {
    const ids = new Set(Array.from({ length: 50 }, nuevoId));
    expect(ids.size).toBe(50);
  });
});
