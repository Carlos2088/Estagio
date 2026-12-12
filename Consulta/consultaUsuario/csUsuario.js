function showToast(msg, erro) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.innerText = msg;
    t.classList.toggle('bg-red-600', !!erro);
    t.classList.toggle('bg-emerald-600', !erro);
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}

function getUsuariosRaw() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.usuarios && Api.cache.usuarios.length) {
        return Api.cache.usuarios;
    }
    return JSON.parse(localStorage.getItem('oficina_usuarios') || '[]');
}

function getMotosRaw() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.motos && Api.cache.motos.length) {
        return Api.cache.motos;
    }
    return JSON.parse(localStorage.getItem('oficina_motos') || '[]');
}

function getDados() {
    const usuarios = getUsuariosRaw();
    const motos = getMotosRaw();

    return usuarios.map(u => {
        const uNome = (u.nome || '').toLowerCase();
        const motoDoCliente = motos.find(m => (m.dono || '').toLowerCase() === uNome);
        const inativo = window.ConsultaUtils ? ConsultaUtils.isInativo('usuarios', u.id, u) : false;
        return {
            id: u.id,
            nome: u.nome || '',
            numero: u.telefone || '(44) 99999-9999',
            email: u.email || '',
            documento: u.documento || '',
            cargo: u.cargo || 'Cliente',
            nivelPermissao: u.nivelPermissao || 'Cliente',
            dataNascimento: u.dataNascimento || '',
            placa: motoDoCliente ? motoDoCliente.placa : 'N/A',
            status: inativo ? 'Inativo' : 'Ativo',
            inativo
        };
    });
}

let dadosAtuais = [];
let paginaAtual = 1;
let porPagina = 10;

function renderTabela(lista) {
    const tbody = document.getElementById('tabelaClientes');
    if (!tbody) return;

    const podeEdit = window.ConsultaUtils ? ConsultaUtils.podeEditar('usuarios') : true;
    const thAcoes = document.getElementById('thAcoesUsuario');
    if (thAcoes) thAcoes.classList.toggle('hidden', !podeEdit);

    const info = window.ConsultaUtils
        ? ConsultaUtils.paginar(lista, paginaAtual, porPagina)
        : { itens: lista, pagina: 1, totalPaginas: 1, total: lista.length, inicio: lista.length ? 1 : 0, fim: lista.length };
    paginaAtual = info.pagina;

    const cols = podeEdit ? 6 : 5;
    tbody.innerHTML = (!info.itens || info.itens.length === 0)
        ? `<tr><td colspan="${cols}" class="p-6 text-center text-slate-500">Nenhum registro encontrado.</td></tr>`
        : '';

    info.itens.forEach(item => {
        const badgeCor = item.inativo ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400';
        const acoesHtml = podeEdit ? `
            <td class="p-4 text-right space-x-2 whitespace-nowrap">
                <button type="button" onclick="abrirModalEditarUsuario('${item.id}')" class="px-2.5 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition text-xs font-medium" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button type="button" onclick="alternarInativoUsuario('${item.id}')" class="px-2.5 py-1.5 rounded-lg ${item.inativo ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'} transition text-xs font-medium" title="${item.inativo ? 'Reativar' : 'Inativar'}">
                    <i class="fa-solid ${item.inativo ? 'fa-rotate-left' : 'fa-ban'}"></i>
                </button>
            </td>` : '';

        tbody.innerHTML += `
            <tr class="hover:bg-slate-800/40 transition ${item.inativo ? 'opacity-60' : ''}">
                <td class="p-4 font-medium text-slate-100">${item.nome}</td>
                <td class="p-4 text-slate-400">${item.numero}</td>
                <td class="p-4 text-slate-400">${item.email}</td>
                <td class="p-4 font-mono text-xs text-[#E06666] font-semibold">${item.placa}</td>
                <td class="p-4 text-center"><span class="${badgeCor} px-3 py-1 rounded-full text-xs font-medium">${item.status}</span></td>
                ${acoesHtml}
            </tr>`;
    });

    if (window.ConsultaUtils) {
        ConsultaUtils.renderPaginacao(
            'paginacaoUsuarios',
            info,
            porPagina,
            p => { paginaAtual = p; renderTabela(dadosAtuais); },
            novoTam => { porPagina = novoTam; paginaAtual = 1; renderTabela(dadosAtuais); }
        );
    }
}

function filtrarLista(resetarPagina = true) {
    const texto = (document.getElementById('filtroTexto')?.value || '').toLowerCase();
    const status = document.getElementById('filtroStatus')?.value || '';

    const todos = getDados();
    dadosAtuais = todos.filter(item => {
        const matchTexto = item.nome.toLowerCase().includes(texto) ||
                           item.email.toLowerCase().includes(texto) ||
                           item.numero.includes(texto);
        if (status === 'Inativo') return matchTexto && item.inativo;
        if (status === '' || status === 'Ativo') return matchTexto && !item.inativo;
        return matchTexto && item.status === status;
    });
    if (resetarPagina) paginaAtual = 1;
    renderTabela(dadosAtuais);
}

