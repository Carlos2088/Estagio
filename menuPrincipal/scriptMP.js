const LOGIN_URL = '../telaLogin/index.html';
const SESSAO_KEY = 'motorpoint_user_session';

const CORES = {
    amarelo: { hex: '#eab308', texto: '#1e293b', nome: 'Atenção' },
    laranja: { hex: '#f97316', texto: '#ffffff', nome: 'Pendente' },
    vermelho: { hex: '#ef4444', texto: '#ffffff', nome: 'Problema' },
    verde: { hex: '#10b981', texto: '#ffffff', nome: 'Concluído' },
    azul: { hex: '#3b82f6', texto: '#ffffff', nome: 'Informativo' }
};

const STATUS = {
    'Agendado': 'bg-sky-500/20 text-sky-400',
    'Em Andamento': 'bg-amber-500/20 text-amber-400',
    'Concluído': 'bg-emerald-500/20 text-emerald-400',
    'Cancelado': 'bg-red-500/20 text-red-400',
    'Inativo': 'bg-slate-600/30 text-slate-400'
};

/* ================= Armazenamento ================= */
function ler(chave, padrao) {
    try { return JSON.parse(localStorage.getItem(chave)) || padrao; }
    catch (e) { return padrao; }
}
function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) {}
}
function esc(t) {
    const d = document.createElement('div');
    d.textContent = t == null ? '' : String(t);
    return d.innerHTML;
}
function semAcento(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function getUsuariosLista() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.usuarios && Api.cache.usuarios.length) {
        return Api.cache.usuarios;
    }
    return ler('oficina_usuarios', []);
}

function getMotosLista() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.motos && Api.cache.motos.length) {
        return Api.cache.motos;
    }
    return ler('oficina_motos', []);
}

/* ================= Estado ================= */
let coresDias = ler('oficina_cores_dias', {});
let agendamentos = ler('oficina_agendamentos', []);
let mesVisivel = new Date(); mesVisivel.setDate(1);
const chaveData = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let diaSelecionado = chaveData(new Date());
let cfAgAcao = null;

function formatarData(chave) {
    if (!chave) return '';
    const [a, m, d] = chave.split('-');
    return `${d}/${m}/${a}`;
}

/* ================= Barra lateral ================= */
function toggleMenu(menuId, iconId, btn) {
    const menu = document.getElementById(menuId);
    const icon = document.getElementById(iconId);
    if (!menu) return;
    const aberto = menu.classList.toggle('hidden') === false;
    if (icon) icon.classList.toggle('rotate-180', aberto);
    if (btn) btn.setAttribute('aria-expanded', aberto);
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth >= 1024) {
        const oculta = sidebar.classList.toggle('collapsed');
        gravar('oficina_sidebar_oculta', oculta);
        atualizarSetaSidebar(oculta);
    } else {
        sidebar.classList.toggle('-translate-x-full');
        document.getElementById('sidebarOverlay').classList.toggle('hidden');
    }
}

function atualizarSetaSidebar(oculta) {
    const icon = document.getElementById('sidebarToggleIcon');
    if (icon) icon.className = oculta ? 'fa-solid fa-angles-right' : 'fa-solid fa-angles-left';
}

function destacarLinkAtual() {
    const paginaAtual = location.pathname.split('/').pop();
    if (!paginaAtual) return;
    document.querySelectorAll('.nav-link').forEach(link => {
        const destino = link.getAttribute('href').split('/').pop();
        if (destino !== paginaAtual) return;
        link.classList.add('bg-[#e06666]/15', 'text-white', 'font-semibold');
        link.classList.remove('text-slate-400', 'text-slate-300');
        const submenu = link.closest('[id$="Submenu"]');
        if (submenu) {
            submenu.classList.remove('hidden');
            const icon = document.getElementById(submenu.id + 'Icon');
            if (icon) icon.classList.add('rotate-180');
        }
    });
}

