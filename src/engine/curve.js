// curve.js — Cálculo da curva de aceleração (piso, alvo, teto)

import { DEFAULT_CURVA } from '../data/constants.js';

/**
 * Calcula o fator da curva de aceleração para um dado atingimento ponderado (%).
 * @param {number} atingimento - Percentual (ex.: 105 para 105%)
 * @param {Object} [curvaConfig]
 */
export function calculateCurveFactor(atingimento, curvaConfig = DEFAULT_CURVA) {
  const {
    piso = DEFAULT_CURVA.piso,
    alvo = DEFAULT_CURVA.alvo,
    teto = DEFAULT_CURVA.teto,
    fator_piso = DEFAULT_CURVA.fator_piso,
    fator_alvo = DEFAULT_CURVA.fator_alvo,
    acelerador_acima_alvo = DEFAULT_CURVA.acelerador_acima_alvo,
  } = curvaConfig || DEFAULT_CURVA;

  if (piso > alvo || alvo > teto) {
    throw new Error(`Parâmetros de curva inválidos: piso (${piso}) <= alvo (${alvo}) <= teto (${teto})`);
  }

  const fatorTetoRaw = fator_alvo + ((teto - alvo) / 100) * acelerador_acima_alvo;
  const fatorTeto = Number(fatorTetoRaw.toFixed(4));

  if (atingimento < piso) {
    return {
      fator_curva: 0,
      fator_teto: fatorTeto,
      abaixo_piso: true,
      atingiu_teto: false,
    };
  }

  let fatorRaw;
  let atingiuTeto = false;

  if (atingimento <= alvo) {
    if (alvo === piso) {
      fatorRaw = fator_alvo;
    } else {
      const t = (atingimento - piso) / (alvo - piso);
      fatorRaw = fator_piso + t * (fator_alvo - fator_piso);
    }
  } else if (atingimento <= teto) {
    fatorRaw = fator_alvo + ((atingimento - alvo) / 100) * acelerador_acima_alvo;
  } else {
    fatorRaw = fatorTetoRaw;
    atingiuTeto = true;
  }

  return {
    fator_curva: Number(fatorRaw.toFixed(4)),
    fator_teto: fatorTeto,
    abaixo_piso: false,
    atingiu_teto: atingiuTeto,
  };
}
