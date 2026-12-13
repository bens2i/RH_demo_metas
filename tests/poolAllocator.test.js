// poolAllocator.test.js — Testes de conservação matemática do pool (< R$ 0,01)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { allocatePool } from '../src/engine/poolAllocator.js';

describe('poolAllocator — modos LIVRE, CAP_ORCAMENTARIO e POOL_EXATO', () => {
  it('modo LIVRE mantém fator_pool = 1 e arredonda em 2 casas', () => {
    const res = allocatePool([1000.126, 2000.334, 0], { modo_pool: 'LIVRE', pool_valor: 500 });
    assert.equal(res.fator_pool, 1);
    assert.deepEqual(res.bonus_finais, [1000.13, 2000.33, 0]);
  });

  it('modo CAP_ORCAMENTARIO não altera quando soma <= pool_valor', () => {
    const res = allocatePool([1000, 2000, 3000], { modo_pool: 'CAP_ORCAMENTARIO', pool_valor: 10000 });
    assert.equal(res.fator_pool, 1);
    assert.deepEqual(res.bonus_finais, [1000, 2000, 3000]);
  });

  it('modo CAP_ORCAMENTARIO limita ao pool_valor com conservação exata', () => {
    const pool = 10000;
    const res = allocatePool([5000, 5000, 5000], { modo_pool: 'CAP_ORCAMENTARIO', pool_valor: pool });
    const soma = res.bonus_finais.reduce((a, b) => a + b, 0);
    assert.ok(soma <= pool + 0.009);
    assert.ok(Math.abs(soma - pool) < 0.01);
  });

  it('modo POOL_EXATO conserva pool_valor (< R$ 0,01) mesmo com dízimas periódicas', () => {
    const pool = 100000.01;
    const valores = [1000, 1000, 1000, 1000, 1000, 1000, 1000, 0];
    const res = allocatePool(valores, { modo_pool: 'POOL_EXATO', pool_valor: pool });
    const soma = res.bonus_finais.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(soma - pool) < 0.01);
    assert.equal(res.bonus_finais[7], 0);
  });

  it('modo POOL_EXATO com soma_proporcional = 0 retorna zeros e fator 0', () => {
    const res = allocatePool([0, 0, 0], { modo_pool: 'POOL_EXATO', pool_valor: 50000 });
    assert.equal(res.fator_pool, 0);
    assert.deepEqual(res.bonus_finais, [0, 0, 0]);
  });
});
