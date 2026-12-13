// fileImporter.js — Lê .xlsx/.csv via SheetJS e retorna dados + erros

import { AREAS } from '../data/constants.js';
import { parseNumber, validateEmployees } from '../data/validator.js';

/**
 * Faz o parse de texto CSV detectando automaticamente o separador (`;` ou `,`)
 * e removendo BOM UTF-8 (\uFEFF) se presente.
 */
export function parseCSVText(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headerLine = lines[0];
  const semiCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  const sep = semiCount >= commaCount ? ';' : ',';

  const splitLine = (line) => {
    const cells = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitLine(headerLine);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] !== undefined ? values[idx] : '';
    });
    rows.push(obj);
  }

  return { headers, rows };
}

function extractParamsPatch(wb, XLSX) {
  if (!wb.SheetNames.includes('Metas_Parametros')) return null;
  const ws = wb.Sheets.Metas_Parametros;
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
  if (!rows.length) return null;

  const first = rows[0];
  const patch = {};

  const ano = parseNumber(first.ano_base);
  if (Number.isInteger(ano) && ano >= 2000 && ano <= 2100) {
    patch.ano_base = ano;
  }

  const corp = parseNumber(first.atingimento_corporativo);
  if (!Number.isNaN(corp) && corp >= 0 && corp <= 300) {
    patch.atingimento_corporativo = corp;
  }

  const areasPatch = {};
  for (const area of AREAS) {
    const val = parseNumber(first[`atingimento_area_${area}`]);
    if (!Number.isNaN(val) && val >= 0 && val <= 300) {
      areasPatch[area] = val;
    }
  }
  if (Object.keys(areasPatch).length > 0) {
    patch.atingimento_areas = areasPatch;
  }

  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * Importa arquivo File (.xlsx ou .csv) e executa validação estrita.
 */
export async function importSpreadsheetFile(file, currentAnoBase = 2026) {
  if (!file) {
    return {
      valid: false,
      errors: [{ linha: 1, coluna: 'arquivo', motivo: 'Nenhum arquivo selecionado', mensagem: '[Linha 1 | Coluna arquivo | Nenhum arquivo selecionado]' }],
      employees: [],
      paramsPatch: null,
    };
  }

  const name = file.name.toLowerCase();

  if (name.endsWith('.csv')) {
    const text = await file.text();
    const { headers, rows } = parseCSVText(text);
    const validation = validateEmployees(rows, currentAnoBase, headers);
    return {
      valid: validation.valid,
      errors: validation.errors,
      employees: validation.data,
      paramsPatch: null,
    };
  }

  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = globalThis.XLSX;
    if (!XLSX) {
      throw new Error('Biblioteca SheetJS (XLSX) não carregada.');
    }

    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array', cellDates: false });

    const sheetName = wb.SheetNames.includes('Colaboradores')
      ? 'Colaboradores'
      : wb.SheetNames[0];

    const ws = wb.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, dateNF: 'yyyy-mm-dd' });

    if (!matrix.length) {
      return {
        valid: false,
        errors: [{ linha: 1, coluna: 'planilha', motivo: 'Aba de colaboradores vazia', mensagem: '[Linha 1 | Coluna planilha | Aba de colaboradores vazia]' }],
        employees: [],
        paramsPatch: null,
      };
    }

    const headers = matrix[0].map((h) => String(h).trim());
    const rows = [];
    for (let r = 1; r < matrix.length; r++) {
      const line = matrix[r];
      const hasAnyValue = line.some((cell) => String(cell).trim() !== '');
      if (!hasAnyValue) continue;
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = line[idx] !== undefined ? line[idx] : '';
      });
      rows.push(obj);
    }

    const paramsPatch = extractParamsPatch(wb, XLSX);
    const effectiveAnoBase = paramsPatch?.ano_base ?? currentAnoBase;
    const validation = validateEmployees(rows, effectiveAnoBase, headers);

    return {
      valid: validation.valid,
      errors: validation.errors,
      employees: validation.data,
      paramsPatch: validation.valid ? paramsPatch : null,
    };
  }

  return {
    valid: false,
    errors: [{ linha: 1, coluna: 'arquivo', motivo: 'Formato não suportado. Envie .xlsx ou .csv', mensagem: '[Linha 1 | Coluna arquivo | Formato não suportado. Envie .xlsx ou .csv]' }],
    employees: [],
    paramsPatch: null,
  };
}
