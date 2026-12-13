// proportionality.test.js — Testes de datas, ano bissexto, afastamentos e carência

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  isLeapYear,
  getDaysInYear,
  diffDiasInclusivo,
  calculateProportionality,
} from '../src/engine/proportionality.js';

describe('proportionality — ano bissexto e diffDiasInclusivo', () => {
  it('identifica anos bissextos corretamente', () => {
    assert.equal(isLeapYear(2024), true);
    assert.equal(getDaysInYear(2024), 366);
    assert.equal(isLeapYear(2026), false);
    assert.equal(getDaysInYear(2026), 365);
    assert.equal(isLeapYear(2000), true);
    assert.equal(isLeapYear(1900), false);
  });

  it('calcula diferença inclusiva de datas corretamente', () => {
    assert.equal(diffDiasInclusivo('2026-01-01', '2026-12-31'), 365);
    assert.equal(diffDiasInclusivo('2024-01-01', '2024-12-31'), 366);
    assert.equal(diffDiasInclusivo('2026-06-01', '2026-06-01'), 1);
    assert.equal(diffDiasInclusivo('2026-06-02', '2026-06-01'), 0);
  });
});

describe('proportionality — regras de vínculo, descontos e carência', () => {
  it('retorna fator 1.0000 para colaborador ativo o ano inteiro sem afastamentos', () => {
    const res = calculateProportionality(
      { data_admissao: '2022-03-10', data_desligamento: '', dias_ferias: 30, dias_afastamento: 0 },
      { ano_base: 2026, carencia_minima_dias: 90, descontar_ferias: false }
    );
    assert.equal(res.dias_ano, 365);
    assert.equal(res.dias_elegiveis, 365);
    assert.equal(res.elegivel_carencia, true);
    assert.equal(res.fator_proporcionalidade, 1);
  });

  it('desconta férias apenas quando descontar_ferias = true', () => {
    const res = calculateProportionality(
      { data_admissao: '2022-03-10', data_desligamento: '', dias_ferias: 30, dias_afastamento: 10 },
      { ano_base: 2026, carencia_minima_dias: 90, descontar_ferias: true }
    );
    assert.equal(res.dias_elegiveis, 325);
    assert.equal(res.fator_proporcionalidade, Number((325 / 365).toFixed(4)));
  });

  it('marca inelegível por carência quando dias_elegiveis < 90', () => {
    const res = calculateProportionality(
      { data_admissao: '2026-11-01', data_desligamento: '', dias_ferias: 0, dias_afastamento: 0 },
      { ano_base: 2026, carencia_minima_dias: 90, descontar_ferias: false }
    );
    assert.equal(res.dias_elegiveis, 61);
    assert.equal(res.elegivel_carencia, false);
    assert.equal(res.fator_proporcionalidade, 0);
  });

  it('calcula proporcionalidade para desligado no meio do ano', () => {
    const res = calculateProportionality(
      { data_admissao: '2020-01-01', data_desligamento: '2026-06-30', dias_ferias: 0, dias_afastamento: 0 },
      { ano_base: 2026, carencia_minima_dias: 90, descontar_ferias: false }
    );
    assert.equal(res.dias_elegiveis, 181);
    assert.equal(res.elegivel_carencia, true);
    assert.equal(res.fator_proporcionalidade, Number((181 / 365).toFixed(4)));
  });
});
