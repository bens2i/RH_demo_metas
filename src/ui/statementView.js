// statementView.js — Aba 4: Extrato Individual passo a passo + impressão

import {
  escapeHtml,
  formatBRL,
  formatPercent,
  formatFactor,
  renderFlagBadges,
} from './formatters.js';

export function renderStatementView(container, result, selectedId, callbacks) {
  const { items } = result;
  if (!items.length) {
    container.innerHTML = '<div class="card"><p>Nenhum colaborador na base ativa.</p></div>';
    return;
  }

  const current = items.find((i) => i.id_colaborador === selectedId) || items[0];

  const options = items
    .map(
      (i) =>
        `<option value="${escapeHtml(i.id_colaborador)}" ${i.id_colaborador === current.id_colaborador ? 'selected' : ''}>
          ${escapeHtml(i.id_colaborador)} — ${escapeHtml(i.nome)} (${escapeHtml(i.area)})
        </option>`
    )
    .join('');

  container.innerHTML = `
    <div class="card no-print">
      <div class="card-header">
        <div class="field" style="flex: 1; min-width: 240px; margin-bottom: 0;">
          <label for="select-statement-emp">Selecionar Colaborador</label>
          <select id="select-statement-emp">${options}</select>
        </div>
        <button type="button" id="btn-print-statement" class="btn btn-primary">
          Imprimir / Salvar PDF
        </button>
      </div>
    </div>

    <div class="statement-box">
      <div class="card-header">
        <div>
          <h2>Extrato Individual de Bônus / PLR</h2>
          <p>${escapeHtml(current.nome)} (${escapeHtml(current.id_colaborador)}) — ${escapeHtml(current.cargo)}</p>
        </div>
        <div>${renderFlagBadges(current.flags_outlier)}</div>
      </div>

      <div class="grid-3" style="margin-bottom: 1rem;">
        <div class="kpi-card">
          <div class="kpi-label">Área / Centro de Custo</div>
          <div class="kpi-value" style="font-size: 1.05rem;">${escapeHtml(current.area)}</div>
          <div class="kpi-sub">${escapeHtml(current.centro_custo)} — ${escapeHtml(current.nivel)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Salário Mensal</div>
          <div class="kpi-value num" style="font-size: 1.05rem;">${formatBRL(current.salario_mensal)}</div>
          <div class="kpi-sub">Múltiplo Alvo: ${current.multiplo_alvo}x</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Alvo Nominal (100%)</div>
          <div class="kpi-value num" style="font-size: 1.05rem;">${formatBRL(current.salario_mensal * current.multiplo_alvo)}</div>
          <div class="kpi-sub">Base antes da curva e proporcionalidade</div>
        </div>
      </div>

      <h3>Memória de Cálculo Passo a Passo</h3>

      <div class="statement-step">
        <span><strong>1. Meta Corporativa</strong> (peso ${current.peso_corp}%)</span>
        <span class="num">${formatPercent(current.ating_corp)} — Gatilho: ${current.passou_gatilho_corp ? 'Aprovado' : 'Não atingido'}</span>
      </div>
      <div class="statement-step">
        <span><strong>2. Meta de Área (${escapeHtml(current.area)})</strong> (peso ${current.peso_area}%)</span>
        <span class="num">${formatPercent(current.ating_area)} — Gatilho: ${current.passou_gatilho_area ? 'Aprovado' : 'Não atingido'}</span>
      </div>
      <div class="statement-step">
        <span><strong>3. Meta Individual</strong> (peso ${current.peso_ind}%)</span>
        <span class="num">${formatPercent(current.ating_ind)}</span>
      </div>
      ${
        current.motivo_trava
          ? `<div class="statement-step"><span class="delta-neg"><strong>Trava de Gatilho:</strong> ${escapeHtml(current.motivo_trava)}</span></div>`
          : ''
      }
      <div class="statement-step">
        <span><strong>4. Atingimento Ponderado</strong></span>
        <span class="num"><strong>${formatPercent(current.ating_ponderado, 2)}</strong></span>
      </div>
      <div class="statement-step">
        <span><strong>5. Fator da Curva de Aceleração</strong></span>
        <span class="num">${formatFactor(current.fator_curva)}</span>
      </div>
      <div class="statement-step">
        <span><strong>6. Bônus Teórico</strong> (Salário × Múltiplo × Fator Curva)</span>
        <span class="num">${formatBRL(current.bonus_teorico)}</span>
      </div>
      <div class="statement-step">
        <span><strong>7. Proporcionalidade &amp; Carência</strong> (${current.dias_elegiveis} / ${current.dias_ano} dias — ${current.elegivel_carencia ? 'Elegível' : 'Inelegível'})</span>
        <span class="num">Fator ${formatFactor(current.fator_proporcionalidade)} → ${formatBRL(current.bonus_proporcional)}</span>
      </div>
      <div class="statement-step">
        <span><strong>8. Rateio de Pool</strong></span>
        <span class="num">Fator Pool ${formatFactor(current.fator_pool)}</span>
      </div>

      <div class="statement-total">
        <span style="font-size: 1.1rem; font-weight: 700;">Bônus Final Auditado</span>
        <span class="num" style="font-size: 1.5rem; font-weight: 700;">${formatBRL(current.bonus_final)}</span>
      </div>
    </div>
  `;

  container.querySelector('#select-statement-emp')?.addEventListener('change', (e) => {
    callbacks.onSelectEmployee(e.target.value);
  });

  container.querySelector('#btn-print-statement')?.addEventListener('click', () => {
    window.print();
  });
}
