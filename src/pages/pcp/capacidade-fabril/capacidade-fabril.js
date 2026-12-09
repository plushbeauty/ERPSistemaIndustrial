/**
 * SYSNQRA ERP — Módulo PCP > Capacidade Fabril / Carga de Máquina
 * Controlador de interface e consumo de API.
 */
(() => {
  'use strict';

  const API_BASE = '/api/v1/pcp/capacidade-fabril';

  const state = {
    empresaId: null,
    usuarioId: null,
    simulacaoAtiva: false,
    recursos: [],
    kpis: {
      capacidadeDisponivelH: 0,
      cargaAlocadaH: 0,
      ocupacaoMediaPct: 0,
      recursosSobrecarga: 0
    }
  };

  const dom = {
    tenantEmpresa: document.getElementById('tenant-empresa-id'),
    authUsuario: document.getElementById('auth-usuario-nome'),
    filtroPeriodo: document.getElementById('filtro-periodo'),
    filtroSetor: document.getElementById('filtro-setor'),
    filtroTurno: document.getElementById('filtro-turno'),
    filtroVisao: document.getElementById('filtro-visao'),
    btnSimularTurno: document.getElementById('btn-simular-turno'),
    btnRecalcularCarga: document.getElementById('btn-recalcular-carga'),
    btnNivelarCarga: document.getElementById('btn-nivelar-carga'),
    btnExportarRelatorio: document.getElementById('btn-exportar-relatorio'),
    kpiCapacidade: document.getElementById('kpi-capacidade-disponivel'),
    kpiAlocada: document.getElementById('kpi-carga-alocada'),
    kpiOcupacao: document.getElementById('kpi-ocupacao-media'),
    kpiSobrecarga: document.getElementById('kpi-recursos-sobrecarga'),
    histogramaEmpty: document.getElementById('histograma-empty-state'),
    histogramaSeries: document.getElementById('histograma-series'),
    chkDisponivel: document.getElementById('chk-disponivel'),
    chkAlocada: document.getElementById('chk-alocada'),
    chkSobrecarga: document.getElementById('chk-sobrecarga'),
    tbodyDetalhamento: document.getElementById('tbody-detalhamento-carga')
  };

  const formatNumber = (value, decimals = 1) => {
    const num = Number(value) || 0;
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  const getHeaders = () => ({
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Empresa-Id': state.empresaId || ''
  });

  const buildQueryParams = () => {
    const params = new URLSearchParams();
    if (state.empresaId) params.set('empresa_id', state.empresaId);
    if (dom.filtroPeriodo.value) params.set('periodo_analise', dom.filtroPeriodo.value);
    if (dom.filtroSetor.value) params.set('centro_trabalho_id', dom.filtroSetor.value);
    if (dom.filtroTurno.value) params.set('turno_id', dom.filtroTurno.value);
    params.set('modo_visao', dom.filtroVisao.value);
    params.set('eh_simulacao', String(state.simulacaoAtiva));
    return params.toString();
  };

  async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: getHeaders(),
      credentials: 'same-origin',
      ...options
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return response.json();
    }
    return response;
  }

  function populateSelect(selectEl, items, valueKey, labelKey, defaultLabel) {
    selectEl.innerHTML = '';
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = defaultLabel;
    selectEl.appendChild(defaultOption);

    if (!Array.isArray(items)) return;

    items.forEach((item) => {
      const option = document.createElement('option');
      option.value = item[valueKey];
      option.textContent = item[labelKey];
      selectEl.appendChild(option);
    });
  }

  async function carregarFiltrosIniciais() {
    const query = state.empresaId ? `?empresa_id=${encodeURIComponent(state.empresaId)}` : '';
    const [centros, turnos] = await Promise.all([
      apiRequest(`/centros-trabalho${query}`),
      apiRequest(`/turnos${query}`)
    ]);

    populateSelect(dom.filtroSetor, centros, 'id', 'nome', 'Todos os Centros');
    populateSelect(dom.filtroTurno, turnos, 'id', 'descricao', 'Todos os Turnos');
  }

  function renderKPIs(kpis) {
    state.kpis = {
      capacidadeDisponivelH: Number(kpis.capacidade_disponivel_h) || 0,
      cargaAlocadaH: Number(kpis.carga_alocada_h) || 0,
      ocupacaoMediaPct: Number(kpis.ocupacao_media_pct) || 0,
      recursosSobrecarga: Number(kpis.recursos_sobrecarga) || 0
    };

    dom.kpiCapacidade.textContent = `${formatNumber(state.kpis.capacidadeDisponivelH, 1)} h`;
    dom.kpiAlocada.textContent = `${formatNumber(state.kpis.cargaAlocadaH, 1)} h`;
    dom.kpiOcupacao.textContent = `${formatNumber(state.kpis.ocupacaoMediaPct, 1)}%`;
    dom.kpiSobrecarga.textContent = String(state.kpis.recursosSobrecarga);
  }

  function renderHistograma() {
    dom.histogramaSeries.innerHTML = '';

    const showDisponivel = dom.chkDisponivel.checked;
    const showAlocada = dom.chkAlocada.checked;
    const showSobrecarga = dom.chkSobrecarga.checked;

    const filtrados = state.recursos.filter((item) => {
      const isSobrecarga = item.status_carga === 'SOBRECARGA' || Number(item.ocupacao_percentual) > 100;
      if (isSobrecarga && !showSobrecarga) return false;
      if (!isSobrecarga && Number(item.alocada_h) > 0 && !showAlocada) return false;
      if (Number(item.alocada_h) === 0 && !showDisponivel) return false;
      return true;
    });

    if (!dom.filtroPeriodo.value || filtrados.length === 0) {
      dom.histogramaEmpty.style.display = 'block';
      return;
    }

    dom.histogramaEmpty.style.display = 'none';
    const modoVisao = dom.filtroVisao.value;

    // A linha de "Limite 100% Capacidade" está posicionada em 72% da largura útil do canvas
    const LIMIT_ANCHOR_PCT = 72;

    filtrados.forEach((recurso) => {
      const ocupacao = Number(recurso.ocupacao_percentual) || 0;
      const isSobrecarga = ocupacao > 100 || recurso.status_carga === 'SOBRECARGA';

      const row = document.createElement('div');
      row.className = 'chart-row';
      row.style.display = 'flex';
      row.style.alignItems = 'center';
      row.style.height = '34px';
      row.style.position = 'relative';

      const yLabel = document.createElement('span');
      yLabel.className = 'chart-y-label';
      yLabel.style.position = 'absolute';
      yLabel.style.left = '-90px';
      yLabel.style.width = '82px';
      yLabel.style.textAlign = 'right';
      yLabel.style.fontSize = '12px';
      yLabel.style.fontWeight = '600';
      yLabel.textContent = recurso.recurso_nome;

      const track = document.createElement('div');
      track.style.width = '100%';
      track.style.height = '22px';
      track.style.display = 'flex';
      track.style.alignItems = 'center';
      track.style.gap = '6px';

      const bar = document.createElement('div');
      const scaledWidth = Math.min((ocupacao / 100) * LIMIT_ANCHOR_PCT, 98);
      bar.style.width = `${Math.max(scaledWidth, 0)}%`;
      bar.style.height = '100%';
      bar.style.borderRadius = '0 4px 4px 0';
      bar.style.transition = 'width 180ms ease';
      bar.style.backgroundColor = isSobrecarga ? '#fde8e8' : '#eaf4f8';
      bar.style.border = isSobrecarga ? '1px solid #b42318' : '1px solid var(--ui-brand)';
      bar.style.borderLeft = 'none';

      const valueTag = document.createElement('span');
      valueTag.style.fontSize = '11px';
      valueTag.style.fontWeight = '600';
      valueTag.style.color = isSobrecarga ? '#b42318' : 'var(--ui-ink)';
      valueTag.textContent = modoVisao === 'HORAS'
        ? `${formatNumber(recurso.alocada_h, 1)}h / ${formatNumber(recurso.capacidade_h, 1)}h`
        : `${formatNumber(ocupacao, 1)}%`;

      track.appendChild(bar);
      track.appendChild(valueTag);
      row.appendChild(yLabel);
      row.appendChild(track);
      dom.histogramaSeries.appendChild(row);
    });
  }

  function renderTabela() {
    dom.tbodyDetalhamento.innerHTML = '';

    if (!state.recursos || state.recursos.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-table-state';
      emptyDiv.textContent = 'Nenhum recurso carregado';
      td.appendChild(emptyDiv);
      tr.appendChild(td);
      dom.tbodyDetalhamento.appendChild(tr);
      return;
    }

    state.recursos.forEach((item) => {
      const tr = document.createElement('tr');

      const tdRecurso = document.createElement('td');
      tdRecurso.textContent = item.recurso_nome;

      const tdCap = document.createElement('td');
      tdCap.className = 'col-cap';
      tdCap.textContent = formatNumber(item.capacidade_h, 1);

      const tdAloc = document.createElement('td');
      tdAloc.className = 'col-aloc';
      tdAloc.textContent = formatNumber(item.alocada_h, 1);

      const tdOcup = document.createElement('td');
      tdOcup.className = 'col-ocup';
      tdOcup.textContent = `${formatNumber(item.ocupacao_percentual, 1)}%`;

      const tdStatus = document.createElement('td');
      tdStatus.className = 'col-status';
      tdStatus.textContent = item.status_carga;

      if (item.status_carga === 'SOBRECARGA') {
        tdStatus.style.color = '#b42318';
        tdStatus.style.fontWeight = '700';
      }

      tr.appendChild(tdRecurso);
      tr.appendChild(tdCap);
      tr.appendChild(tdAloc);
      tr.appendChild(tdOcup);
      tr.appendChild(tdStatus);
      dom.tbodyDetalhamento.appendChild(tr);
    });
  }

  async function carregarDadosCapacidade() {
    if (!dom.filtroPeriodo.value) {
      state.recursos = [];
      renderKPIs({ capacidade_disponivel_h: 0, carga_alocada_h: 0, ocupacao_media_pct: 0, recursos_sobrecarga: 0 });
      renderHistograma();
      renderTabela();
      return;
    }

    setLoadingState(true);
    try {const query = buildQueryParams();
const data = await apiRequest(`/analise?${query}`);
state.recursos = Array.isArray(data.recursos) ? data.recursos : [];
renderKPIs(data.kpis || {});
renderHistograma();
renderTabela();
} finally {
setLoadingState(false);
}
}
function setLoadingState(isLoading) {
dom.btnRecalcularCarga.disabled = isLoading;
dom.btnSimularTurno.disabled = isLoading;
dom.btnNivelarCarga.disabled = isLoading;
dom.btnExportarRelatorio.disabled = isLoading;
}
async function handleSimularTurnoExtra() {
if (!dom.filtroPeriodo.value) return;
state.simulacaoAtiva = !state.simulacaoAtiva;
dom.btnSimularTurno.setAttribute('aria-pressed', String(state.simulacaoAtiva));
dom.btnSimularTurno.dataset.state = state.simulacaoAtiva ? 'active' : 'inactive';
setLoadingState(true);
try {
await apiRequest('/simular-turno-extra', {
method: 'POST',
body: JSON.stringify({
empresa_id: state.empresaId,
periodo_analise: dom.filtroPeriodo.value,
centro_trabalho_id: dom.filtroSetor.value || null,
turno_id: dom.filtroTurno.value || null,
ativar_simulacao: state.simulacaoAtiva
})
});
await carregarDadosCapacidade();
} finally {
setLoadingState(false);
}
}
async function handleRecalcularCarga() {
if (!dom.filtroPeriodo.value) return;
setLoadingState(true);
try {
await apiRequest('/recalcular', {
method: 'POST',
body: JSON.stringify({
empresa_id: state.empresaId,
periodo_analise: dom.filtroPeriodo.value,
centro_trabalho_id: dom.filtroSetor.value || null,
turno_id: dom.filtroTurno.value || null
})
});
await carregarDadosCapacidade();
} finally {
setLoadingState(false);
}
}
async function handleNivelarCarga() {
if (!dom.filtroPeriodo.value || state.recursos.length === 0) return;
setLoadingState(true);
try {
await apiRequest('/nivelar-carga', {
method: 'POST',
body: JSON.stringify({
empresa_id: state.empresaId,
periodo_analise: dom.filtroPeriodo.value,
centro_trabalho_id: dom.filtroSetor.value || null,
turno_id: dom.filtroTurno.value || null
})
});
await carregarDadosCapacidade();
} finally {
setLoadingState(false);
}
}
async function handleExportarRelatorio() {
if (!dom.filtroPeriodo.value) return;
const query = buildQueryParams();
const response = await fetch(`${API_BASE}/exportar?${query}`, {
headers: getHeaders(),
credentials: 'same-origin'
});
if (!response.ok) return;
const blob = await response.blob();
const downloadUrl = URL.createObjectURL(blob);
const anchor = document.createElement('a');
anchor.href = downloadUrl;
anchor.download = `capacidade-fabril-${dom.filtroPeriodo.value}.csv`;
document.body.appendChild(anchor);
anchor.click();
anchor.remove();
URL.revokeObjectURL(downloadUrl);
}
function bindEvents() {
dom.filtroPeriodo.addEventListener('change', carregarDadosCapacidade);
dom.filtroSetor.addEventListener('change', carregarDadosCapacidade);
dom.filtroTurno.addEventListener('change', carregarDadosCapacidade);
dom.filtroVisao.addEventListener('change', renderHistograma);
dom.chkDisponivel.addEventListener('change', renderHistograma);
dom.chkAlocada.addEventListener('change', renderHistograma);
dom.chkSobrecarga.addEventListener('change', renderHistograma);
dom.btnSimularTurno.addEventListener('click', handleSimularTurnoExtra);
dom.btnRecalcularCarga.addEventListener('click', handleRecalcularCarga);
dom.btnNivelarCarga.addEventListener('click', handleNivelarCarga);
dom.btnExportarRelatorio.addEventListener('click', handleExportarRelatorio);
}
async function init() {
state.empresaId = dom.tenantEmpresa?.dataset.empresaId || null;
state.usuarioId = dom.authUsuario?.dataset.usuarioId || null;
bindEvents();
await carregarFiltrosIniciais();
}
document.addEventListener('DOMContentLoaded', init);
})();
