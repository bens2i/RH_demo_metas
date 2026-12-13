// proportionality.js — Cálculo de dias elegíveis, admissão, férias e afastamentos

const MS_PER_DAY = 86_400_000;

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInYear(year) {
  return isLeapYear(year) ? 366 : 365;
}

function isoToUtcMs(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Diferença inclusiva em dias entre duas datas ISO YYYY-MM-DD.
 * Se endISO < startISO, retorna 0.
 */
export function diffDiasInclusivo(startISO, endISO) {
  if (!startISO || !endISO || endISO < startISO) return 0;
  const diff = Math.round((isoToUtcMs(endISO) - isoToUtcMs(startISO)) / MS_PER_DAY) + 1;
  return Math.max(0, diff);
}

/**
 * Calcula proporcionalidade temporal e elegibilidade por carência.
 * @param {Object} employee
 * @param {Object} options
 * @param {number} options.ano_base
 * @param {number} [options.carencia_minima_dias=90]
 * @param {boolean} [options.descontar_ferias=false]
 */
export function calculateProportionality(employee, options) {
  const anoBase = options.ano_base;
  const carenciaMinima = options.carencia_minima_dias ?? 90;
  const descontarFerias = Boolean(options.descontar_ferias);

  const diasAno = getDaysInYear(anoBase);
  const yearStart = `${anoBase}-01-01`;
  const yearEnd = `${anoBase}-12-31`;

  const admissao = employee.data_admissao;
  const desligamento = employee.data_desligamento && String(employee.data_desligamento).trim() !== ''
    ? String(employee.data_desligamento).trim()
    : yearEnd;

  const inicioEfetivo = admissao > yearStart ? admissao : yearStart;
  const fimEfetivo = desligamento < yearEnd ? desligamento : yearEnd;

  const diasVinculo = diffDiasInclusivo(inicioEfetivo, fimEfetivo);
  const diasAfastamento = Number(employee.dias_afastamento) || 0;
  const diasFerias = Number(employee.dias_ferias) || 0;
  const diasDescontados = diasAfastamento + (descontarFerias ? diasFerias : 0);
  const diasElegiveis = Math.max(0, diasVinculo - diasDescontados);

  const elegivelCarencia = diasElegiveis >= carenciaMinima;
  const fatorBruto = elegivelCarencia ? Math.min(1, diasElegiveis / diasAno) : 0;
  const fatorProporcionalidade = Number(fatorBruto.toFixed(4));

  return {
    inicio_efetivo: inicioEfetivo,
    fim_efetivo: fimEfetivo,
    dias_vinculo: diasVinculo,
    dias_descontados: diasDescontados,
    dias_elegiveis: diasElegiveis,
    dias_ano: diasAno,
    elegivel_carencia: elegivelCarencia,
    fator_proporcionalidade: fatorProporcionalidade,
  };
}
