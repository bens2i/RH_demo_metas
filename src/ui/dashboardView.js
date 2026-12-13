// dashboardView.js — Aba 3: Cards KPI, gráficos Chart.js e tabela de Outliers

import { AREAS } from '../data/constants.js';
import { calculateCurveFactor } from '../engine/curve.js';
import { escapeHtml, formatBRL, formatPercent, renderFlagBadges } from './formatters.js';

const chartInstances = [];

function destroyCharts() {
  while (chartInstances.length > 0) {
    const ch = chartInstances.pop();
    if (ch && typeof ch.destroy === 'function') ch.destroy();
  }
}

export function renderDashboardView(container, result, params, callbacks) {
  destroyCharts();

  const { items, summary } = result;
  const outliers = items.filter((i) => i.flags_outlier.length > 0);

  const outlierRows =
    outliers.length > 0
      ? outliers
          .map(
            (item) => `
          <tr>
            <td class="num">${escapeHtml(item.id_colaborador)}</td>
            <td><strong>${escapeHtml(item.nome)}</strong></td>
            <td>${escapeHtml(item.area)}</td>
            <td class="num">${formatPercent(item.ating_ponderado)}</td>
            <td class="num">${formatBRL(item.bonus_final)}</td>
            <td>${renderFlagBadges(item.flags_outlier)}</td>
            <td>
              <button type="button" class="btn btn-sm" data-open-statement="${escapeHtml(item.id_colaborador)}">
                Ver Extrato
              </button>
            </td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="7">Nenhum outlier identificado no cenário atual.</td></tr>`;

  container.innerHTML = `
    <div class="grid-4" style="margin-bottom: 1rem;">
      <div class="kpi-card">
        <div class="kpi-label">Total de Bônus</div>
        <div class="kpi-value num">${formatBRL(summary.total_bonus)}</div>
        <div class="kpi-sub">${summary.elegiveis_com_bonus} de ${summary.total_colaboradores} elegíveis</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">% da Folha Anual</div>
        <div class="kpi-value num">${formatPercent(summary.percentual_folha_anual)}</div>
        <div class="kpi-sub">Folha mensal: ${formatBRL(summary.total_folha_mensal)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Média por Elegível</div>
        <div class="kpi-value num">${formatBRL(summary.media_bonus_elegiveis)}</div>
        <div class="kpi-sub">Desvio padrão: ${formatBRL(summary.desvio_padrao_elegiveis)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Outliers Detectados</div>
        <div class="kpi-value num">${summary.total_outliers}</div>
        <div class="kpi-sub">Teto, piso, gatilho, carência ou alto valor</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Bônus Total por Área (R$)</h3>
        <div class="chart-wrapper">
          <canvas id="chart-area"></canvas>
        </div>
      </div>
      <div class="card">
        <h3>Distribuição de Atingimento Ponderado</h3>
        <div class="chart-wrapper">
          <canvas id="chart-dist"></canvas>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Curva de Aceleração Configurada (Piso ${params.curva.piso}% / Alvo ${params.curva.alvo}% / Teto ${params.curva.teto}%)</h3>
      <div class="chart-wrapper">
        <canvas id="chart-curve"></canvas>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Auditoria Automática de Outliers (${outliers.length})</h3>
      </div>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Colaborador</th>
              <th>Área</th>
              <th>Ating. Pond.</th>
              <th>Bônus Final</th>
              <th>Flags</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>${outlierRows}</tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-open-statement]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onOpenStatement(btn.getAttribute('data-open-statement'));
    });
  });

  const Chart = globalThis.Chart;
  if (!Chart) return;

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#eef2fa' : '#1a2234';
  const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(26,34,52,0.08)';

  // 1. Bônus por Área
  const areaCtx = container.querySelector('#chart-area');
  if (areaCtx) {
    chartInstances.push(
      new Chart(areaCtx, {
        type: 'bar',
        data: {
          labels: [...AREAS],
          datasets: [
            {
              label: 'Bônus Total (R$)',
              data: AREAS.map((a) => summary.por_area[a]?.total_bonus ?? 0),
              backgroundColor: ['#7c8ef7', '#73c6a8', '#f0b86e', '#d68fd6'],
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: { ticks: { color: textColor }, grid: { color: gridColor } },
          },
        },
      })
    );
  }

  // 2. Distribuição de Atingimento Ponderado
  const buckets = [0, 0, 0, 0];
  for (const item of items) {
    if (item.ating_ponderado < 80) buckets[0] += 1;
    else if (item.ating_ponderado < 100) buckets[1] += 1;
    else if (item.ating_ponderado <= 120) buckets[2] += 1;
    else buckets[3] += 1;
  }

  const distCtx = container.querySelector('#chart-dist');
  if (distCtx) {
    chartInstances.push(
      new Chart(distCtx, {
        type: 'bar',
        data: {
          labels: ['< 80%', '80% – 99%', '100% – 120%', '> 120%'],
          datasets: [
            {
              label: 'Colaboradores',
              data: buckets,
              backgroundColor: ['#e88d8d', '#f0c475', '#73c6a8', '#7c8ef7'],
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: { ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } },
          },
        },
      })
    );
  }

  // 3. Curva de Aceleração
  const curveLabels = [];
  const curveValues = [];
  for (let x = 60; x <= 140; x += 5) {
    curveLabels.push(`${x}%`);
    curveValues.push(calculateCurveFactor(x, params.curva).fator_curva);
  }

  const curveCtx = container.querySelector('#chart-curve');
  if (curveCtx) {
    chartInstances.push(
      new Chart(curveCtx, {
        type: 'line',
        data: {
          labels: curveLabels,
          datasets: [
            {
              label: 'Fator da Curva',
              data: curveValues,
              borderColor: isDark ? '#8fa2ff' : '#4b5fd6',
              backgroundColor: isDark ? 'rgba(143,162,255,0.18)' : 'rgba(75,95,214,0.12)',
              fill: true,
              tension: 0.1,
              pointRadius: 3,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: textColor } } },
          scales: {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true },
          },
        },
      })
    );
  }
}
