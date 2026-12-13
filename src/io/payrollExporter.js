// payrollExporter.js — Exporta .xlsx e .csv (UTF-8 BOM) para folha/financeiro

const EXPORT_COLUMNS = [
  'id_colaborador',
  'nome',
  'centro_custo',
  'area',
  'nivel',
  'cargo',
  'salario_mensal',
  'multiplo_alvo',
  'peso_corp',
  'peso_area',
  'peso_ind',
  'ating_corp',
  'ating_area',
  'ating_ind',
  'ating_ponderado',
  'passou_gatilho_corp',
  'passou_gatilho_area',
  'motivo_trava',
  'fator_curva',
  'dias_elegiveis',
  'dias_ano',
  'fator_proporcionalidade',
  'elegivel_carencia',
  'bonus_teorico',
  'bonus_proporcional',
  'fator_pool',
  'bonus_final',
  'flags_outlier',
];

export function buildAuditRows(items) {
  return items.map((item) => ({
    id_colaborador: item.id_colaborador,
    nome: item.nome,
    centro_custo: item.centro_custo,
    area: item.area,
    nivel: item.nivel,
    cargo: item.cargo,
    salario_mensal: item.salario_mensal,
    multiplo_alvo: item.multiplo_alvo,
    peso_corp: item.peso_corp,
    peso_area: item.peso_area,
    peso_ind: item.peso_ind,
    ating_corp: item.ating_corp,
    ating_area: item.ating_area,
    ating_ind: item.ating_ind,
    ating_ponderado: item.ating_ponderado,
    passou_gatilho_corp: item.passou_gatilho_corp ? 'SIM' : 'NAO',
    passou_gatilho_area: item.passou_gatilho_area ? 'SIM' : 'NAO',
    motivo_trava: item.motivo_trava ?? '',
    fator_curva: item.fator_curva,
    dias_elegiveis: item.dias_elegiveis,
    dias_ano: item.dias_ano,
    fator_proporcionalidade: item.fator_proporcionalidade,
    elegivel_carencia: item.elegivel_carencia ? 'SIM' : 'NAO',
    bonus_teorico: item.bonus_teorico,
    bonus_proporcional: item.bonus_proporcional,
    fator_pool: item.fator_pool,
    bonus_final: item.bonus_final,
    flags_outlier: Array.isArray(item.flags_outlier) ? item.flags_outlier.join(' | ') : '',
  }));
}

function escapeCSVCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPayrollCSVContent(items) {
  const rows = buildAuditRows(items);
  const header = EXPORT_COLUMNS.join(';');
  const lines = rows.map((row) => EXPORT_COLUMNS.map((col) => escapeCSVCell(row[col])).join(';'));
  return `\uFEFF${header}\r\n${lines.join('\r\n')}`;
}

export function exportPayrollCSV(items, filename = 'folha_bonus_auditoria.csv') {
  const csvContent = buildPayrollCSVContent(items);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPayrollXLSX(items, filename = 'folha_bonus_auditoria.xlsx') {
  const XLSX = globalThis.XLSX;
  if (!XLSX) {
    throw new Error('Biblioteca SheetJS (XLSX) não carregada.');
  }
  const rows = buildAuditRows(items);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows, { header: EXPORT_COLUMNS });
  XLSX.utils.book_append_sheet(wb, ws, 'Folha_Bonus_Auditoria');
  XLSX.writeFile(wb, filename);
}
