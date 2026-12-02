
/**
 * SYSNQRA ERP — Módulo PCP > Programação Finita (Gantt)
 * Controlador de interface, timeline, drag-and-drop e consumo de API.
 */
(() => {
  'use strict';

  const API_BASE = '/api/v1/pcp/programacao-finita';
  const SLOT_WIDTH_PX = 56;

  const state = {
    empresaId: null,
    usuarioId: null,
    maquinas: [],
    alocacoes: [],
    slots: [],
    draggedAlocacaoId: null
  };

  const dom = {
    tenantEmpresa: document.getElementById('tenant-empresa-id'),
    authUsuario: document.getElementById('auth-usuario-nome'),
    filtroPeriodo: document.getElementById('filtro-periodo'),
    filtroMaquinas: document.getElementById('filtro-maquinas'),
    filtroVisualizacao: document.getElementById('filtro-visualizacao'),
    chkOcultarConcluidas: document.getElementById('chk-ocultar-concluidas'),
    btnGerarCronograma: document.getElementById('btn-gerar-cronograma'),
    btnOtimizarSetup: document.getElementById('btn-otimizar-setup'),
    resourcesList: document.getElementById('gantt-resources-list'),
    dateBanner: document.getElementById('gantt-date-banner'),
    slotsRow: document.getElementById('gantt-slots-row'),
    tracksCanvas: document.getElementById('gantt-tracks-canvas'),
    dropzoneOverlay: document.getElementById('gantt-dropzone-overlay'),
    kpiUtilizacaoTotal: document.getElementById('kpi-utilizacao-total'),
    kpiOpsAtraso: document.getElementById('kpi-ops-atraso'),
    kpiGargalosTop3: document.getElementById('kpi-gargalos-top3'),
    kpiCargaMedia: document.getElementById('kpi-carga-media')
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
    if (dom.filtroPeriodo.value) params.set('periodo_inicio', dom.filtroPeriodo.value);
    if (dom.filtroMaquinas.value) params.set('centro_trabalho_id', dom.filtroMaquinas.value);
    params.set('escala', dom.filtroVisualizacao.value);
    params.set('ocultar_concluidas', String(dom.chkOcultarConcluidas.checked));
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

    return response.json();
  }

  async function carregarSetores() {
    const query = state.empresaId ? `?empresa_id=${encodeURIComponent(state.empresaId)}` : '';
    const setores = await apiRequest(`/setores${query}`);

    dom.filtroMaquinas.innerHTML = '';
    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Todas as Máquinas / Setores';
    dom.filtroMaquinas.appendChild(defaultOpt);

    if (!Array.isArray(setores)) return;

    setores.forEach((setor) => {
      const opt = document.createElement('option');
      opt.value = setor.id;
      opt.textContent = setor.nome;
      dom.filtroMaquinas.appendChild(opt);
    });
  }

  function renderKPIs(kpis) {
    dom.kpiUtilizacaoTotal.textContent = `${formatNumber(kpis.utilizacao_total_pct, 1)}%`;
    dom.kpiOpsAtraso.textContent = String(Number(kpis.ops_em_atraso) || 0);
    dom.kpiGargalosTop3.textContent = Array.isArray(kpis.gargalos_top3) && kpis.gargalos_top3.length > 0
      ? kpis.gargalos_top3.join(', ')
      : '-';
    dom.kpiCargaMedia.textContent = `${formatNumber(kpis.carga_media_h, 1)} h`;
  }

  function renderTimelineHeader() {
    dom.dateBanner.textContent = dom.filtroPeriodo.value || 'Date';
    dom.slotsRow.innerHTML = '';

    state.slots.forEach((slot) => {
      const cell = document.createElement('div');
      cell.className = 'gantt-slot-cell';
      cell.style.minWidth = `${SLOT_WIDTH_PX}px`;
      cell.textContent = slot.label;
      dom.slotsRow.appendChild(cell);
    });
  }

  function renderGantt() {
    dom.resourcesList.innerHTML = '';
    Array.from(dom.tracksCanvas.querySelectorAll('.gantt-track-lane')).forEach((el) => el.remove());

    renderTimelineHeader();

    const totalSlots = Math.max(state.slots.length, 1);
    const canvasTotalWidth = totalSlots * SLOT_WIDTH_PX;
    dom.tracksCanvas.style.minWidth = `${canvasTotalWidth}px`;
    dom.slotsRow.style.minWidth = `${canvasTotalWidth}px`;

    state.maquinas.forEach((maquina) => {
      // Pill na coluna esquerda
      const pill = document.createElement('div');
      pill.className = 'gantt-resource-pill';
      pill.textContent = `${maquina.nome} - ${maquina.codigo}`;
      dom.resourcesList.appendChild(pill);

      // Raia correspondente na grade Gantt
      const lane = document.createElement('div');
      lane.className = 'gantt-track-lane';
      lane.dataset.recursoId = maquina.id;

      lane.addEventListener('dragover', (e) => {
        e.preventDefault();
      });

      lane.addEventListener('drop', async (e) => {
        e.preventDefault();
        if (!state.draggedAlocacaoId) return;

        const rect = lane.getBoundingClientRect();
        const offsetX = Math.max(0, e.clientX - rect.left);
        const slotIndex = Math.min(Math.floor(offsetX / SLOT_WIDTH_PX), totalSlots - 1);
        const targetSlot = state.slots[slotIndex];

        if (targetSlot) {
          await reescalonarBloco(state.draggedAlocacaoId, maquina.id, targetSlot.inicio_iso);
        }
        state.draggedAlocacaoId = null;
      });

      const blocosDaMaquina = state.alocacoes.filter((a) => String(a.recurso_id) === String(maquina.id));

      blocosDaMaquina.forEach((bloco) => {
        const blockEl = document.createElement('div');
        blockEl.className = 'gantt-op-block';
        blockEl.draggable = true;
        blockEl.dataset.alocacaoId = bloco.id;
        blockEl.dataset.tipo = bloco.tipo_bloco;
        blockEl.dataset.atraso = String(Boolean(bloco.em_atraso));

        const leftPx = (Number(bloco.slot_inicio_idx) || 0) * SLOT_WIDTH_PX;
        const widthPx = Math.max((Number(bloco.duracao_slots) || 1) * SLOT_WIDTH_PX, 48);

        blockEl.style.left = `${leftPx}px`;
        blockEl.style.width = `${widthPx}px`;
        blockEl.textContent = bloco.titulo_exibicao;
        blockEl.title = `${bloco.titulo_exibicao} (${bloco.data_hora_inicio} - ${bloco.data_hora_fim})`;

        blockEl.addEventListener('dragstart', () => {
          state.draggedAlocacaoId = bloco.id;
        });

        lane.appendChild(blockEl);
      });

      dom.tracksCanvas.appendChild(lane);
    });

    dom.dropzoneOverlay.style.display = state.alocacoes.length === 0 ? 'block' : 'none';
  }

  async function carregarCronograma() {
    setLoading(true);
    try {
      const query = buildQueryParams();
      const data = await apiRequest(`/cronograma?${query}`);

      state.maquinas = Array.isArray(data.maquinas) ? data.maquinas : [];
      state.slots = Array.isArray(data.slots) ? data.slots : [];
      state.alocacoes = Array.isArray(data.alocacoes) ? data.alocacoes : [];

      renderKPIs(data.kpis || {});
      renderGantt();
    } finally {
      setLoading(false);
    }
  }

  async function reescalonarBloco(alocacaoId, novoRecursoId, novoInicioIso) {
    setLoading(true);
    try {
      await apiRequest('/reescalonar', {
        method: 'PATCH',
        body: JSON.stringify({
          empresa_id: state.empresaId,
          alocacao_id: alocacaoId,
          recurso_id: novoRecursoId,
          data_hora_inicio: novoInicioIso
        })
      });
      await carregarCronograma();
    } finally {
      setLoading(false);
    }
  }

  async function handleGerarCronograma() {
    setLoading(true);
    try {
      await apiRequest('/gerar-cronograma', {
        method: 'POST',
        body: JSON.stringify({
          empresa_id: state.empresaId,
          periodo_inicio: dom.filtroPeriodo.value || null,
          centro_trabalho_id: dom.filtroMaquinas.value || null
        })
      });
      await carregarCronograma();
    } finally {
      setLoading(false);
    }
  }

  async function handleOtimizarSetup() {
    setLoading(true);
    try {
      await apiRequest('/otimizar-setup', {
        method: 'POST',
        body: JSON.stringify({
          empresa_id: state.empresaId,
          periodo_inicio: dom.filtroPeriodo.value || null,
          centro_trabalho_id: dom.filtroMaquinas.value || null
        })
      });
      await carregarCronograma();
    } finally {
      setLoading(false);
    }
  }

  async function handleImportarOPs() {
    setLoading(true);
    try {
      await apiRequest('/importar-ops', {
        method: 'POST',
        body: JSON.stringify({
          empresa_id: state.empresaId,
          periodo_inicio: dom.filtroPeriodo.value || null,
          centro_trabalho_id: dom.filtroMaquinas.value || null
        })
      });
      await carregarCronograma();
    } finally {
      setLoading(false);
    }
  }

  function setLoading(isLoading) {
    dom.btnGerarCronograma.disabled = isLoading;
    dom.btnOtimizarSetup.disabled = isLoading;
  }

  function bindEvents() {
    dom.filtroPeriodo.addEventListener('change', carregarCronograma);
    dom.filtroMaquinas.addEventListener('change', carregarCronograma);
    dom.filtroVisualizacao.addEventListener('change', carregarCronograma);
    dom.chkOcultarConcluidas.addEventListener('change', carregarCronograma);

    dom.btnGerarCronograma.addEventListener('click', handleGerarCronograma);
    dom.btnOtimizarSetup.addEventListener('click', handleOtimizarSetup);
    dom.dropzoneOverlay.addEventListener('click', handleImportarOPs);
  }

Use o código com cuidado.
async function init() {
state.empresaId = dom.tenantEmpresa?.dataset.empresaId || null;
state.usuarioId = dom.authUsuario?.dataset.usuarioId || null;
bindEvents();
await carregarSetores();
await carregarCronograma();
}
document.addEventListener('DOMContentLoaded', init);
})();
