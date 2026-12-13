// templateGenerator.js — Gera e baixa a "Planilha Modelo (.xlsx)" com 2 abas

import { AREAS, REQUIRED_COLUMNS } from '../data/constants.js';
import { getDemoEmployees } from '../data/demoDataset.js';

/**
 * Gera e dispara o download da Planilha Modelo (.xlsx) com 2 abas:
 * - Colaboradores (13 colunas obrigatórias)
 * - Metas_Parametros (ano_base, atingimento_corporativo e atingimentos por área)
 */
export function downloadTemplateXLSX(params, employees = null) {
  const XLSX = globalThis.XLSX;
  if (!XLSX) {
    throw new Error('Biblioteca SheetJS (XLSX) não carregada.');
  }

  const base = Array.isArray(employees) && employees.length > 0 ? employees : getDemoEmployees();

  const colabRows = base.map((emp) => {
    const row = {};
    for (const col of REQUIRED_COLUMNS) {
      row[col] = emp[col] ?? '';
    }
    return row;
  });

  const paramsRow = {
    ano_base: params?.ano_base ?? 2026,
    atingimento_corporativo: params?.atingimento_corporativo ?? 102,
  };
  for (const area of AREAS) {
    paramsRow[`atingimento_area_${area}`] = params?.atingimento_areas?.[area] ?? 100;
  }

  const wb = XLSX.utils.book_new();
  const wsColab = XLSX.utils.json_to_sheet(colabRows, { header: [...REQUIRED_COLUMNS] });
  const wsParams = XLSX.utils.json_to_sheet([paramsRow]);

  XLSX.utils.book_append_sheet(wb, wsColab, 'Colaboradores');
  XLSX.utils.book_append_sheet(wb, wsParams, 'Metas_Parametros');

  XLSX.writeFile(wb, 'planilha_modelo_bonus_rh.xlsx');
}
