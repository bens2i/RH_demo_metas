// bonusCalculator.js — Orquestrador da esteira de cálculo (3 níveis + auditoria)

import { AREAS } from '../data/constants.js';
import { validateParams } from '../data/validator.js';
import { calculateProportionality } from './proportionality.js';
import { calculateCurveFactor } from './curve.js';
import { allocatePool, round2 } from './poolAllocator.js';

/**
 * Executa a esteira determinística de cálculo de bônus para toda a base.
 * @param {Array<Object>} employees
 * @param {Object} params
 */
export function calculateBonus(employees, params) {
  const paramCheck = validateParams(params);
  if (!paramCheck.valid) {
    throw new Error(paramCheck.errors.join(' | '));
  }

  const atingCorp = Number(params.atingimento_corporativo) || 0;
  const gatilhoCorpMin = Number(params.gatilho_corp_min) || 0;
  const gatilhoAreaMin = Number(params.gatilho_area_min) || 0;
  const modoGatilho = params.modo_gatilho;

  const preliminary = employees.map((emp) => {
    const pesos = params.pesos[emp.nivel];
    const pesoCorp = pesos.corp;
    const pesoArea = pesos.area;
    const pesoInd = pesos.ind;

    const atingArea = Number(params.atingimento_areas?.[emp.area] ?? 0);
    const atingInd = Number(emp.atingimento_individual) || 0;

    const passouGatilhoCorp = atingCorp >= gatilhoCorpMin;
    const passouGatilhoArea = atingArea >= gatilhoAreaMin;

    const flags = [];
    let motivoTrava = null;

    if (!passouGatilhoCorp && !passouGatilhoArea) {
      motivoTrava = 'Gatilho Corporativo e de Área não atingidos';
    } else if (!passouGatilhoCorp) {
      motivoTrava = `Gatilho Corporativo não atingido (${atingCorp}% < ${gatilhoCorpMin}%)`;
    } else if (!passouGatilhoArea) {
      motivoTrava = `Gatilho de Área (${emp.area}) não atingido (${atingArea}% < ${gatilhoAreaMin}%)`;
    }

    let atingPonderado = 0;
    let fatorCurva = 0;
    let bonusTeorico = 0;

    const travadoTudo = modoGatilho === 'ZERAR_TUDO' && (!passouGatilhoCorp || !passouGatilhoArea);

    if (travadoTudo) {
      atingPonderado = 0;
      fatorCurva = 0;
      bonusTeorico = 0;
      flags.push('ZERADO_GATILHO');
    } else {
      const atingCorpEfetivo =
        modoGatilho === 'ZERAR_PARCELA' && !passouGatilhoCorp ? 0 : atingCorp;
      const atingAreaEfetivo =
        modoGatilho === 'ZERAR_PARCELA' && !passouGatilhoArea ? 0 : atingArea;

      atingPonderado = Number(
        ((atingCorpEfetivo * pesoCorp + atingAreaEfetivo * pesoArea + atingInd * pesoInd) / 100).toFixed(4)
      );

      const curveRes = calculateCurveFactor(atingPonderado, params.curva);
      fatorCurva = curveRes.fator_curva;
      if (curveRes.abaixo_piso) {
        flags.push('ABAIXO_PISO');
      }
      if (curveRes.atingiu_teto) {
        flags.push('TETO_CURVA');
      }

      bonusTeorico = round2(emp.salario_mensal * emp.multiplo_alvo * fatorCurva);
    }

    const prop = calculateProportionality(emp, {
      ano_base: params.ano_base,
      carencia_minima_dias: params.carencia_minima_dias,
      descontar_ferias: params.descontar_ferias,
    });

    if (!prop.elegivel_carencia) {
      flags.push('INELEGIVEL_CARENCIA');
    }

    const bonusProporcional = round2(bonusTeorico * prop.fator_proporcionalidade);

    return {
      // Identificação
      id_colaborador: emp.id_colaborador,
      nome: emp.nome,
      centro_custo: emp.centro_custo,
      area: emp.area,
      nivel: emp.nivel,
      cargo: emp.cargo,
      // Base
      salario_mensal: emp.salario_mensal,
      multiplo_alvo: emp.multiplo_alvo,
      // Trilha dos 3 Níveis
      peso_corp: pesoCorp,
      peso_area: pesoArea,
      peso_ind: pesoInd,
      ating_corp: atingCorp,
      ating_area: atingArea,
      ating_ind: atingInd,
      ating_ponderado: atingPonderado,
      // Gatilhos
      passou_gatilho_corp: passouGatilhoCorp,
      passou_gatilho_area: passouGatilhoArea,
      motivo_trava: motivoTrava,
      // Curva
      fator_curva: fatorCurva,
      // Proporcionalidade
      dias_elegiveis: prop.dias_elegiveis,
      dias_ano: prop.dias_ano,
      fator_proporcionalidade: prop.fator_proporcionalidade,
      elegivel_carencia: prop.elegivel_carencia,
      // Financeiro (parcial antes do pool)
      bonus_teorico: bonusTeorico,
      bonus_proporcional: bonusProporcional,
      fator_pool: 1,
      bonus_final: 0,
      // Auditoria
      flags_outlier: flags,
    };
  });

  // Rateio de Pool
  const poolRes = allocatePool(
    preliminary.map((item) => item.bonus_proporcional),
    {
      modo_pool: params.modo_pool,
      pool_valor: params.pool_valor,
    }
  );

  const items = preliminary.map((item, idx) => ({
    ...item,
    fator_pool: poolRes.fator_pool,
    bonus_final: poolRes.bonus_finais[idx],
  }));

  // Outlier ALTO_VALOR: bonus_final > (media_bonus_elegiveis + 2 * desvio_padrao)
  const positivos = items.filter((i) => i.bonus_final > 0).map((i) => i.bonus_final);
  let mediaElegiveis = 0;
  let desvioPadrao = 0;

  if (positivos.length > 0) {
    mediaElegiveis = positivos.reduce((a, b) => a + b, 0) / positivos.length;
    if (positivos.length > 1) {
      const variancia =
        positivos.reduce((acc, v) => acc + (v - mediaElegiveis) ** 2, 0) / positivos.length;
      desvioPadrao = Math.sqrt(variancia);
      const limiteAltoValor = mediaElegiveis + 2 * desvioPadrao;
      for (const item of items) {
        if (item.bonus_final > 0 && item.bonus_final > limiteAltoValor) {
          item.flags_outlier.push('ALTO_VALOR');
        }
      }
    }
  }

  // Consolidação de KPIs
  const totalBonus = round2(items.reduce((acc, i) => acc + i.bonus_final, 0));
  const totalFolhaMensal = round2(items.reduce((acc, i) => acc + i.salario_mensal, 0));
  const totalFolhaAnual = totalFolhaMensal * 12;
  const percentualFolhaAnual = totalFolhaAnual > 0 ? round2((totalBonus / totalFolhaAnual) * 100) : 0;

  const porArea = {};
  for (const area of AREAS) {
    porArea[area] = { headcount: 0, total_bonus: 0, folha_mensal: 0 };
  }
  for (const item of items) {
    if (!porArea[item.area]) {
      porArea[item.area] = { headcount: 0, total_bonus: 0, folha_mensal: 0 };
    }
    porArea[item.area].headcount += 1;
    porArea[item.area].total_bonus = round2(porArea[item.area].total_bonus + item.bonus_final);
    porArea[item.area].folha_mensal = round2(porArea[item.area].folha_mensal + item.salario_mensal);
  }

  const summary = {
    total_colaboradores: items.length,
    elegiveis_com_bonus: positivos.length,
    total_bonus: totalBonus,
    total_folha_mensal: totalFolhaMensal,
    percentual_folha_anual: percentualFolhaAnual,
    media_bonus_elegiveis: round2(mediaElegiveis),
    desvio_padrao_elegiveis: round2(desvioPadrao),
    fator_pool: poolRes.fator_pool,
    soma_proporcional: poolRes.soma_proporcional,
    total_outliers: items.filter((i) => i.flags_outlier.length > 0).length,
    por_area: porArea,
  };

  return { items, summary };
}
