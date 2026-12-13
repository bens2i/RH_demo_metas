// formatters.js — Formatação pt-BR (BRL, %, datas, sanitização de texto)

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatBRL(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'R$ 0,00';
  return brlFormatter.format(num);
}

export function formatPercent(value, decimals = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0,0%';
  return `${num.toFixed(decimals).replace('.', ',')}%`;
}

export function formatFactor(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0,0000';
  return num.toFixed(4).replace('.', ',');
}

export function formatDateBR(isoDate) {
  if (!isoDate) return '—';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return escapeHtml(isoDate);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const FLAG_META = {
  TETO_CURVA: { label: 'Teto Curva', cls: 'badge-info' },
  ZERADO_GATILHO: { label: 'Zerado Gatilho', cls: 'badge-danger' },
  ABAIXO_PISO: { label: 'Abaixo Piso', cls: 'badge-warning' },
  INELEGIVEL_CARENCIA: { label: 'Inelegível Carência', cls: 'badge-danger' },
  ALTO_VALOR: { label: 'Alto Valor', cls: 'badge-warning' },
};

export function renderFlagBadges(flags) {
  if (!Array.isArray(flags) || flags.length === 0) {
    return '<span class="badge badge-success">Normal</span>';
  }
  return flags
    .map((f) => {
      const meta = FLAG_META[f] || { label: f, cls: 'badge-info' };
      return `<span class="badge ${meta.cls}">${escapeHtml(meta.label)}</span>`;
    })
    .join('');
}
