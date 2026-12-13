// constants.js — Listas fechadas (áreas, níveis, modos de pool, defaults)

export const AREAS = Object.freeze([
  'Comercial',
  'Operações',
  'Tecnologia',
  'Administrativo',
]);

export const NIVEIS = Object.freeze([
  'Diretoria',
  'Gerência',
  'Especialista',
  'Analista',
]);

export const MODOS_GATILHO = Object.freeze([
  'ZERAR_TUDO',
  'ZERAR_PARCELA',
]);

export const MODOS_POOL = Object.freeze([
  'LIVRE',
  'CAP_ORCAMENTARIO',
  'POOL_EXATO',
]);

export const FLAGS_OUTLIER = Object.freeze([
  'TETO_CURVA',
  'ZERADO_GATILHO',
  'ABAIXO_PISO',
  'INELEGIVEL_CARENCIA',
  'ALTO_VALOR',
]);

export const REQUIRED_COLUMNS = Object.freeze([
  'id_colaborador',
  'nome',
  'centro_custo',
  'area',
  'nivel',
  'cargo',
  'salario_mensal',
  'multiplo_alvo',
  'data_admissao',
  'data_desligamento',
  'dias_ferias',
  'dias_afastamento',
  'atingimento_individual',
]);

export const DEFAULT_PESOS = Object.freeze({
  Diretoria: Object.freeze({ corp: 50, area: 30, ind: 20 }),
  Gerência: Object.freeze({ corp: 35, area: 35, ind: 30 }),
  Especialista: Object.freeze({ corp: 25, area: 35, ind: 40 }),
  Analista: Object.freeze({ corp: 20, area: 30, ind: 50 }),
});

export const DEFAULT_CURVA = Object.freeze({
  piso: 80,
  alvo: 100,
  teto: 120,
  fator_piso: 0.80,
  fator_alvo: 1.00,
  acelerador_acima_alvo: 1.5,
});

export function createDefaultParams() {
  return {
    ano_base: 2026,
    atingimento_corporativo: 102,
    atingimento_areas: {
      Comercial: 108,
      Operações: 96,
      Tecnologia: 112,
      Administrativo: 100,
    },
    gatilho_corp_min: 85,
    gatilho_area_min: 80,
    modo_gatilho: 'ZERAR_TUDO',
    curva: { ...DEFAULT_CURVA },
    carencia_minima_dias: 90,
    descontar_ferias: false,
    modo_pool: 'LIVRE',
    pool_valor: 850000,
    pesos: {
      Diretoria: { ...DEFAULT_PESOS.Diretoria },
      Gerência: { ...DEFAULT_PESOS.Gerência },
      Especialista: { ...DEFAULT_PESOS.Especialista },
      Analista: { ...DEFAULT_PESOS.Analista },
    },
  };
}
