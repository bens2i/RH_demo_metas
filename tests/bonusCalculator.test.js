// bonusCalculator.test.js — Testes ponta a ponta (gatilhos, 3 níveis, outliers)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultParams, FLAGS_OUTLIER } from '../src/data/constants.js';
import { getDemoEmployees } from '../src/data/demoDataset.js';
import { calculateBonus } from '../src/engine/bonusCalculator.js';

describe('bonusCalculator — ponta a ponta na base demo', () => {
  it('calcula os 30 colaboradores sem NaN, Infinity ou valores negativos', () => {
    const employees = getDemoEmployees();
    const params = createDefaultParams();
    const { items, summary } = calculateBonus(employees, params);

    assert.equal(items.length, 30);
    assert.equal(summary.total_colaboradores, 30);

    for (const item of items) {
      assert.equal(Number.isFinite(item.bonus_final), true);
      assert.ok(item.bonus_final >= 0);
      for (const flag of item.flags_outlier) {
        assert.ok(FLAGS_OUTLIER.includes(flag), `Flag fora da lista fechada: ${flag}`);
      }
    }

    const somaItens = Math.round(items.reduce((a, b) => a + b.bonus_final, 0) * 100) / 100;
    assert.equal(somaItens, summary.total_bonus);
  });

  it('trava bônus em modo ZERAR_TUDO quando gatilho corporativo falha', () => {
    const employees = getDemoEmployees();
    const params = createDefaultParams();
    params.atingimento_corporativo = 70; // < 85%
    params.modo_gatilho = 'ZERAR_TUDO';

    const { items, summary } = calculateBonus(employees, params);
    assert.equal(summary.total_bonus, 0);
    for (const item of items) {
      assert.equal(item.bonus_final, 0);
      assert.ok(item.flags_outlier.includes('ZERADO_GATILHO'));
      assert.ok(item.motivo_trava !== null);
    }
  });

  it('zera apenas a parcela corporativa em modo ZERAR_PARCELA', () => {
    const employees = getDemoEmployees().slice(0, 1);
    const params = createDefaultParams();
    params.atingimento_corporativo = 70; // < 85%
    params.modo_gatilho = 'ZERAR_PARCELA';
    // Diretoria: corp 50%, area 30%, ind 20% -> 0*0.5 + 108*0.3 + 125*0.2 = 57.4% (< piso 80)
    const { items } = calculateBonus(employees, params);
    assert.equal(items[0].passou_gatilho_corp, false);
    assert.equal(items[0].ating_ponderado, 57.4);
    assert.ok(items[0].flags_outlier.includes('ABAIXO_PISO'));
  });

  it('conserva exatamente o pool no modo POOL_EXATO (< R$ 0,01)', () => {
    const employees = getDemoEmployees();
    const params = createDefaultParams();
    params.modo_pool = 'POOL_EXATO';
    params.pool_valor = 500000;

    const { items, summary } = calculateBonus(employees, params);
    const soma = items.reduce((a, b) => a + b.bonus_final, 0);
    assert.ok(Math.abs(soma - 500000) < 0.01);
    assert.ok(Math.abs(summary.total_bonus - 500000) < 0.01);
  });

  it('respeita o teto no modo CAP_ORCAMENTARIO', () => {
    const employees = getDemoEmployees();
    const params = createDefaultParams();
    params.modo_pool = 'CAP_ORCAMENTARIO';
    params.pool_valor = 300000;

    const { items } = calculateBonus(employees, params);
    const soma = items.reduce((a, b) => a + b.bonus_final, 0);
    assert.ok(soma <= 300000 + 0.009);
  });

  it('detecta INELEGIVEL_CARENCIA para admitido em novembro de 2026', () => {
    const employees = getDemoEmployees();
    const params = createDefaultParams();
    const { items } = calculateBonus(employees, params);
    const diego = items.find((i) => i.id_colaborador === 'COL008');
    assert.equal(diego.elegivel_carencia, false);
    assert.equal(diego.bonus_final, 0);
    assert.ok(diego.flags_outlier.includes('INELEGIVEL_CARENCIA'));
  });

  it('rejeita execução se pesos forem inválidos', () => {
    const employees = getDemoEmployees();
    const params = createDefaultParams();
    params.pesos.Diretoria = { corp: 60, area: 30, ind: 20 };
    assert.throws(() => calculateBonus(employees, params));
  });
});
