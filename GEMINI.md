# GEMINI.md — Simulador & Motor de Metas e Bônus (RH / PLR)

## 1. Objetivo e Escopo do Projeto

### Objetivo
Construir uma aplicação web **100% estática (client-side)** de demonstração comercial para portfólio que sistematiza o cálculo, a simulação e a auditoria de programas de **Metas, Bônus e PLR**. A aplicação substitui planilhas frágeis por um motor determinístico, auditável e interativo, carregado de imediato com uma base fictícia realista e compatível com importação/exportação de arquivos `.xlsx` e `.csv`.

### Dentro do Escopo
1. **Motor de Cálculo em 3 Níveis:** Metas Corporativas, de Área e Individuais com pesos por nível hierárquico, gatilhos, curva de aceleração (piso/alvo/teto), proporcionalidade temporal e rateio de pool fixo.
2. **Parâmetros & Base de Dados:** Edição interativa de regras e colaboradores, botão **"Baixar Planilha Modelo (.xlsx)"**, importação de `.xlsx`/`.csv` com validação estrita e botão **"Restaurar Base Demo"**.
3. **Simulador de Cenários:** Sliders em tempo real comparando `Cenário Base` vs. `Cenário Simulado` (impacto financeiro em R$, % da folha e variação por área).
4. **Dashboard Gerencial:** KPIs consolidados, gráficos responsivos (área, distribuição de atingimento e curva de aceleração) e tabela automática de **Outliers**.
5. **Extrato Individual (Holerite de Bônus):** Memória de cálculo passo a passo por colaborador com suporte a impressão/PDF (`@media print`).
6. **Exportação para Folha/Financeiro:** Download de `.xlsx` e `.csv` (UTF-8 com BOM) contendo valores finais e colunas completas de auditoria.
7. **UI Mobile-First com Tema Claro/Escuro:** Paleta pastel suave, alternância persistida em `localStorage` e funcionamento nativo no GitHub Pages.

### Fora do Escopo
- Backend, banco de dados remoto, autenticação/login ou envio de e-mails.
- Integração com APIs de IA ou chamadas de rede externas além do carregamento de bibliotecas estáticas via CDN (SheetJS e Chart.js).
- Cálculo de encargos trabalhistas/tributários (IRRF/INSS sobre PLR).

### Critério Objetivo de Sucesso
- Todos os testes unitários do motor de cálculo (`node --test`) passam com 100% de sucesso no PowerShell.
- A página `index.html` abre sem erros de console, calcula os 30 colaboradores da base demo em < 50ms, importa a própria planilha modelo `.xlsx` sem perdas e renderiza sem rolagem horizontal em viewports de `360px` a `1440px`.

---

## 2. Ambiente, Agente e Stack Técnica

- **Sistema Operacional:** Windows (PowerShell).
- **Agente Executor:** O **próprio Antigravity** atua como agente executor de desenvolvimento, validação e testes locais. **Não utilizar API do Gemini, não instalar `google-genai` e não exigir `GEMINI_API_KEY`.**
- **Stack do Web App (Runtime no navegador):**
  - HTML5 semântico, CSS3 puro (Custom Properties, Flexbox, Grid) e JavaScript ES6+ modular (`type="module"`).
  - **Bibliotecas permitidas via CDN (versão fixada):**
    - SheetJS (`xlsx` 0.18.5) para leitura e geração de `.xlsx`/`.csv`.
    - Chart.js (`4.4.x`) para gráficos do dashboard e curva de aceleração.
- **Stack de Testes Locais:**
  - Node.js (v18+ ou v20+) utilizando exclusivamente o test runner nativo `node:test` e `node:assert/strict` para validar os módulos puros em `src/engine/` e `src/data/`.
- **Proibições de Stack:**
  - Proibido usar frameworks SPA/build steps (React, Vue, Angular, Vite, Webpack, Tailwind CLI, TypeScript). O repositório deve ser servível diretamente como arquivos estáticos no GitHub Pages.
  - Proibido usar `eval()`, `innerHTML` com dados não sanitizados vindos de CSV/XLSX ou bibliotecas externas não listadas acima.

---

## 3. Arquitetura de Pastas e Módulos

