// paramsView.js — Aba 1: Parâmetros, tabela editável, upload e template

import { AREAS, NIVEIS, MODOS_GATILHO, MODOS_POOL } from '../data/constants.js';
import { escapeHtml, formatBRL } from './formatters.js';

export function renderParamsView(container, state, callbacks) {
  const { baseParams, employees, importErrors, importSuccess } = state;

  const errorBanner =
    importErrors && importErrors.length > 0
      ? `<div class="alert alert-danger" role="alert">
          <strong>Importação abortada — base anterior mantida intacta:</strong>
          <ul style="margin: 0.5rem 0 0 1.25rem; padding: 0;">
            ${importErrors.slice(0, 20).map((e) => `<li>${escapeHtml(e.mensagem || e)}</li>`).join('')}
            ${importErrors.length > 20 ? `<li>... e mais ${importErrors.length - 20} erro(s).</li>` : ''}
          </ul>
        </div>`
      : '';

  const successBanner = importSuccess
    ? `<div class="alert alert-success" role="status">${escapeHtml(importSuccess)}</div>`
    : '';

  const areaFields = AREAS.map(
    (area) => `
      <div class="field">
        <label for="param-area-${escapeHtml(area)}">Atingimento ${escapeHtml(area)} (%)</label>
        <input type="number" step="0.5" min="0" max="300" id="param-area-${escapeHtml(area)}"
          data-area-input="${escapeHtml(area)}" value="${baseParams.atingimento_areas[area]}">
      </div>
    `
  ).join('');

  const pesosRows = NIVEIS.map((nivel) => {
    const p = baseParams.pesos[nivel];
    const soma = Number((p.corp + p.area + p.ind).toFixed(2));
    const ok = Math.abs(soma - 100) < 0.001;
    return `
      <tr>
        <td><strong>${escapeHtml(nivel)}</strong></td>
        <td><input class="table-input" type="number" min="0" max="100" step="1" data-peso-nivel="${escapeHtml(nivel)}" data-peso-tipo="corp" value="${p.corp}"></td>
        <td><input class="table-input" type="number" min="0" max="100" step="1" data-peso-nivel="${escapeHtml(nivel)}" data-peso-tipo="area" value="${p.area}"></td>
        <td><input class="table-input" type="number" min="0" max="100" step="1" data-peso-nivel="${escapeHtml(nivel)}" data-peso-tipo="ind" value="${p.ind}"></td>
        <td class="num"><span class="badge ${ok ? 'badge-success' : 'badge-danger'}">${soma}%</span></td>
      </tr>
    `;
  }).join('');

  const empRows = employees
    .map(
      (emp, idx) => `
      <tr>
        <td class="num">${escapeHtml(emp.id_colaborador)}</td>
        <td>${escapeHtml(emp.nome)}</td>
        <td>${escapeHtml(emp.area)}</td>
        <td>${escapeHtml(emp.nivel)}</td>
        <td class="num">
          <input class="table-input" type="number" min="1" step="100" data-emp-idx="${idx}" data-emp-field="salario_mensal" value="${emp.salario_mensal}">
        </td>
        <td class="num">
          <input class="table-input" type="number" min="0" max="24" step="0.1" data-emp-idx="${idx}" data-emp-field="multiplo_alvo" value="${emp.multiplo_alvo}">
        </td>
        <td class="num">
          <input class="table-input" type="number" min="0" max="300" step="1" data-emp-idx="${idx}" data-emp-field="atingimento_individual" value="${emp.atingimento_individual}">
        </td>
        <td class="num">
          <input class="table-input" type="number" min="0" max="366" step="1" data-emp-idx="${idx}" data-emp-field="dias_afastamento" value="${emp.dias_afastamento}">
        </td>
      </tr>
    `
    )
    .join('');

  container.innerHTML = `
    ${errorBanner}
    ${successBanner}

    <div class="card">
      <div class="card-header">
        <div>
          <h2>Importação e Base de Dados</h2>
          <p>Carregue sua planilha (.xlsx ou .csv) ou utilize a base fictícia de 30 colaboradores.</p>
        </div>
        <div class="btn-group">
          <button type="button" id="btn-download-template" class="btn btn-primary">Baixar Planilha Modelo (.xlsx)</button>
          <button type="button" id="btn-restore-demo" class="btn">Restaurar Base Demo</button>
        </div>
      </div>
      <div class="field" style="margin-bottom: 0;">
        <label for="input-import-file">Importar arquivo (.xlsx ou .csv)</label>
        <input type="file" id="input-import-file" accept=".xlsx,.xls,.csv">
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Metas Corporativas e de Área</h3>
        <div class="grid-2">
          <div class="field">
            <label for="param-ano-base">Ano-Base</label>
            <input type="number" id="param-ano-base" min="2000" max="2100" step="1" value="${baseParams.ano_base}">
          </div>
          <div class="field">
            <label for="param-ating-corp">Atingimento Corporativo (%)</label>
            <input type="number" id="param-ating-corp" min="0" max="300" step="0.5" value="${baseParams.atingimento_corporativo}">
          </div>
        </div>
        <div class="grid-2">
          ${areaFields}
        </div>
      </div>

      <div class="card">
        <h3>Gatilhos, Carência e Pool</h3>
        <div class="grid-2">
          <div class="field">
            <label for="param-gatilho-corp">Gatilho Corporativo Mín. (%)</label>
            <input type="number" id="param-gatilho-corp" min="0" max="200" step="1" value="${baseParams.gatilho_corp_min}">
          </div>
          <div class="field">
            <label for="param-gatilho-area">Gatilho Área Mín. (%)</label>
            <input type="number" id="param-gatilho-area" min="0" max="200" step="1" value="${baseParams.gatilho_area_min}">
          </div>
          <div class="field">
            <label for="param-modo-gatilho">Modo de Gatilho</label>
            <select id="param-modo-gatilho">
              ${MODOS_GATILHO.map((m) => `<option value="${m}" ${baseParams.modo_gatilho === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="param-carencia">Carência Mínima (dias)</label>
            <input type="number" id="param-carencia" min="0" max="365" step="1" value="${baseParams.carencia_minima_dias}">
          </div>
          <div class="field">
            <label for="param-modo-pool">Modo de Pool</label>
            <select id="param-modo-pool">
              ${MODOS_POOL.map((m) => `<option value="${m}" ${baseParams.modo_pool === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="param-pool-valor">Valor do Pool (R$)</label>
            <input type="number" id="param-pool-valor" min="0" step="5000" value="${baseParams.pool_valor}">
          </div>
        </div>
        <label class="checkbox-row">
          <input type="checkbox" id="param-descontar-ferias" ${baseParams.descontar_ferias ? 'checked' : ''}>
          <span>Descontar dias de férias da proporcionalidade</span>
        </label>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Curva de Aceleração</h3>
        <div class="grid-3">
          <div class="field">
            <label for="curva-piso">Piso (%)</label>
            <input type="number" id="curva-piso" min="0" max="300" step="1" value="${baseParams.curva.piso}">
          </div>
          <div class="field">
            <label for="curva-alvo">Alvo (%)</label>
            <input type="number" id="curva-alvo" min="0" max="300" step="1" value="${baseParams.curva.alvo}">
          </div>
          <div class="field">
            <label for="curva-teto">Teto (%)</label>
            <input type="number" id="curva-teto" min="0" max="300" step="1" value="${baseParams.curva.teto}">
          </div>
          <div class="field">
            <label for="curva-fator-piso">Fator Piso</label>
            <input type="number" id="curva-fator-piso" min="0" max="5" step="0.05" value="${baseParams.curva.fator_piso}">
          </div>
          <div class="field">
            <label for="curva-fator-alvo">Fator Alvo</label>
            <input type="number" id="curva-fator-alvo" min="0" max="5" step="0.05" value="${baseParams.curva.fator_alvo}">
          </div>
          <div class="field">
            <label for="curva-acelerador">Acelerador Acima Alvo</label>
            <input type="number" id="curva-acelerador" min="0" max="5" step="0.1" value="${baseParams.curva.acelerador_acima_alvo}">
          </div>
        </div>
      </div>

      <div class="card">
        <h3>Pesos dos 3 Níveis por Hierarquia (Soma = 100%)</h3>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Nível</th>
                <th>Corp (%)</th>
                <th>Área (%)</th>
                <th>Indiv (%)</th>
                <th>Soma</th>
              </tr>
            </thead>
            <tbody>${pesosRows}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Base Ativa de Colaboradores (${employees.length})</h3>
        <span class="badge badge-info">Folha Mensal: ${formatBRL(employees.reduce((a, e) => a + e.salario_mensal, 0))}</span>
      </div>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nome</th>
              <th>Área</th>
              <th>Nível</th>
              <th>Salário (R$)</th>
              <th>Múltiplo</th>
              <th>Ating. Ind (%)</th>
              <th>Afast. (dias)</th>
            </tr>
          </thead>
          <tbody>${empRows}</tbody>
        </table>
      </div>
    </div>
  `;

  // Bindings
  container.querySelector('#btn-download-template')?.addEventListener('click', callbacks.onDownloadTemplate);
  container.querySelector('#btn-restore-demo')?.addEventListener('click', callbacks.onRestoreDemo);
  container.querySelector('#input-import-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) callbacks.onImportFile(file);
  });

  const bindNum = (selector, updater) => {
    container.querySelector(selector)?.addEventListener('change', (e) => {
      const val = Number(e.target.value);
      if (Number.isFinite(val)) updater(val);
      callbacks.onParamsChange();
    });
  };

  bindNum('#param-ano-base', (v) => { baseParams.ano_base = Math.round(v); });
  bindNum('#param-ating-corp', (v) => { baseParams.atingimento_corporativo = v; });
  bindNum('#param-gatilho-corp', (v) => { baseParams.gatilho_corp_min = v; });
  bindNum('#param-gatilho-area', (v) => { baseParams.gatilho_area_min = v; });
  bindNum('#param-carencia', (v) => { baseParams.carencia_minima_dias = v; });
  bindNum('#param-pool-valor', (v) => { baseParams.pool_valor = v; });
  bindNum('#curva-piso', (v) => { baseParams.curva.piso = v; });
  bindNum('#curva-alvo', (v) => { baseParams.curva.alvo = v; });
  bindNum('#curva-teto', (v) => { baseParams.curva.teto = v; });
  bindNum('#curva-fator-piso', (v) => { baseParams.curva.fator_piso = v; });
  bindNum('#curva-fator-alvo', (v) => { baseParams.curva.fator_alvo = v; });
  bindNum('#curva-acelerador', (v) => { baseParams.curva.acelerador_acima_alvo = v; });

  container.querySelector('#param-modo-gatilho')?.addEventListener('change', (e) => {
    baseParams.modo_gatilho = e.target.value;
    callbacks.onParamsChange();
  });

  container.querySelector('#param-modo-pool')?.addEventListener('change', (e) => {
    baseParams.modo_pool = e.target.value;
    callbacks.onParamsChange();
  });

  container.querySelector('#param-descontar-ferias')?.addEventListener('change', (e) => {
    baseParams.descontar_ferias = e.target.checked;
    callbacks.onParamsChange();
  });

  container.querySelectorAll('[data-area-input]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const area = e.target.getAttribute('data-area-input');
      const val = Number(e.target.value);
      if (Number.isFinite(val)) baseParams.atingimento_areas[area] = val;
      callbacks.onParamsChange();
    });
  });

  container.querySelectorAll('[data-peso-nivel]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const nivel = e.target.getAttribute('data-peso-nivel');
      const tipo = e.target.getAttribute('data-peso-tipo');
      const val = Number(e.target.value);
      if (Number.isFinite(val)) baseParams.pesos[nivel][tipo] = val;
      callbacks.onParamsChange();
    });
  });

  container.querySelectorAll('[data-emp-idx]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const idx = Number(e.target.getAttribute('data-emp-idx'));
      const field = e.target.getAttribute('data-emp-field');
      const val = Number(e.target.value);
      if (Number.isFinite(val) && employees[idx]) {
        employees[idx][field] = val;
        callbacks.onEmployeesChange();
      }
    });
  });
}