function aplicarFiltros() { filtrarLista(true); }

function limparFiltros() {
    if (document.getElementById('filtroTexto')) document.getElementById('filtroTexto').value = '';
    if (document.getElementById('filtroStatus')) document.getElementById('filtroStatus').value = '';
    filtrarLista(true);
}

function abrirModalEditarUsuario(id) {
    const u = getDados().find(x => String(x.id) === String(id));
    if (!u) return;
    document.getElementById('editUsuId').value = u.id;
    document.getElementById('editUsuNome').value = u.nome;
    document.getElementById('editUsuDoc').value = u.documento;
    document.getElementById('editUsuEmail').value = u.email;
    document.getElementById('editUsuTel').value = u.numero;
    document.getElementById('editUsuCargo').value = u.cargo;
    document.getElementById('editUsuPerm').value = u.nivelPermissao;
    document.getElementById('editUsuNasc').value = u.dataNascimento;

    const modal = document.getElementById('modalEditarUsuario');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharModalEditarUsuario() {
    const modal = document.getElementById('modalEditarUsuario');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function salvarEdicaoUsuario(e) {
    e.preventDefault();
    const id = document.getElementById('editUsuId').value;
    const payload = {
        nome: document.getElementById('editUsuNome').value.trim(),
        documento: document.getElementById('editUsuDoc').value.trim(),
        email: document.getElementById('editUsuEmail').value.trim().toLowerCase(),
        telefone: document.getElementById('editUsuTel').value.trim(),
        cargo: document.getElementById('editUsuCargo').value,
        nivelPermissao: document.getElementById('editUsuPerm').value,
        dataNascimento: document.getElementById('editUsuNasc').value
    };

    try {
        if (typeof Api !== 'undefined') {
            await Api.atualizar('usuarios', id, payload);
            localStorage.setItem('oficina_usuarios', JSON.stringify(Api.cache.usuarios));
        } else {
            const lista = getUsuariosRaw().map(u => String(u.id) === String(id) ? { ...u, ...payload } : u);
            localStorage.setItem('oficina_usuarios', JSON.stringify(lista));
        }
        fecharModalEditarUsuario();
        filtrarLista(false);
        showToast('Cadastro atualizado com sucesso!');
    } catch (err) {
        showToast(err.message || 'Erro ao atualizar cadastro.', true);
    }
}

function alternarInativoUsuario(id) {
    const u = getDados().find(x => String(x.id) === String(id));
    if (!u || !window.ConsultaUtils) return;
    const novoInativo = !u.inativo;
    if (!confirm(novoInativo ? 'Deseja inativar este cliente/usuário?' : 'Deseja reativar este cliente/usuário?')) return;
    ConsultaUtils.setInativo('usuarios', id, novoInativo);
    filtrarLista(false);
    showToast(novoInativo ? 'Registro inativado com sucesso!' : 'Registro reativado com sucesso!');
}

async function gerarRelatorio() {
    const texto = (document.getElementById('filtroTexto')?.value || '').trim();
    const status = document.getElementById('filtroStatus')?.value || '';

    const filtrosAplicados = [
        texto ? `Busca: "${texto}"` : null,
        `Status: ${status || 'Todos (Ativos)'}`
    ].filter(Boolean);

    const comMoto = dadosAtuais.filter(u => u.placa && u.placa !== 'N/A').length;
    const ativos = dadosAtuais.filter(u => u.status === 'Ativo').length;

    const kpis = [
        { rotulo: 'Total de Clientes', valor: dadosAtuais.length },
        { rotulo: 'Com Moto Vinculada', valor: comMoto },
        { rotulo: 'Ativos', valor: ativos }
    ];

    const colunas = ['Nome', 'Telefone', 'E-mail', 'Placa Vinculada', 'Status'];
    const linhas = dadosAtuais.map(u => [
        u.nome,
        u.numero,
        u.email,
        u.placa,
        u.status
    ]);

    if (window.RelatoriosPdf) {
        await window.RelatoriosPdf.exportarRelatorioPDF({
            titulo: 'Relatório de Clientes e Usuários',
            subtitulo: 'Listagem de clientes cadastrados, contatos e veículos vinculados',
            filtros: filtrosAplicados,
            kpis,
            colunas,
            linhas,
            nomeArquivo: 'relatorio-clientes-motorpoint'
        });
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    filtrarLista(true);
    if (typeof Api !== 'undefined' && Api.carregar) {
        try {
            await Api.carregar('me', 'usuarios', 'motos');
            localStorage.setItem('oficina_usuarios', JSON.stringify(Api.cache.usuarios || []));
            localStorage.setItem('oficina_motos', JSON.stringify(Api.cache.motos || []));
            filtrarLista(false);
        } catch (e) {
            console.warn('Servidor offline:', e);
        }
    }
});