```text
bonus_rh_demo/
├── GEMINI.md
├── .gitignore
├── index.html                    # Entrada única da aplicação (abas, tema, containers)
├── css/
│   ├── theme.css                 # Variáveis CSS (tema claro/escuro pastel) e tipografia
│   ├── layout.css                # Grid responsivo mobile-first, navegação, cards e tabelas
│   └── print.css                 # Estilos dedicados (@media print) para Extrato Individual
├── src/
│   ├── main.js                   # Bootstrap, estado global da aplicação e roteamento de abas
│   ├── data/
│   │   ├── constants.js          # Listas fechadas (áreas, níveis, modos de pool, defaults)
│   │   ├── demoDataset.js        # Base fictícia determinística (30 colaboradores, 4 áreas)
│   │   └── validator.js          # Validação de schema (colaboradores, parâmetros, pesos)
│   ├── engine/
│   │   ├── proportionality.js    # Cálculo de dias elegíveis, admissão, férias e afastamentos
│   │   ├── curve.js              # Cálculo da curva de aceleração (piso, alvo, teto)
│   │   ├── poolAllocator.js      # Modos LIVRE, CAP_ORCAMENTARIO e POOL_EXATO
│   │   └── bonusCalculator.js    # Orquestrador da esteira de cálculo (3 níveis + auditoria)
│   ├── io/
│   │   ├── templateGenerator.js  # Gera e baixa a "Planilha Modelo (.xlsx)" com 2 abas
│   │   ├── fileImporter.js       # Lê .xlsx/.csv via SheetJS e retorna dados + erros
│   │   └── payrollExporter.js    # Exporta .xlsx e .csv (UTF-8 BOM) para folha/financeiro
│   └── ui/
│       ├── formatters.js         # Formatação pt-BR (BRL, %, datas, sanitização de texto)
│       ├── paramsView.js         # Aba 1: Parâmetros, tabela editável, upload e template
│       ├── simulatorView.js      # Aba 2: Sliders de cenários e comparativo Base vs. Simulado
│       ├── dashboardView.js      # Aba 3: Cards KPI, gráficos Chart.js e tabela de Outliers
│       ├── statementView.js      # Aba 4: Extrato Individual passo a passo + impressão
│       └── exportView.js         # Aba 5: Prévia da folha e botões de exportação
└── tests/
    ├── proportionality.test.js   # Testes de datas, ano bissexto, afastamentos e carência
    ├── curve.test.js             # Testes de piso, linearidade, aceleração e teto
    ├── poolAllocator.test.js     # Testes de conservação matemática do pool (< R$ 0,01)
    ├── bonusCalculator.test.js   # Testes ponta a ponta (gatilhos, 3 níveis, outliers)
    └── validator.test.js         # Testes de rejeição de nulos, pesos != 100% e colunas inválidas
4. Contratos de Entrada e Saída (Schemas)4.1. Planilha de Entrada e Planilha Modelo (.xlsx e .csv)Encoding CSV: UTF-8 (com ou sem BOM na leitura; sempre com BOM \uFEFF na exportação).Separador CSV aceito na leitura: ; ou , (detecção automática).Datas: ISO YYYY-MM-DD (preferencial) ou DD/MM/YYYY (convertido internamente para ISO).Números: Aceitar ponto ou vírgula decimal na importação; armazenar internamente como Number (float JS) e arredondar valores monetários finais com Math.round(val * 100) / 100.Colunas Obrigatórias da Base de Colaboradores (Aba Colaboradores no .xlsx ou arquivo .csv)Coluna ExataTipoObrigatórioRegra / Domínioid_colaboradorstringSimÚnico, não vazio (ex.: COL001)nomestringSimTexto não vaziocentro_custostringSimEx.: CC-100areastring (enum)SimLista fechada: Comercial, Operações, Tecnologia, Administrativonivelstring (enum)SimLista fechada: Diretoria, Gerência, Especialista, AnalistacargostringSimTexto não vaziosalario_mensalnumberSim> 0multiplo_alvonumberSim>= 0 e <= 24 (salários alvo)data_admissaodateSim<= fim_ano_basedata_desligamentodateNãoVazio se ativo; se preenchido, >= data_admissaodias_feriasintegerSim>= 0 e <= 60dias_afastamentointegerSim>= 0 e <= 366atingimento_individualnumberSimPercentual >= 0 e <= 300 (ex.: 105 = 105%)Aba Secundária da Planilha Modelo (Metas_Parametros no .xlsx)ano_base (integer, ex.: 2026)atingimento_corporativo (number %, ex.: 102)atingimento_area_Comercial, atingimento_area_Operações, atingimento_area_Tecnologia, atingimento_area_Administrativo (number %)4.2. Schema de Saída por Colaborador (BonusResultItem)Cada item retornado pelo bonusCalculator.js e exportado para folha/auditoria deve conter exatamente:Identificação: id_colaborador, nome, centro_custo, area, nivel, cargoBase: salario_mensal, multiplo_alvoTrilha dos 3 Níveis: peso_corp, peso_area, peso_ind, ating_corp, ating_area, ating_ind, ating_ponderadoGatilhos: passou_gatilho_corp (boolean), passou_gatilho_area (boolean), motivo_trava (string | null)Curva: fator_curva (number, 4 casas decimais)Proporcionalidade: dias_elegiveis (integer), dias_ano (365/366), fator_proporcionalidade (number, 4 casas), elegivel_carencia (boolean)Valores Financeiros: bonus_teorico (R$), bonus_proporcional (R$), fator_pool (number, 4 casas), bonus_final (R$)Classificação de Auditoria: flags_outlier (array fechado: TETO_CURVA, ZERADO_GATILHO, ABAIXO_PISO, INELEGIVEL_CARENCIA, ALTO_VALOR)4.3. Otimização Obrigatória de HTML para Celulares (Mobile-First)<meta name="viewport" content="width=device-width, initial-scale=1.0"> obrigatório no <head>.body com overflow-x: hidden — proibida qualquer rolagem horizontal na página inteira em larguras >= 360px.Layout construído em CSS Grid/Flexbox com quebra obrigatória para coluna única em @media (max-width: 767px).Todas as tabelas de dados devem estar encapsuladas em containers .table-responsive { overflow-x: auto; -webkit-overflow-scrolling: touch; } e, no mobile (< 768px), oferecer leitura clara sem corte de colunas críticas.Gráficos Chart.js configurados com responsive: true, maintainAspectRatio: false dentro de wrappers com altura controlada por media query (240px no mobile, 320px no desktop).Todos os botões, abas, sliders, inputs e selects devem ter área de toque confortável com min-height: 44px.Tema claro/escuro controlado por data-theme="light" | "dark" no <html>, usando paleta pastel de alto contraste (WCAG AA mínimo 4.5:1 para textos).5. Regras de Negócio e Listas Fechadas5.1. Listas Fechadas (Proibido Criar Categorias Fora Destas)Áreas: ["Comercial", "Operações", "Tecnologia", "Administrativo"]Níveis Hierárquicos: ["Diretoria", "Gerência", "Especialista", "Analista"]Modos de Gatilho: ["ZERAR_TUDO", "ZERAR_PARCELA"]Modos de Pool: ["LIVRE", "CAP_ORCAMENTARIO", "POOL_EXATO"]Flags de Outlier: ["TETO_CURVA", "ZERADO_GATILHO", "ABAIXO_PISO", "INELEGIVEL_CARENCIA", "ALTO_VALOR"]5.2. Pesos Padrão dos 3 Níveis por Nível Hierárquico (Soma Obrigatória = 100%)NívelCorporativoÁreaIndividualSomaDiretoria50%30%20%100%Gerência35%35%30%100%Especialista25%35%40%100%Analista20%30%50%100%5.3. Ordem Determinística de Execução do Motor (bonusCalculator.js)Validação de Entrada: Rejeita o cálculo se qualquer soma de pesos != 100 (tolerância 0.001) ou se piso > alvo ou alvo > teto.Gatilhos (Corporativo e Área):passou_gatilho_corp = ating_corp >= gatilho_corp_min (padrão 85%).passou_gatilho_area = ating_area >= gatilho_area_min (padrão 80%).Se modo_gatilho === "ZERAR_TUDO" e (!passou_gatilho_corp || !passou_gatilho_area): ating_ponderado = 0 e bonus_teorico = 0.Se modo_gatilho === "ZERAR_PARCELA": zera apenas o termo (ating_corp e/ou ating_area) que falhou antes de calcular o ponderado.Atingimento Ponderado:ating_ponderado = (ating_corp_efetivo * peso_corp + ating_area_efetivo * peso_area + ating_ind * peso_ind) / 100.Curva de Aceleração (curve.js):Parâmetros padrão: piso = 80, alvo = 100, teto = 120, fator_piso = 0.80, fator_alvo = 1.00, acelerador_acima_alvo = 1.5 (logo, em 120%, fator_teto = 1.00 + ((120 - 100) / 100) * 1.5 = 1.30).Se ating < piso: fator_curva = 0.Se piso <= ating <= alvo: interpolação linear entre fator_piso e fator_alvo.Se alvo < ating <= teto: fator_alvo + ((ating - alvo) / 100) * acelerador_acima_alvo.Se ating > teto: trava em fator_teto e marca flag TETO_CURVA.Bônus Teórico:bonus_teorico = salario_mensal * multiplo_alvo * fator_curva.Proporcionalidade (proportionality.js):Define inicio_efetivo = max(01/01/ano_base, data_admissao) e fim_efetivo = min(31/12/ano_base, data_desligamento || 31/12/ano_base).dias_vinculo = max(0, diffDiasInclusivo(inicio_efetivo, fim_efetivo)).dias_descontados = dias_afastamento + (descontar_ferias ? dias_ferias : 0).dias_elegiveis = max(0, dias_vinculo - dias_descontados).elegivel_carencia = dias_elegiveis >= carencia_minima_dias (padrão 90 dias).Se !elegivel_carencia: fator_proporcionalidade = 0 e flag INELEGIVEL_CARENCIA.Caso contrário: fator_proporcionalidade = min(1, dias_elegiveis / dias_ano).bonus_proporcional = bonus_teorico * fator_proporcionalidade.Rateio de Pool (poolAllocator.js):soma_proporcional = sum(bonus_proporcional).LIVRE: fator_pool = 1, bonus_final = round2(bonus_proporcional).CAP_ORCAMENTARIO: se soma_proporcional > pool_valor e soma_proporcional > 0, fator_pool = pool_valor / soma_proporcional; senão 1.POOL_EXATO: se soma_proporcional > 0, fator_pool = pool_valor / soma_proporcional; senão 0.Ajuste de centavos (Largest Remainder Method): Nos modos POOL_EXATO e CAP_ORCAMENTARIO (quando acionado), distribuir o resíduo de arredondamento (±0.01) nos maiores restos fracionários para garantir abs(sum(bonus_final) - pool_valor) < 0.01.Outlier ALTO_VALOR: Marcar quando bonus_final > 0 e bonus_final > (media_bonus_elegiveis + 2 * desvio_padrao).6. Validações Obrigatórias e Tratamento de ErrosValidação de Importação (.xlsx/.csv):Verificar presença de todas as 13 colunas obrigatórias antes de substituir a base atual.Se houver qualquer erro (coluna faltando, id_colaborador duplicado, area ou nivel fora da lista fechada, salario_mensal <= 0, data inválida), abortar a importação, manter a base anterior intacta e exibir um painel claro listando [Linha X | Coluna Y | Motivo]. Nunca inventar ou preencher valores faltantes silenciosamente.Validação de Parâmetros na UI:Bloquear recálculo e exibir alerta visual explícito se a soma de pesos de qualquer nível hierárquico diferir de 100% ou se piso > alvo ou alvo > teto.Asserções Matemáticas Obrigatórias nos Testes:abs(peso_corp + peso_area + peso_ind - 100) < 0.001 para todos os níveis.Em POOL_EXATO (com soma_proporcional > 0): abs(sum(bonus_final) - pool_valor) < 0.01.Em CAP_ORCAMENTARIO: sum(bonus_final) <= pool_valor + 0.009.Nenhum bonus_final pode ser NaN, Infinity ou < 0.A exportação CSV/XLSX deve conter exatamente N linhas de dados correspondentes aos N colaboradores da base ativa, com soma da coluna bonus_final idêntica ao KPI do Dashboard.7. Guardrails, Git e Proibições para o AgenteSegurança e Dados:Nunca incluir chaves, tokens ou caminhos absolutos locais no código. Manter .gitignore ignorando arquivos temporários, node_modules/ (se existir) e .env.Sanitizar qualquer texto renderizado em HTML (usar textContent ou função escapeHtml() em formatters.js).Escopo Estrito:Não criar arquivos fora da árvore da Seção 3 sem justificativa explícita.Não alterar regras matemáticas ou listas fechadas da Seção 5 por conta própria.Fluxo Incremental Obrigatório (Implementar → Testar → Commitar):Criar primeiro a estrutura de pastas e arquivos esqueleto + .gitignore e inicializar o repositório Git (git init se ainda não existir).Implementar um módulo lógico por vez na seguinte ordem:Bloco A: src/data/ (constants.js, demoDataset.js, validator.js) + tests/validator.test.jsBloco B: src/engine/proportionality.js + tests/proportionality.test.jsBloco C: src/engine/curve.js + tests/curve.test.jsBloco D: src/engine/poolAllocator.js + tests/poolAllocator.test.jsBloco E: src/engine/bonusCalculator.js + tests/bonusCalculator.test.jsBloco F: src/io/ (templateGenerator.js, fileImporter.js, payrollExporter.js)Bloco G: css/ (theme.css, layout.css, print.css) e index.htmlBloco H: src/ui/ (formatters.js, paramsView.js, simulatorView.js, dashboardView.js, statementView.js, exportView.js) + src/main.jsApós implementar cada módulo/bloco, executar node --test no PowerShell (e verificação de sintaxe node --check nos módulos JS).Commit automático pós-teste: Assim que os testes do bloco passarem com 100% de sucesso, executar imediatamente git add e git commit -m "feat(<modulo>): <descricao objetiva>" antes de avançar para o próximo bloco. Nunca acumular vários blocos sem commit nem commitar com testes falhando.