async function sairDoSistema() {
    if (!confirm('Deseja sair do sistema?')) return;
    if (typeof Api !== 'undefined' && Api.logout) {
        try { await Api.logout(); } catch (e) {}
    }
    localStorage.removeItem(SESSAO_KEY);
    window.location.replace(LOGIN_URL);
}

/* ================= Calendário ================= */
function mudarMes(delta) {
    mesVisivel.setMonth(mesVisivel.getMonth() + delta);
    renderCalendario();
}

function selecionarDia(chave) {
    diaSelecionado = chave;
    renderCalendario();
    renderAgendamentos();
}

async function definirCor(nomeCor) {
    if (nomeCor) coresDias[diaSelecionado] = nomeCor;
    else delete coresDias[diaSelecionado];
    gravar('oficina_cores_dias', coresDias);
    renderCalendario();
    if (typeof Api !== 'undefined' && Api.salvarConfig) {
        try { await Api.salvarConfig({ coresDias, agendamentos }); } catch (e) {}
    }
}

function renderPaleta() {
    const box = document.getElementById('paletaCores');
    if (!box) return;
    let html = '';
    for (const [nome, c] of Object.entries(CORES)) {
        html += `<button type="button" onclick="definirCor('${nome}')" class="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition">
            <span class="w-3 h-3 rounded-full" style="background:${c.hex}"></span><span>${c.nome}</span></button>`;
    }
    html += `<button type="button" onclick="definirCor(null)" class="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs text-slate-400 transition"><i class="fa-solid fa-eraser mr-1"></i>Limpar</button>`;
    box.innerHTML = html;
}

function renderCalendario() {
    const grid = document.getElementById('calendarGrid');
    const label = document.getElementById('monthLabel');
    if (!grid) return;

    const ano = mesVisivel.getFullYear();
    const mes = mesVisivel.getMonth();
    const hojeChave = chaveData(new Date());
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();

    if (label) {
        const nome = mesVisivel.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        label.innerText = nome.charAt(0).toUpperCase() + nome.slice(1);
    }
    const selLabel = document.getElementById('diaSelecionadoLabel');
    if (selLabel) selLabel.innerText = formatarData(diaSelecionado);

    grid.innerHTML = '';
    for (let i = 0; i < primeiroDiaSemana; i++) grid.appendChild(document.createElement('div'));

    for (let d = 1; d <= diasNoMes; d++) {
        const chave = chaveData(new Date(ano, mes, d));
        const cor = CORES[coresDias[chave]];
        const temAg = agendamentos.some(a => a.data === chave && a.status !== 'Inativo');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'relative p-2 rounded-lg text-sm transition ' + (cor ? 'font-semibold' : 'text-slate-300 hover:bg-slate-800');
        btn.innerText = d;
        if (cor) { btn.style.background = cor.hex; btn.style.color = cor.texto; }

        const sombras = [];
        if (chave === hojeChave) sombras.push('inset 0 0 0 2px #e06666');
        if (chave === diaSelecionado) sombras.push('0 0 0 2px #f1f5f9');
        if (sombras.length) btn.style.boxShadow = sombras.join(',');

        if (temAg) {
            const ponto = document.createElement('span');
            ponto.className = 'absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full';
            ponto.style.background = cor ? cor.texto : '#e06666';
            btn.appendChild(ponto);
        }
        btn.onclick = () => selecionarDia(chave);
        grid.appendChild(btn);
    }
}

