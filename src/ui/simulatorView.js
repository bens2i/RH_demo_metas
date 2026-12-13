// simulatorView.js — Aba 2: Sliders de cenários e comparativo Base vs. Simulado

import { AREAS, MODOS_POOL } from '../data/constants.js';
import { escapeHtml, formatBRL, formatPercent, formatFactor } from './formatters.js';

export function renderSimulatorView(container, state, baseResult, simResult, callbacks) {
  const { simParams } = state;

  const baseSum = baseResult.summary;
  const simSum = simResult.summary;
  const deltaTotal = simSum.total_bonus - baseSum.total_bonus;
  const deltaPct = baseSum.total_bonus > 0 ? (deltaTotal / baseSum.total_bonus) * 100 : 0;
  const deltaCls = deltaTotal >= 0 ? 'delta-pos' : 'delta-neg';
  const deltaSign = deltaTotal >= 0 ? '+' : '';

  const areaSliders = AREAS.map(
    (area) => `
      <div class="field">
        <label for="sim-area-${escapeHtml(area)}">
          ${escapeHtml(area)}: <strong id="sim-val-area-${escapeHtml(area)}">${simParams.atingimento_areas[area]}%</strong>
        </label>
        <input type="range" id="sim-area-${escapeHtml(area)}" min="50" max="150" step="1"
          data-sim-area="${escapeHtml(area)}" value="${simParams.atingimento_areas[area]}">
      </div>
    `
  ).join('');

  const areaRows = AREAS.map((area) => {
    const bVal = baseSum.por_area[area]?.total_bonus ?? 0;
    const sVal = simSum.por_area[area]?.total_bonus ?? 0;
    const diff = sVal - bVal;
    const pct = bVal > 0 ? (diff / bVal) * 100 : 0;
    const cls = diff >= 0 ? 'delta-pos' : 'delta-neg';
    const sign = diff >= 0 ? '+' : '';
    return `
      <tr>
        <td><strong>${escapeHtml(area)}</strong></td>
        <td class="num">${formatBRL(bVal)}</td>
        <td class="num">${formatBRL(sVal)}</td>
        <td class="num ${cls}">${sign}${formatBRL(diff)}</td>
        <td class="num ${cls}">${sign}${formatPercent(pct)}</td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2>Simulador de Cenários em Tempo Real</h2>
          <p>Ajuste atingimentos e orçamento para comparar o impacto financeiro contra o Cenário Base.</p>
        </div>
        <button type="button" id="btn-reset-sim" class="btn">Igualar ao Cenário Base</button>
      </div>

      <div class="grid-2">
        <div>
          <div class="field">
            <label for="sim-corp">
              Atingimento Corporativo: <strong id="sim-val-corp">${simParams.atingimento_corporativo}%</strong>
            </label>
            <input type="range" id="sim-corp" min="50" max="150" step="1" value="${simParams.atingimento_corporativo}">
          </div>
          ${areaSliders}
        </div>
        <div>
          <div class="field">
            <label for="sim-modo-pool">Modo de Pool Simulado</label>
            <select id="sim-modo-pool">
              ${MODOS_POOL.map((m) => `<option value="${m}" ${simParams.modo_pool === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="sim-pool-valor">
              Orçamento / Pool Simulado: <strong id="sim-val-pool">${formatBRL(simParams.pool_valor)}</strong>
            </label>
            <input type="range" id="sim-pool-valor" min="100000" max="2000000" step="25000" value="${simParams.pool_valor}">
          </div>
        </div>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom: 1rem;">
      <div class="kpi-card">
        <div class="kpi-label">Cenário Base</div>
        <div class="kpi-value num">${formatBRL(baseSum.total_bonus)}</div>
        <div class="kpi-sub">${formatPercent(baseSum.percentual_folha_anual)} da folha anual</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Cenário Simulado</div>
        <div class="kpi-value num">${formatBRL(simSum.total_bonus)}</div>
        <div class="kpi-sub">${formatPercent(simSum.percentual_folha_anual)} da folha anual</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Impacto Financeiro</div>
        <div class="kpi-value num ${deltaCls}">${deltaSign}${formatBRL(deltaTotal)}</div>
        <div class="kpi-sub ${deltaCls}">${deltaSign}${formatPercent(deltaPct)} vs. Base</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Fator de Pool (Simulado)</div>
        <div class="kpi-value num">${formatFactor(simSum.fator_pool)}</div>
        <div class="kpi-sub">Modo: ${escapeHtml(simParams.modo_pool)}</div>
      </div>
    </div>

    <div class="card">
      <h3>Comparativo por Área</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Área</th>
              <th>Cenário Base</th>
              <th>Cenário Simulado</th>
              <th>Variação (R$)</th>
              <th>Variação (%)</th>
            </tr>
          </thead>
          <tbody>${areaRows}</tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#btn-reset-sim')?.addEventListener('click', callbacks.onResetSim);

  container.querySelector('#sim-corp')?.addEventListener('input', (e) => {
    simParams.atingimento_corporativo = Number(e.target.value);
    callbacks.onSimChange();
  });

  container.querySelectorAll('[data-sim-area]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const area = e.target.getAttribute('data-sim-area');
      simParams.atingimento_areas[area] = Number(e.target.value);
      callbacks.onSimChange();
    });
  });

  container.querySelector('#sim-modo-pool')?.addEventListener('change', (e) => {
    simParams.modo_pool = e.target.value;
    callbacks.onSimChange();
  });

  container.querySelector('#sim-pool-valor')?.addEventListener('input', (e) => {
    simParams.pool_valor = Number(e.target.value);
    callbacks.onSimChange();
  });
}
