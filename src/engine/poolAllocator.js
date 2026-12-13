// poolAllocator.js — Modos LIVRE, CAP_ORCAMENTARIO e POOL_EXATO

import { MODOS_POOL } from '../data/constants.js';

export function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Aplica rateio de pool sobre uma lista de valores `bonus_proporcional`.
 * @param {Array<number>} bonusProporcionais
 * @param {Object} options
 * @param {'LIVRE'|'CAP_ORCAMENTARIO'|'POOL_EXATO'} options.modo_pool
 * @param {number} options.pool_valor
 */
export function allocatePool(bonusProporcionais, options) {
  const modoPool = options.modo_pool || 'LIVRE';
  const poolValor = Number(options.pool_valor) || 0;

  if (!MODOS_POOL.includes(modoPool)) {
    throw new Error(`Modo de pool inválido: ${modoPool}`);
  }

  const somaProporcional = bonusProporcionais.reduce((acc, v) => acc + (Number(v) || 0), 0);

  let fatorPoolRaw = 1;
  let applyLargestRemainder = false;

  if (modoPool === 'LIVRE') {
    fatorPoolRaw = 1;
  } else if (modoPool === 'CAP_ORCAMENTARIO') {
    if (somaProporcional > poolValor && somaProporcional > 0) {
      fatorPoolRaw = poolValor / somaProporcional;
      applyLargestRemainder = true;
    } else {
      fatorPoolRaw = 1;
    }
  } else if (modoPool === 'POOL_EXATO') {
    if (somaProporcional > 0) {
      fatorPoolRaw = poolValor / somaProporcional;
      applyLargestRemainder = true;
    } else {
      fatorPoolRaw = 0;
    }
  }

  const fatorPool = Number(fatorPoolRaw.toFixed(4));

  if (!applyLargestRemainder) {
    const finais = bonusProporcionais.map((v) => round2(Math.max(0, (Number(v) || 0) * fatorPoolRaw)));
    return {
      fator_pool: fatorPool,
      soma_proporcional: round2(somaProporcional),
      bonus_finais: finais,
    };
  }

  // Largest Remainder Method em centavos para conservação exata do pool
  const targetCents = Math.round(poolValor * 100);
  const entries = bonusProporcionais.map((v, index) => {
    const base = Math.max(0, Number(v) || 0);
    if (base === 0) {
      return { index, eligible: false, cents: 0, remainder: 0 };
    }
    const exactCents = base * fatorPoolRaw * 100;
    const floorCents = Math.floor(exactCents);
    return {
      index,
      eligible: true,
      cents: floorCents,
      remainder: exactCents - floorCents,
    };
  });

  const currentCents = entries.reduce((acc, e) => acc + e.cents, 0);
  let diffCents = targetCents - currentCents;

  const eligibleEntries = entries.filter((e) => e.eligible);

  if (diffCents > 0 && eligibleEntries.length > 0) {
    const sorted = [...eligibleEntries].sort((a, b) => {
      if (b.remainder !== a.remainder) return b.remainder - a.remainder;
      return a.index - b.index;
    });
    for (let i = 0; i < diffCents; i++) {
      sorted[i % sorted.length].cents += 1;
    }
  } else if (diffCents < 0 && eligibleEntries.length > 0) {
    const sorted = [...eligibleEntries].sort((a, b) => {
      if (a.remainder !== b.remainder) return a.remainder - b.remainder;
      return a.index - b.index;
    });
    let toRemove = -diffCents;
    for (let i = 0; i < sorted.length && toRemove > 0; i++) {
      if (sorted[i].cents > 0) {
        sorted[i].cents -= 1;
        toRemove -= 1;
      }
    }
  }

  const finais = entries.map((e) => e.cents / 100);

  return {
    fator_pool: fatorPool,
    soma_proporcional: round2(somaProporcional),
    bonus_finais: finais,
  };
}