/* ================= Modal de Confirmação Próprio ================= */
function abrirConfirmAg(titulo, texto, corBtn, textoBtn, aoConfirmar) {
    const modal = document.getElementById('modalConfirmAg');
    if (!modal) {
        if (aoConfirmar) aoConfirmar();
        return;
    }
    document.getElementById('cfAgTitulo').innerText = titulo;
    document.getElementById('cfAgTexto').innerText = texto;
    const btnOk = document.getElementById('cfAgOk');
    btnOk.innerText = textoBtn;
    btnOk.className = `px-5 py-2 rounded-lg text-white font-semibold transition ${corBtn}`;
    cfAgAcao = aoConfirmar;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharConfirmAg() {
    const modal = document.getElementById('modalConfirmAg');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    cfAgAcao = null;
}

/* ================= Agendamentos (Somente Inativação, sem Exclusão) ================= */
function renderAgendamentos() {
    const lista = document.getElementById('listaAgendamentos');
    const titulo = document.getElementById('tituloAgendamentos');
    if (!lista) return;

    const mostrarInativos = !!document.getElementById('mostrarInativosAg')?.checked;
    const ehHoje = diaSelecionado === chaveData(new Date());
    if (titulo) titulo.innerText = ehHoje ? 'Agendamentos do Dia' : `Agendamentos de ${formatarData(diaSelecionado)}`;

    const doDia = agendamentos
        .filter(a => a.data === diaSelecionado && (mostrarInativos || a.status !== 'Inativo'))
        .sort((a, b) => a.hora.localeCompare(b.hora));

    if (!doDia.length) {
        lista.innerHTML = `<p class="text-sm text-slate-500 text-center py-6">Nenhum agendamento ativo para este dia. Clique no + para adicionar.</p>`;
        return;
    }

    lista.innerHTML = doDia.map(a => {
        const ehInativo = a.status === 'Inativo';
        const idSafe = esc(String(a.id));
        return `
        <div class="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-800/40 border border-slate-800 ${ehInativo ? 'opacity-60' : ''}">
            <div class="flex items-center space-x-4 min-w-0">
                <div class="bg-[#e06666]/10 text-[#e06666] font-bold px-3 py-2 rounded-lg text-sm">${esc(a.hora)}</div>
                <div class="min-w-0">
                    <h4 class="font-semibold text-slate-200 truncate">${esc(a.servico)}</h4>
                    ${a.cliente ? `<p class="text-xs text-slate-400">Cliente: ${esc(a.cliente)}</p>` : ''}
                </div>
            </div>
            <div class="flex items-center space-x-2 shrink-0">
                <button type="button" onclick="alternarStatus('${idSafe}')" title="Clique para mudar o status" class="text-xs px-3 py-1 rounded-full ${STATUS[a.status] || 'bg-slate-700 text-slate-300'}">${esc(a.status)}</button>
                ${a.status !== 'Cancelado' && !ehInativo ? `<button type="button" onclick="cancelarAgendamento('${idSafe}')" title="Cancelar agendamento" aria-label="Cancelar agendamento" class="px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-xs font-medium transition"><i class="fa-solid fa-ban"></i></button>` : ''}
                ${ehInativo
                    ? `<button type="button" onclick="reativarAgendamento('${idSafe}')" title="Reativar agendamento" aria-label="Reativar agendamento" class="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-medium transition"><i class="fa-solid fa-rotate-left"></i></button>`
                    : `<button type="button" onclick="inativarAgendamento('${idSafe}')" title="Inativar agendamento (preserva histórico)" aria-label="Inativar agendamento" class="px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-medium transition"><i class="fa-solid fa-box-archive"></i></button>`
                }
            </div>
        </div>`;
    }).join('');
}

async function persistirAgendamentos() {
    gravar('oficina_agendamentos', agendamentos);
    renderAgendamentos();
    renderCalendario();
    if (typeof Api !== 'undefined' && Api.salvarConfig) {
        try { await Api.salvarConfig({ agendamentos, coresDias }); } catch (e) {}
    }
}

async function alternarStatus(id) {
    const ordem = ['Agendado', 'Em Andamento', 'Concluído', 'Cancelado'];
    const ag = agendamentos.find(a => String(a.id) === String(id));
    if (!ag) return;
    const idx = ordem.indexOf(ag.status);
    ag.status = ordem[(idx + 1) % ordem.length];
    await persistirAgendamentos();
}

function cancelarAgendamento(id) {
    const ag = agendamentos.find(a => String(a.id) === String(id));
    if (!ag || ag.status === 'Cancelado') return;
    abrirConfirmAg(
        'Cancelar Agendamento',
        `Deseja marcar o agendamento de "${ag.servico}" (${ag.hora}) como Cancelado? Os dados permanecerão salvos no histórico.`,
        'bg-amber-600 hover:bg-amber-500',
        'Cancelar Agendamento',
        async () => {
            ag.status = 'Cancelado';
            await persistirAgendamentos();
        }
    );
}

function inativarAgendamento(id) {
    const ag = agendamentos.find(a => String(a.id) === String(id));
    if (!ag || ag.status === 'Inativo') return;
    abrirConfirmAg(
        'Inativar Agendamento',
        `Deseja inativar o agendamento de "${ag.servico}" (${ag.hora})? Os registros nunca são apagados e podem ser consultados marcando "Mostrar inativos".`,
        'bg-red-600 hover:bg-red-500',
        'Inativar',
        async () => {
            ag.status = 'Inativo';
            await persistirAgendamentos();
        }
    );
}

async function reativarAgendamento(id) {
    const ag = agendamentos.find(a => String(a.id) === String(id));
    if (!ag) return;
    ag.status = 'Agendado';
    await persistirAgendamentos();
}

/* ================= Lista de Clientes & Vinculação de Moto ================= */
function ehCliente(u) {
    return u && (u.nivelPermissao === 'Cliente' || String(u.cargo || '').trim().toLowerCase() === 'cliente');
}

function atualizarListaClientesAg() {
    const dl = document.getElementById('listaClientesAg');
    if (!dl) return;
    const nomesClientes = getUsuariosLista().filter(ehCliente).map(u => u.nome).filter(Boolean);
    const todos = Array.from(new Set(nomesClientes)).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    dl.innerHTML = todos.map(n => `<option value="${esc(n)}">`).join('');
}

function carregarMotosAgendamento() {
    const sel = document.getElementById('agMoto');
    const clienteInput = document.getElementById('agCliente');
    if (!sel || !clienteInput) return;

    const selecionadoAntes = sel.value;
    const nome = semAcento(clienteInput.value).trim().toLowerCase();
    const motos = getMotosLista().filter(m => !nome || semAcento(m.dono).trim().toLowerCase() === nome);

    sel.innerHTML = '<option value="">Sem moto vinculada</option>' +
        motos.map(m => `<option value="${esc(m.id)}">${esc(m.placa)} — ${esc(m.marca)} ${esc(m.modelo)}</option>`).join('');

    if (nome && motos.length === 1) {
        sel.value = motos[0].id;
    } else if (selecionadoAntes && motos.some(m => String(m.id) === String(selecionadoAntes))) {
        sel.value = selecionadoAntes;
    }
}

function aoSelecionarMotoAgendamento() {
    const sel = document.getElementById('agMoto');
    const clienteInput = document.getElementById('agCliente');
    if (!sel || !clienteInput || !sel.value) return;

    const moto = getMotosLista().find(m => String(m.id) === String(sel.value));
    if (moto && moto.dono) {
        clienteInput.value = moto.dono;
    }
}

function abrirModalClientesAg() {
    const modal = document.getElementById('modalClientesAg');
    if (!modal) return;
    const busca = document.getElementById('buscaClienteAg');
    if (busca) busca.value = '';
    renderClientesAgModal();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharModalClientesAg() {
    const modal = document.getElementById('modalClientesAg');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function renderClientesAgModal() {
    const tbody = document.getElementById('listaClientesAgModal');
    if (!tbody) return;
    const termo = (document.getElementById('buscaClienteAg')?.value || '').trim().toLowerCase();
    const lista = getUsuariosLista().filter(ehCliente).filter(u =>
        !termo ||
        (u.nome || '').toLowerCase().includes(termo) ||
        (u.documento || '').toLowerCase().includes(termo) ||
        (u.telefone || '').toLowerCase().includes(termo)
    );

    if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-500">Nenhum cliente encontrado.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(u => `
        <tr class="hover:bg-slate-800/40 transition">
            <td class="py-3 font-medium text-slate-100">${esc(u.nome)}</td>
            <td class="py-3 text-slate-300">${esc(u.telefone || '-')}</td>
            <td class="py-3 font-mono text-xs text-slate-400">${esc(u.documento || '-')}</td>
            <td class="py-3 text-right">
                <button type="button" onclick="selecionarClienteAg('${esc(u.id)}')" class="px-3 py-1.5 rounded-lg bg-[#e06666] hover:bg-[#d05555] text-white text-xs font-semibold transition">Selecionar</button>
            </td>
        </tr>
    `).join('');
}

function selecionarClienteAg(id) {
    const u = getUsuariosLista().filter(ehCliente).find(x => String(x.id) === String(id));
    if (!u) return;
    document.getElementById('agCliente').value = u.nome || '';
    carregarMotosAgendamento();
    fecharModalClientesAg();
}

function abrirModal() {
    document.getElementById('modalData').innerText = formatarData(diaSelecionado);
    ['agHora', 'agServico', 'agCliente'].forEach(i => document.getElementById(i).value = '');
    document.getElementById('agErro').classList.add('hidden');
    atualizarListaClientesAg();
    carregarMotosAgendamento();
    const m = document.getElementById('modalAgendamento');
    m.classList.remove('hidden');
    m.classList.add('flex');
    document.getElementById('agHora').focus();
}

function fecharModal() {
    const m = document.getElementById('modalAgendamento');
    m.classList.add('hidden');
    m.classList.remove('flex');
}

async function salvarAgendamento() {
    const hora = document.getElementById('agHora').value;
    let servico = document.getElementById('agServico').value.trim();
    const cliente = document.getElementById('agCliente').value.trim();
    const motoId = document.getElementById('agMoto')?.value || '';

    if (!hora || !servico) {
        document.getElementById('agErro').classList.remove('hidden');
        return;
    }

    if (motoId) {
        const moto = getMotosLista().find(m => String(m.id) === String(motoId));
        if (moto && !servico.toUpperCase().includes(String(moto.placa).toUpperCase())) {
            servico = `${servico} (${moto.placa} · ${moto.marca} ${moto.modelo})`;
        }
    }

    agendamentos.push({ id: String(Date.now()), data: diaSelecionado, hora, servico, cliente, status: 'Agendado' });
    fecharModal();
    await persistirAgendamentos();
}

function atualizarEstoque() {
    const pecas = (typeof Api !== 'undefined' && Api.cache.pecas && Api.cache.pecas.length)
        ? Api.cache.pecas
        : ler('oficina_pecas', []);
    const total = document.getElementById('totalPecas');
    const hoje = document.getElementById('totalPecasCadastradas');
    if (total) total.innerText = pecas.length;
    if (hoje) hoje.innerText = pecas.length;
    const baixo = document.getElementById('estoqueBaixo');
    if (baixo) baixo.innerText = pecas.filter(p => (Number(p.quantidade) || 0) <= 5).length;
}

/* ================= Inicialização ================= */
document.addEventListener('DOMContentLoaded', async () => {
    const dataEl = document.getElementById('currentDate');
    if (dataEl) {
        dataEl.innerText = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }

    if (ler('oficina_sidebar_oculta', false) && window.innerWidth >= 1024) {
        document.getElementById('sidebar').classList.add('collapsed');
        atualizarSetaSidebar(true);
    }

    const cfOk = document.getElementById('cfAgOk');
    if (cfOk) {
        cfOk.addEventListener('click', () => {
            const acao = cfAgAcao;
            fecharConfirmAg();
            if (acao) acao();
        });
    }

    if (typeof Api !== 'undefined' && Api.carregar) {
        try {
            await Api.carregar('config', 'pecas', 'motos', 'usuarios');
            if (Api.cache.config) {
                coresDias = Api.cache.config.coresDias || {};
                agendamentos = Api.cache.config.agendamentos || [];
                gravar('oficina_cores_dias', coresDias);
                gravar('oficina_agendamentos', agendamentos);
            }
            if (Api.cache.motos) gravar('oficina_motos', Api.cache.motos);
            if (Api.cache.usuarios) gravar('oficina_usuarios', Api.cache.usuarios);
        } catch (e) {
            console.warn('Usando armazenamento local (servidor indisponível):', e);
        }
    }

    renderPaleta();
    renderCalendario();
    renderAgendamentos();
    destacarLinkAtual();
    atualizarEstoque();
    atualizarListaClientesAg();

    document.getElementById('modalAgendamento').addEventListener('click', (e) => {
        if (e.target.id === 'modalAgendamento') fecharModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            fecharModal();
            fecharConfirmAg();
        }
    });
});

/* ================= Relatório de Agendamentos ================= */
function abrirModalRelatorioAgendamentos() {
    const modal = document.getElementById('modalRelatorioAgendamentos');
    if (!modal) return;
    atualizarListaClientesAg();

    const selPeriodo = document.getElementById('relAgPeriodo');
    if (selPeriodo) selPeriodo.value = 'diaSelecionado';

    const hoje = chaveData(new Date());
    const dataIni = document.getElementById('relAgDataIni');
    const dataFim = document.getElementById('relAgDataFim');
    if (dataIni) dataIni.value = hoje;
    if (dataFim) dataFim.value = hoje;

    aoMudarPeriodoRelAg();
    atualizarPreviaRelAg();

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharModalRelatorioAgendamentos() {
    const modal = document.getElementById('modalRelatorioAgendamentos');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function aoMudarPeriodoRelAg() {
    const periodo = document.getElementById('relAgPeriodo').value;
    const boxDatas = document.getElementById('relAgBoxDatas');
    if (!boxDatas) return;

    if (periodo === 'custom') {
        boxDatas.classList.remove('hidden');
        boxDatas.classList.add('grid');
    } else {
        boxDatas.classList.add('hidden');
        boxDatas.classList.remove('grid');
    }
    atualizarPreviaRelAg();
}

function obterAgendamentosFiltrados() {
    const periodo = document.getElementById('relAgPeriodo')?.value || 'diaSelecionado';
    const status = document.getElementById('relAgStatus')?.value || '';
    const busca = (document.getElementById('relAgBusca')?.value || '').trim().toLowerCase();
    const dataIni = document.getElementById('relAgDataIni')?.value || '';
    const dataFim = document.getElementById('relAgDataFim')?.value || '';

    const hoje = chaveData(new Date());
    const ano = mesVisivel.getFullYear();
    const mes = String(mesVisivel.getMonth() + 1).padStart(2, '0');
    const prefixoMes = `${ano}-${mes}`;

    return agendamentos.filter(ag => {
        if (periodo === 'diaSelecionado' && ag.data !== diaSelecionado) return false;
        if (periodo === 'hoje' && ag.data !== hoje) return false;
        if (periodo === 'mes' && !ag.data.startsWith(prefixoMes)) return false;
        if (periodo === 'custom') {
            if (dataIni && ag.data < dataIni) return false;
            if (dataFim && ag.data > dataFim) return false;
        }

        if (status && ag.status !== status) return false;

        if (busca) {
            const cliente = (ag.cliente || '').toLowerCase();
            const servico = (ag.servico || '').toLowerCase();
            if (!cliente.includes(busca) && !servico.includes(busca)) return false;
        }

        return true;
    }).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}

function atualizarPreviaRelAg() {
    const filtrados = obterAgendamentosFiltrados();
    const tbody = document.getElementById('relAgTabelaPrevia');
    const msgRodape = document.getElementById('relAgMsgRodape');

    const total = filtrados.length;
    const agendados = filtrados.filter(a => a.status === 'Agendado').length;
    const andamento = filtrados.filter(a => a.status === 'Em Andamento').length;
    const concluidos = filtrados.filter(a => a.status === 'Concluído').length;

    const elTotal = document.getElementById('relAgKpiTotal');
    const elAg = document.getElementById('relAgKpiAgendados');
    const elAnd = document.getElementById('relAgKpiAndamento');
    const elConc = document.getElementById('relAgKpiConcluidos');

    if (elTotal) elTotal.innerText = total;
    if (elAg) elAg.innerText = agendados;
    if (elAnd) elAnd.innerText = andamento;
    if (elConc) elConc.innerText = concluidos;

    if (msgRodape) msgRodape.innerText = `Total de registros encontrados: ${total}`;

    if (!tbody) return;

    if (!filtrados.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center text-slate-500">Nenhum agendamento encontrado para os filtros selecionados.</td></tr>';
        return;
    }

    tbody.innerHTML = filtrados.map(a => `
        <tr class="hover:bg-slate-800/40 transition">
            <td class="p-3 font-medium text-slate-300">${formatarData(a.data)}</td>
            <td class="p-3 font-mono font-bold text-[#e06666]">${esc(a.hora)}</td>
            <td class="p-3 text-slate-200 font-medium">${esc(a.cliente || 'Não informado')}</td>
            <td class="p-3 text-slate-300">${esc(a.servico)}</td>
            <td class="p-3 text-center">
                <span class="text-xs px-2.5 py-0.5 rounded-full ${STATUS[a.status] || 'bg-slate-800 text-slate-300'}">${esc(a.status)}</span>
            </td>
        </tr>
    `).join('');
}

async function gerarPdfAgendamentos() {
    const filtrados = obterAgendamentosFiltrados();
    const periodo = document.getElementById('relAgPeriodo')?.value;
    const status = document.getElementById('relAgStatus')?.value;
    const busca = document.getElementById('relAgBusca')?.value;

    const rotulosPeriodo = {
        diaSelecionado: `Dia Selecionado (${formatarData(diaSelecionado)})`,
        hoje: `Hoje (${formatarData(chaveData(new Date()))})`,
        mes: `Mês Atual (${mesVisivel.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })})`,
        todos: 'Todos os Registros',
        custom: `De ${formatarData(document.getElementById('relAgDataIni')?.value || '')} até ${formatarData(document.getElementById('relAgDataFim')?.value || '')}`
    };

    const filtrosAplicados = [
        `Período: ${rotulosPeriodo[periodo] || periodo}`,
        `Status: ${status || 'Todos'}`,
        busca ? `Busca: "${busca}"` : null
    ].filter(Boolean);

    const kpis = [
        { rotulo: 'Total de Serviços / Motos', valor: filtrados.length },
        { rotulo: 'Agendados', valor: filtrados.filter(a => a.status === 'Agendado').length },
        { rotulo: 'Em Andamento', valor: filtrados.filter(a => a.status === 'Em Andamento').length },
        { rotulo: 'Concluídos', valor: filtrados.filter(a => a.status === 'Concluído').length }
    ];

    const colunas = ['Data', 'Horário', 'Cliente', 'Serviço / Moto', 'Status'];
    const linhas = filtrados.map(a => [
        formatarData(a.data),
        a.hora || '',
        a.cliente || 'Não informado',
        a.servico || '',
        a.status || 'Agendado'
    ]);

    if (window.RelatoriosPdf) {
        await window.RelatoriosPdf.exportarRelatorioPDF({
            titulo: 'Relatório de Agendamentos e Serviços',
            subtitulo: 'Acompanhamento de atendimentos e manutenções de motos na oficina',
            filtros: filtrosAplicados,
            kpis,
            colunas,
            linhas,
            nomeArquivo: 'relatorio-agendamentos-motorpoint'
        });
    }
}
