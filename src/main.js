// main.js — Bootstrap, estado global da aplicação e roteamento de abas

import { createDefaultParams } from './data/constants.js';
import { getDemoEmployees } from './data/demoDataset.js';
import { validateParams } from './data/validator.js';
import { calculateBonus } from './engine/bonusCalculator.js';
import { downloadTemplateXLSX } from './io/templateGenerator.js';
import { importSpreadsheetFile } from './io/fileImporter.js';
import { exportPayrollCSV, exportPayrollXLSX } from './io/payrollExporter.js';
import { renderParamsView } from './ui/paramsView.js';
import { renderSimulatorView } from './ui/simulatorView.js';
import { renderDashboardView } from './ui/dashboardView.js';
import { renderStatementView } from './ui/statementView.js';
import { renderExportView } from './ui/exportView.js';

function cloneParams(p) {
  return JSON.parse(JSON.stringify(p));
}

const state = {
  employees: getDemoEmployees(),
  baseParams: createDefaultParams(),
  simParams: createDefaultParams(),
  activeTab: 'params',
  selectedEmployeeId: 'COL001',
  importErrors: [],
  importSuccess: '',
};

let lastBaseResult = null;

function initTheme() {
  const saved = localStorage.getItem('bonus_rh_theme') || 'light';
  applyTheme(saved);

  const btn = document.getElementById('btn-theme-toggle');
  btn?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    applyTheme(next);
    localStorage.setItem('bonus_rh_theme', next);
    if (state.activeTab === 'dashboard') {
      renderApp();
    }
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? 'Tema Claro' : 'Tema Escuro';
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.getAttribute('data-tab') === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `view-${tabName}`);
  });
  renderApp();
}

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.getAttribute('data-tab'));
    });
  });
}

function renderApp() {
  const alertEl = document.getElementById('global-alert');
  const validation = validateParams(state.baseParams);

  if (!validation.valid) {
    alertEl.textContent = `Recálculo bloqueado — corrija os parâmetros: ${validation.errors.join(' | ')}`;
    alertEl.classList.remove('hidden');
  } else {
    alertEl.classList.add('hidden');
    alertEl.textContent = '';
    lastBaseResult = calculateBonus(state.employees, state.baseParams);
  }

  if (state.activeTab === 'params') {
    renderParamsView(document.getElementById('view-params'), state, {
      onDownloadTemplate: () => downloadTemplateXLSX(state.baseParams, state.employees),
      onRestoreDemo: () => {
        state.employees = getDemoEmployees();
        state.baseParams = createDefaultParams();
        state.simParams = createDefaultParams();
        state.selectedEmployeeId = state.employees[0]?.id_colaborador || '';
        state.importErrors = [];
        state.importSuccess = 'Base Demo restaurada com 30 colaboradores e parâmetros padrão.';
        renderApp();
      },
      onImportFile: async (file) => {
        state.importErrors = [];
        state.importSuccess = '';
        try {
          const res = await importSpreadsheetFile(file, state.baseParams.ano_base);
          if (!res.valid) {
            state.importErrors = res.errors;
          } else {
            state.employees = res.employees;
            if (res.paramsPatch) {
              if (res.paramsPatch.ano_base) state.baseParams.ano_base = res.paramsPatch.ano_base;
              if (res.paramsPatch.atingimento_corporativo !== undefined) {
                state.baseParams.atingimento_corporativo = res.paramsPatch.atingimento_corporativo;
              }
              if (res.paramsPatch.atingimento_areas) {
                state.baseParams.atingimento_areas = {
                  ...state.baseParams.atingimento_areas,
                  ...res.paramsPatch.atingimento_areas,
                };
              }
              state.simParams = cloneParams(state.baseParams);
            }
            state.selectedEmployeeId = state.employees[0]?.id_colaborador || '';
            state.importSuccess = `Arquivo "${file.name}" importado com sucesso (${res.employees.length} colaboradores).`;
          }
        } catch (err) {
          state.importErrors = [{ mensagem: err.message || 'Erro ao ler arquivo.' }];
        }
        renderApp();
      },
      onParamsChange: () => {
        state.simParams = cloneParams(state.baseParams);
        renderApp();
      },
      onEmployeesChange: () => {
        renderApp();
      },
    });
    return;
  }

  if (!lastBaseResult) return;

  if (state.activeTab === 'simulator') {
    // Garante que pesos e curva do simulador acompanhem os parâmetros base válidos
    state.simParams.pesos = cloneParams(state.baseParams.pesos);
    state.simParams.curva = cloneParams(state.baseParams.curva);
    state.simParams.ano_base = state.baseParams.ano_base;
    state.simParams.gatilho_corp_min = state.baseParams.gatilho_corp_min;
    state.simParams.gatilho_area_min = state.baseParams.gatilho_area_min;
    state.simParams.modo_gatilho = state.baseParams.modo_gatilho;
    state.simParams.carencia_minima_dias = state.baseParams.carencia_minima_dias;
    state.simParams.descontar_ferias = state.baseParams.descontar_ferias;

    const simResult = calculateBonus(state.employees, state.simParams);
    renderSimulatorView(document.getElementById('view-simulator'), state, lastBaseResult, simResult, {
      onResetSim: () => {
        state.simParams = cloneParams(state.baseParams);
        renderApp();
      },
      onSimChange: () => {
        renderApp();
      },
    });
    return;
  }

  if (state.activeTab === 'dashboard') {
    renderDashboardView(document.getElementById('view-dashboard'), lastBaseResult, state.baseParams, {
      onOpenStatement: (empId) => {
        state.selectedEmployeeId = empId;
        switchTab('statement');
      },
    });
    return;
  }

  if (state.activeTab === 'statement') {
    renderStatementView(
      document.getElementById('view-statement'),
      lastBaseResult,
      state.selectedEmployeeId,
      {
        onSelectEmployee: (empId) => {
          state.selectedEmployeeId = empId;
          renderApp();
        },
      }
    );
    return;
  }

  if (state.activeTab === 'export') {
    renderExportView(document.getElementById('view-export'), lastBaseResult, {
      onExportXLSX: () => exportPayrollXLSX(lastBaseResult.items),
      onExportCSV: () => exportPayrollCSV(lastBaseResult.items),
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initTabs();
  renderApp();
});
