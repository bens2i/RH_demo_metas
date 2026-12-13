// validator.js — Validação de schema (colaboradores, parâmetros, pesos)

import {
  AREAS,
  NIVEIS,
  MODOS_GATILHO,
  MODOS_POOL,
  REQUIRED_COLUMNS,
} from './constants.js';

/**
 * Converte string numérica (ponto ou vírgula decimal) ou number para float JS.
 * Retorna NaN se inválido ou vazio.
 */
export function parseNumber(value) {
  if (value === null || value === undefined) return NaN;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  const str = String(value).trim();
  if (str === '') return NaN;

  // Remove espaços e símbolo de moeda/percentual se houver
  const cleaned = str.replace(/\s+/g, '');

  // Se contém ambos '.' e ',', decide qual é decimal pelo último separador
  if (cleaned.includes('.') && cleaned.includes(',')) {
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    if (lastComma > lastDot) {
      // Formato pt-BR: 12.345,67
      const normalized = cleaned.replace(/\./g, '').replace(',', '.');
      return Number(normalized);
    }
    // Formato en-US: 12,345.67
    const normalized = cleaned.replace(/,/g, '');
    return Number(normalized);
  }

  if (cleaned.includes(',')) {
    return Number(cleaned.replace(',', '.'));
  }

  return Number(cleaned);
}

/**
 * Converte data ISO (YYYY-MM-DD) ou pt-BR (DD/MM/YYYY) para ISO YYYY-MM-DD.
 * Retorna null se inválida.
 */
