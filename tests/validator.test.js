// validator.test.js — Testes de rejeição de nulos, pesos != 100% e colunas inválidas

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  AREAS,
  NIVEIS,
  REQUIRED_COLUMNS,
  createDefaultParams,
} from '../src/data/constants.js';
import { getDemoEmployees } from '../src/data/demoDataset.js';
import {
  parseDateISO,
  parseNumber,
  validateEmployees,
  validateParams,
} from '../src/data/validator.js';

describe('validator — base demo e defaults', () => {
  it('valida os 30 colaboradores da base demo sem erros', () => {
    const demo = getDemoEmployees();
    assert.equal(demo.length, 30);
    const res = validateEmployees(demo, 2026, [...REQUIRED_COLUMNS]);
    assert.equal(res.valid, true);
    assert.equal(res.errors.length, 0);
    assert.equal(res.data.length, 30);
  });

  it('valida os parâmetros padrão com soma de pesos = 100% para todos os níveis', () => {
    const params = createDefaultParams();
    const res = validateParams(params);
    assert.equal(res.valid, true);
    for (const nivel of NIVEIS) {
      const p = params.pesos[nivel];
      assert.ok(Math.abs(p.corp + p.area + p.ind - 100) < 0.001);
    }
  });
});

describe('validator — parseNumber e parseDateISO', () => {
  it('aceita ponto e vírgula decimal', () => {
    assert.equal(parseNumber('12500.50'), 12500.5);
    assert.equal(parseNumber('12500,50'), 12500.5);
    assert.equal(parseNumber('12.500,50'), 12500.5);
    assert.equal(Number.isNaN(parseNumber('')), true);
    assert.equal(Number.isNaN(parseNumber(null)), true);
  });

  it('aceita ISO YYYY-MM-DD e pt-BR DD/MM/YYYY e rejeita datas impossíveis', () => {
    assert.equal(parseDateISO('2026-03-15'), '2026-03-15');
    assert.equal(parseDateISO('15/03/2026'), '2026-03-15');
    assert.equal(parseDateISO('2026-02-30'), null);
    assert.equal(parseDateISO('31/04/2026'), null);
    assert.equal(parseDateISO('invalida'), null);
  });
});

describe('validator — rejeições obrigatórias', () => {
  it('rejeita quando falta coluna obrigatória', () => {
    const headersIncompletos = REQUIRED_COLUMNS.filter((c) => c !== 'salario_mensal');
    const res = validateEmployees(getDemoEmployees(), 2026, headersIncompletos);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.coluna === 'salario_mensal'));
  });

  it('rejeita id_colaborador duplicado, area/nivel fora da lista fechada e salario <= 0', () => {
    const rows = getDemoEmployees().slice(0, 2);
    rows[1].id_colaborador = rows[0].id_colaborador;
    rows[0].area = 'Marketing';
    rows[0].nivel = 'Estagiário';
    rows[1].salario_mensal = 0;

    const res = validateEmployees(rows, 2026, [...REQUIRED_COLUMNS]);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.coluna === 'id_colaborador'));
    assert.ok(res.errors.some((e) => e.coluna === 'area'));
    assert.ok(res.errors.some((e) => e.coluna === 'nivel'));
    assert.ok(res.errors.some((e) => e.coluna === 'salario_mensal'));
  });

  it('rejeita data_desligamento anterior à data_admissao', () => {
    const rows = getDemoEmployees().slice(0, 1);
    rows[0].data_admissao = '2025-05-10';
    rows[0].data_desligamento = '2025-05-01';

    const res = validateEmployees(rows, 2026, [...REQUIRED_COLUMNS]);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.coluna === 'data_desligamento'));
  });

  it('rejeita pesos cuja soma difere de 100% e curva com piso > alvo', () => {
    const params = createDefaultParams();
    params.pesos.Analista = { corp: 20, area: 30, ind: 40 };
    params.curva.piso = 110;
    params.curva.alvo = 100;

    const res = validateParams(params);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((m) => m.includes('Analista')));
    assert.ok(res.errors.some((m) => m.includes('Curva inválida')));
  });
});
