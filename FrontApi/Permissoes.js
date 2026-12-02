/* ============================================================
   MOTORPOINT - Controle de Acesso por Perfil (RBAC)
   Obtém o perfil atual via GET /api/auth/me como fonte principal
   e aplica as regras de visibilidade e bloqueio de rotas.
   Perfis: 'Administrador' | 'Operador' | 'Mecânico'
   ============================================================ */
(function () {
  const SESSAO_KEY = 'motorpoint_user_session';

  function getDashboardUrl() {
    const depth = (window.location.pathname.match(/\//g) || []).length;
    if (depth > 2) return '../../menuPrincipal/index.html';
    if (depth === 2) return '../menuPrincipal/index.html';
    return '/menuPrincipal/index.html';
  }

  function lerSessaoLocal() {
    try {
      return JSON.parse(localStorage.getItem(SESSAO_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }

  async function obterSessaoAtual() {
    if (typeof Api !== 'undefined' && typeof Api.me === 'function') {
      try {
        const me = await Api.me();
        if (me && me.perfil) {
          return { nome: me.nome || '', perfil: me.perfil };
        }
      } catch (err) {
        // Se for 401, Api.js já redireciona para o login; se servidor offline, usa fallback local
        if (err && err.status === 401) return null;
      }
    }
    const local = lerSessaoLocal();
    if (local && local.perfil) {
      return { nome: local.usuario || '', perfil: local.perfil };
    }
    return null;
  }

  function podeGerenciarUsuarios(perfil) {
    return perfil === 'Administrador';
  }

  function podeGerenciarCadastros(perfil) {
    return perfil === 'Administrador' || perfil === 'Operador';
  }

  function podeAcessarRota(pathname, perfil) {
    const path = String(pathname || '').toLowerCase();
    if (path.includes('/cadastro/cadastrousuario/')) {
      return podeGerenciarUsuarios(perfil);
    }
    if (path.includes('/cadastro/cadastropeca/') || path.includes('/cadastro/cadastromoto/')) {
      return podeGerenciarCadastros(perfil);
    }
    return true;
  }

  function ocultarElemento(el) {
    if (!el) return;
    el.classList.add('hidden');
    el.style.display = 'none';
  }

  function mostrarAvisoAcessoRestrito() {
    if (typeof document === 'undefined' || !document.body) return;
    const aviso = document.createElement('div');
    aviso.className = 'fixed bottom-6 right-6 bg-red-600 text-white px-5 py-3.5 rounded-xl shadow-2xl z-50 text-sm font-medium flex items-center space-x-2';
    aviso.innerHTML = '<i class="fa-solid fa-lock"></i><span>Acesso restrito: seu perfil não possui permissão para acessar aquela tela.</span>';
    document.body.appendChild(aviso);
    setTimeout(() => aviso.remove(), 4500);
  }

  function aplicarPermissoesNaInterface(perfil) {
    if (!perfil || typeof document === 'undefined') return;

    // 1. Bloqueio de acesso direto por URL
    if (!podeAcessarRota(window.location.pathname, perfil)) {
      window.location.replace(getDashboardUrl() + '?acesso=restrito');
      return;
    }

    // 2. Exibir aviso se redirecionado por acesso restrito ao Dashboard
    if (window.location.search.includes('acesso=restrito')) {
      try {
        const cleanUrl = window.location.pathname + window.location.hash;
        window.history.replaceState(null, '', cleanUrl);
      } catch (_) {}
      mostrarAvisoAcessoRestrito();
    }

    // 3. Regras de menu e botões por perfil
    if (!podeGerenciarUsuarios(perfil)) {
      // Operador e Mecânico não acessam Cadastro de Usuário / Cliente
      document.querySelectorAll('a[href*="cadastroUsuario.html"]').forEach(ocultarElemento);
    }

    if (!podeGerenciarCadastros(perfil)) {
      // Mecânico não acessa nenhum Cadastro (Peça, Moto, Usuário)
      document.querySelectorAll('a[href*="cadastroPeca.html"], a[href*="cadastroMoto.html"]').forEach(ocultarElemento);

      // Oculta toda a seção "Cadastros" nos menus laterais (Dashboard e Pedidos)
      ['cadastrosSubmenu', 'cadSub'].forEach(id => {
        const sub = document.getElementById(id);
        if (sub && sub.parentElement) {
          ocultarElemento(sub.parentElement);
        }
      });

      // Oculta quaisquer botões de editar/excluir caso existam na tela
      document.querySelectorAll('[data-permissao="cadastro"]').forEach(ocultarElemento);
    }
  }

  async function inicializar() {
    if (typeof window === 'undefined') return;
    if (window.location.pathname.toLowerCase().includes('/telalogin/')) return;

    const sessao = await obterSessaoAtual();
    if (sessao && sessao.perfil) {
      aplicarPermissoesNaInterface(sessao.perfil);
    }
  }

  window.Permissoes = {
    obterSessaoAtual,
    podeGerenciarUsuarios,
    podeGerenciarCadastros,
    podeAcessarRota,
    aplicarPermissoesNaInterface,
    inicializar
  };

  document.addEventListener('DOMContentLoaded', () => {
    inicializar();
  });
})();