export function parseDateISO(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, '0');
    const d = String(value.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const str = String(value).trim();
  if (str === '') return null;

  let year;
  let month;
  let day;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (brMatch) {
    day = Number(brMatch[1]);
    month = Number(brMatch[2]);
    year = Number(brMatch[3]);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function makeError(linha, coluna, motivo) {
  return {
    linha,
    coluna,
    motivo,
    mensagem: `[Linha ${linha} | Coluna ${coluna} | ${motivo}]`,
  };
}

/**
 * Valida uma lista de colaboradores conforme o contrato da Seção 4.1 do GEMINI.md.
 * @param {Array<Object>} rows
 * @param {number} anoBase
 * @param {Array<string>|null} headers - Lista de cabeçalhos presentes no arquivo importado
 */
export function validateEmployees(rows, anoBase = 2026, headers = null) {
  const errors = [];

  if (Array.isArray(headers)) {
    const headerSet = new Set(headers.map((h) => String(h).trim()));
    for (const col of REQUIRED_COLUMNS) {
      if (!headerSet.has(col)) {
        errors.push(makeError(1, col, 'Coluna obrigatória ausente'));
      }
    }
    if (errors.length > 0) {
      return { valid: false, errors, data: [] };
    }
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    errors.push(makeError(1, 'base', 'Nenhum colaborador encontrado na base'));
    return { valid: false, errors, data: [] };
  }

  const endOfYear = `${anoBase}-12-31`;
  const seenIds = new Set();
  const normalized = [];

  rows.forEach((raw, idx) => {
    const linha = idx + 2;
    const row = raw && typeof raw === 'object' ? raw : {};

    // Verifica presença de chaves quando headers não foi passado explicitamente
    if (!Array.isArray(headers)) {
      for (const col of REQUIRED_COLUMNS) {
        if (!(col in row) && col !== 'data_desligamento') {
          errors.push(makeError(linha, col, 'Coluna obrigatória ausente'));
        }
      }
    }

    const id = row.id_colaborador !== undefined && row.id_colaborador !== null
      ? String(row.id_colaborador).trim()
      : '';
    if (!id) {
      errors.push(makeError(linha, 'id_colaborador', 'Obrigatório e não pode ser vazio'));
    } else if (seenIds.has(id)) {
      errors.push(makeError(linha, 'id_colaborador', `ID duplicado (${id})`));
    } else {
      seenIds.add(id);
    }

    const nome = row.nome !== undefined && row.nome !== null ? String(row.nome).trim() : '';
    if (!nome) {
      errors.push(makeError(linha, 'nome', 'Obrigatório e não pode ser vazio'));
    }

    const centroCusto = row.centro_custo !== undefined && row.centro_custo !== null
      ? String(row.centro_custo).trim()
      : '';
    if (!centroCusto) {
      errors.push(makeError(linha, 'centro_custo', 'Obrigatório e não pode ser vazio'));
    }

    const area = row.area !== undefined && row.area !== null ? String(row.area).trim() : '';
    if (!AREAS.includes(area)) {
      errors.push(makeError(linha, 'area', `Área inválida ("${area}"). Permitidas: ${AREAS.join(', ')}`));
    }

    const nivel = row.nivel !== undefined && row.nivel !== null ? String(row.nivel).trim() : '';
    if (!NIVEIS.includes(nivel)) {
      errors.push(makeError(linha, 'nivel', `Nível inválido ("${nivel}"). Permitidos: ${NIVEIS.join(', ')}`));
    }

    const cargo = row.cargo !== undefined && row.cargo !== null ? String(row.cargo).trim() : '';
    if (!cargo) {
      errors.push(makeError(linha, 'cargo', 'Obrigatório e não pode ser vazio'));
    }

    const salario = parseNumber(row.salario_mensal);
    if (Number.isNaN(salario) || salario <= 0) {
      errors.push(makeError(linha, 'salario_mensal', 'Deve ser um número maior que 0'));
    }

    const multiplo = parseNumber(row.multiplo_alvo);
    if (Number.isNaN(multiplo) || multiplo < 0 || multiplo > 24) {
      errors.push(makeError(linha, 'multiplo_alvo', 'Deve ser um número entre 0 e 24'));
    }

    const admissaoISO = parseDateISO(row.data_admissao);
    if (!admissaoISO) {
      errors.push(makeError(linha, 'data_admissao', 'Data inválida (use YYYY-MM-DD ou DD/MM/YYYY)'));
    } else if (admissaoISO > endOfYear) {
      errors.push(makeError(linha, 'data_admissao', `Data de admissão (${admissaoISO}) posterior ao fim do ano-base (${endOfYear})`));
    }

    const rawDeslig = row.data_desligamento;
    const hasDeslig = rawDeslig !== null && rawDeslig !== undefined && String(rawDeslig).trim() !== '';
    let desligISO = '';
    if (hasDeslig) {
      desligISO = parseDateISO(rawDeslig) || '';
      if (!desligISO) {
        errors.push(makeError(linha, 'data_desligamento', 'Data inválida (use YYYY-MM-DD ou DD/MM/YYYY)'));
      } else if (admissaoISO && desligISO < admissaoISO) {
        errors.push(makeError(linha, 'data_desligamento', `Data de desligamento (${desligISO}) anterior à admissão (${admissaoISO})`));
      }
    }

    const diasFerias = parseNumber(row.dias_ferias);
    if (Number.isNaN(diasFerias) || !Number.isInteger(diasFerias) || diasFerias < 0 || diasFerias > 60) {
      errors.push(makeError(linha, 'dias_ferias', 'Deve ser um inteiro entre 0 e 60'));
    }

    const diasAfastamento = parseNumber(row.dias_afastamento);
    if (Number.isNaN(diasAfastamento) || !Number.isInteger(diasAfastamento) || diasAfastamento < 0 || diasAfastamento > 366) {
      errors.push(makeError(linha, 'dias_afastamento', 'Deve ser um inteiro entre 0 e 366'));
    }

    const atingInd = parseNumber(row.atingimento_individual);
    if (Number.isNaN(atingInd) || atingInd < 0 || atingInd > 300) {
      errors.push(makeError(linha, 'atingimento_individual', 'Deve ser um número entre 0 e 300'));
    }

    normalized.push({
      id_colaborador: id,
      nome,
      centro_custo: centroCusto,
      area,
      nivel,
      cargo,
      salario_mensal: salario,
      multiplo_alvo: multiplo,
      data_admissao: admissaoISO,
      data_desligamento: desligISO,
      dias_ferias: diasFerias,
      dias_afastamento: diasAfastamento,
      atingimento_individual: atingInd,
    });
  });

  return {
    valid: errors.length === 0,
    errors,
    data: errors.length === 0 ? normalized : [],
  };
}

/**
 * Valida parâmetros globais do motor (pesos = 100%, piso <= alvo <= teto, enums).
 */
export function validateParams(params) {
  const errors = [];

  if (!params || typeof params !== 'object') {
    return { valid: false, errors: ['Parâmetros ausentes ou inválidos.'] };
  }

  if (!Number.isInteger(params.ano_base) || params.ano_base < 2000 || params.ano_base > 2100) {
    errors.push('ano_base deve ser um inteiro entre 2000 e 2100.');
  }

  if (!MODOS_GATILHO.includes(params.modo_gatilho)) {
    errors.push(`modo_gatilho inválido: ${params.modo_gatilho}.`);
  }

  if (!MODOS_POOL.includes(params.modo_pool)) {
    errors.push(`modo_pool inválido: ${params.modo_pool}.`);
  }

  if (typeof params.pool_valor !== 'number' || !Number.isFinite(params.pool_valor) || params.pool_valor < 0) {
    errors.push('pool_valor deve ser um número >= 0.');
  }

  if (typeof params.carencia_minima_dias !== 'number' || !Number.isFinite(params.carencia_minima_dias) || params.carencia_minima_dias < 0) {
    errors.push('carencia_minima_dias deve ser um número >= 0.');
  }

  // Validação da curva
  const curva = params.curva;
  if (!curva || typeof curva !== 'object') {
    errors.push('Configuração da curva ausente.');
  } else {
    const { piso, alvo, teto, fator_piso, fator_alvo, acelerador_acima_alvo } = curva;
    if ([piso, alvo, teto, fator_piso, fator_alvo, acelerador_acima_alvo].some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0)) {
      errors.push('Todos os parâmetros da curva devem ser números >= 0.');
    } else if (piso > alvo || alvo > teto) {
      errors.push(`Curva inválida: exige piso (${piso}) <= alvo (${alvo}) <= teto (${teto}).`);
    }
  }

  // Validação dos pesos por nível (soma = 100%, tolerância 0.001)
  if (!params.pesos || typeof params.pesos !== 'object') {
    errors.push('Pesos por nível ausentes.');
  } else {
    for (const nivel of NIVEIS) {
      const p = params.pesos[nivel];
      if (!p || typeof p !== 'object') {
        errors.push(`Pesos ausentes para o nível ${nivel}.`);
        continue;
      }
      const { corp, area, ind } = p;
      if ([corp, area, ind].some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0)) {
        errors.push(`Pesos inválidos para o nível ${nivel}.`);
        continue;
      }
      const soma = corp + area + ind;
      if (Math.abs(soma - 100) >= 0.001) {
        errors.push(`Soma de pesos do nível ${nivel} é ${soma}% (deve ser exatamente 100%).`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
