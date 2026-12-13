// curve.test.js — Testes de piso, linearidade, aceleração e teto

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_CURVA } from '../src/data/constants.js';
import { calculateCurveFactor } from '../src/engine/curve.js';

describe('curve — cálculo da curva de aceleração', () => {
  it('retorna 0 e abaixo_piso=true quando atingimento < piso', () => {
    const res = calculateCurveFactor(79.9, DEFAULT_CURVA);
    assert.equal(res.fator_curva, 0);
    assert.equal(res.abaixo_piso, true);
    assert.equal(res.atingiu_teto, false);
  });

  it('interpola linearmente entre piso (80 -> 0.80) e alvo (100 -> 1.00)', () => {
    assert.equal(calculateCurveFactor(80, DEFAULT_CURVA).fator_curva, 0.8);
    assert.equal(calculateCurveFactor(90, DEFAULT_CURVA).fator_curva, 0.9);
    assert.equal(calculateCurveFactor(100, DEFAULT_CURVA).fator_curva, 1.0);
  });

  it('aplica acelerador de 1.5 acima do alvo até o teto (120 -> 1.30)', () => {
    const r110 = calculateCurveFactor(110, DEFAULT_CURVA);
    assert.equal(r110.fator_curva, 1.15);
    assert.equal(r110.atingiu_teto, false);

    const r120 = calculateCurveFactor(120, DEFAULT_CURVA);
    assert.equal(r120.fator_curva, 1.3);
    assert.equal(r120.atingiu_teto, false);
  });

  it('trava no fator_teto e marca atingiu_teto=true quando atingimento > teto', () => {
    const r135 = calculateCurveFactor(135, DEFAULT_CURVA);
    assert.equal(r135.fator_curva, 1.3);
    assert.equal(r135.atingiu_teto, true);
    assert.equal(r135.abaixo_piso, false);
  });

  it('lança erro se piso > alvo ou alvo > teto', () => {
    assert.throws(() => calculateCurveFactor(100, { ...DEFAULT_CURVA, piso: 105, alvo: 100 }));
    assert.throws(() => calculateCurveFactor(100, { ...DEFAULT_CURVA, alvo: 130, teto: 120 }));
  });
});
