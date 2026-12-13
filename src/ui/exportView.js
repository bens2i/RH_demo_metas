// exportView.js — Aba 5: Prévia da folha e botões de exportação

import {
  escapeHtml,
  formatBRL,
  formatPercent,
  formatFactor,
  renderFlagBadges,
} from './formatters.js';

export function renderExportView(container, result, callbacks) {
  const { items, summary } = result;

  const rows = items
    .map(
      (item) => `
      <tr>
        <td class="num">${escapeHtml(item.id_colaborador)}</td>
        <td>${escapeHtml(item.nome)}</td>
        <td>${escapeHtml(item.centro_custo)}</td>
        <td>${escapeHtml(item.area)}</td>
        <td>${escapeHtml(item.nivel)}</td>
        <td class="num">${formatPercent(item.ating_ponderado)}</td>
        <td class="num">${formatFactor(item.fator_curva)}</td>
        <td class="num">${formatFactor(item.fator_proporcionalidade)}</td>
        <td class="num">${formatFactor(item.fator_pool)}</td>
        <td class="num"><strong>${formatBRL(item.bonus_final)}</strong></td>
        <td>${renderFlagBadges(item.flags_outlier)}</td>
      </tr>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2>Exportação para Folha / Financeiro</h2>
          <p>Baixe a base completa com ${items.length} colaboradores e todas as colunas de trilha de auditoria.</p>
        </div>
        <div class="btn-group">
          <button type="button" id="btn-export-xlsx" class="btn btn-primary">Exportar Folha (.xlsx)</button>
          <button type="button" id="btn-export-csv" class="btn">Exportar Folha (.csv UTF-8 BOM)</button>
        </div>
      </div>

      <div class="grid-3">
        <div class="kpi-card">
          <div class="kpi-label">Linhas na Exportação</div>
          <div class="kpi-value num">${items.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Soma Bônus Final (Auditada)</div>
          <div class="kpi-value num">${formatBRL(summary.total_bonus)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Fator de Pool Aplicado</div>
          <div class="kpi-value num">${formatFactor(summary.fator_pool)}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Prévia da Folha de Pagamento</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nome</th>
              <th>CC</th>
              <th>Área</th>
              <th>Nível</th>
              <th>Ating. Pond.</th>
              <th>Curva</th>
              <th>Prop.</th>
              <th>Pool</th>
              <th>Bônus Final</th>
              <th>Auditoria</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#btn-export-xlsx')?.addEventListener('click', callbacks.onExportXLSX);
  container.querySelector('#btn-export-csv')?.addEventListener('click', callbacks.onExportCSV);
}
