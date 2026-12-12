/* ============================================================
   MOTORPOINT - Utilitários das Telas de Consulta
   Paginação, controle de Inativos (soft-delete), status de motos
   e verificação de permissões de edição/inativação.
   ============================================================ */
(function () {
  const INATIVOS_KEY = 'motorpoint_inativos';
  const MOTOS_STATUS_KEY = 'motorpoint_status_motos';

  function lerMapa(chave) {
    try { return JSON.parse(localStorage.getItem(chave) || '{}') || {}; }
    catch (_) { return {}; }
  }

  function gravarMapa(chave, obj) {
    try { localStorage.setItem(chave, JSON.stringify(obj)); } catch (_) {}
  }

  function isInativo(tipo, id, item) {
    if (item && item.ativo === false) return true;
    const mapa = lerMapa(INATIVOS_KEY);
    return !!(mapa[tipo] && mapa[tipo][String(id)]);
  }

  function setInativo(tipo, id, inativo) {
    const mapa = lerMapa(INATIVOS_KEY);
    if (!mapa[tipo]) mapa[tipo] = {};
    if (inativo) mapa[tipo][String(id)] = true;
    else delete mapa[tipo][String(id)];
    gravarMapa(INATIVOS_KEY, mapa);
  }

  function getStatusMoto(id, item) {
    if (isInativo('motos', id, item)) return 'Inativo';
    const mapa = lerMapa(MOTOS_STATUS_KEY);
    return mapa[String(id)] || (item && item.status) || 'Disponível';
  }

  function setStatusMoto(id, status) {
    const mapa = lerMapa(MOTOS_STATUS_KEY);
    if (status === 'Inativo') {
      setInativo('motos', id, true);
    } else {
      setInativo('motos', id, false);
      mapa[String(id)] = status || 'Disponível';
      gravarMapa(MOTOS_STATUS_KEY, mapa);
    }
  }

  function podeEditar(tipo) {
    const perfil = (window.Api && window.Api.cache && window.Api.cache.me && window.Api.cache.me.perfil)
      || (() => { try { return JSON.parse(localStorage.getItem('motorpoint_user_session') || '{}').perfil; } catch (_) { return ''; } })();
    if (!perfil) return true; // Fallback offline sem sessão
    if (tipo === 'usuarios') return perfil === 'Administrador';
    return perfil === 'Administrador' || perfil === 'Operador';
  }

  function paginar(lista, paginaAtual, porPagina) {
    const total = lista.length;
    const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
    const pagina = Math.min(Math.max(1, paginaAtual), totalPaginas);
    const inicio = (pagina - 1) * porPagina;
    const fim = Math.min(inicio + porPagina, total);
    return {
      itens: lista.slice(inicio, fim),
      pagina,
      totalPaginas,
      total,
      inicio: total === 0 ? 0 : inicio + 1,
      fim
    };
  }

  function renderPaginacao(containerId, info, porPagina, aoMudarPagina, aoMudarPorPagina) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const { pagina, totalPaginas, total, inicio, fim } = info;
    let botoes = '';
    const maxBotoes = 5;
    let start = Math.max(1, pagina - Math.floor(maxBotoes / 2));
    let end = Math.min(totalPaginas, start + maxBotoes - 1);
    if (end - start + 1 < maxBotoes) start = Math.max(1, end - maxBotoes + 1);

    for (let i = start; i <= end; i++) {
      botoes += `<button type="button" class="mp-page-btn ${i === pagina ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }

    el.innerHTML = `
      <div class="flex items-center space-x-2">
        <span>Mostrando <strong class="text-slate-200">${inicio}–${fim}</strong> de <strong class="text-slate-200">${total}</strong></span>
        <select id="${containerId}_size" class="bg-[#0B132B] border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-[#E06666]">
          <option value="10" ${porPagina === 10 ? 'selected' : ''}>10 / pág</option>
          <option value="25" ${porPagina === 25 ? 'selected' : ''}>25 / pág</option>
          <option value="50" ${porPagina === 50 ? 'selected' : ''}>50 / pág</option>
        </select>
      </div>
      <div class="flex items-center space-x-1.5">
        <button type="button" class="mp-page-btn" data-page="${pagina - 1}" ${pagina <= 1 ? 'disabled' : ''} title="Página anterior"><i class="fa-solid fa-chevron-left text-[10px]"></i></button>
        ${botoes}
        <button type="button" class="mp-page-btn" data-page="${pagina + 1}" ${pagina >= totalPaginas ? 'disabled' : ''} title="Próxima página"><i class="fa-solid fa-chevron-right text-[10px]"></i></button>
      </div>
    `;

    el.querySelectorAll('button[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = Number(btn.dataset.page);
        if (p >= 1 && p <= totalPaginas && p !== pagina) aoMudarPagina(p);
      });
    });

    const sel = document.getElementById(`${containerId}_size`);
    if (sel) {
      sel.addEventListener('change', () => aoMudarPorPagina(Number(sel.value) || 10));
    }
  }

  window.ConsultaUtils = {
    isInativo,
    setInativo,
    getStatusMoto,
    setStatusMoto,
    podeEditar,
    paginar,
    renderPaginacao
  };
})();
