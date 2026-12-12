function showToast(msg, erro) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.innerText = msg;
    t.classList.toggle('bg-red-600', !!erro);
    t.classList.toggle('bg-emerald-600', !erro);
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}

function getMotosRaw() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.motos && Api.cache.motos.length) {
        return Api.cache.motos;
    }
    return JSON.parse(localStorage.getItem('oficina_motos') || '[]');
}

function getDados() {
    const motos = getMotosRaw();
    return motos.map(m => {
        const status = window.ConsultaUtils ? ConsultaUtils.getStatusMoto(m.id, m) : (m.status || 'Disponível');
        const inativo = status === 'Inativo';
        return {
            id: m.id,
            placa: m.placa || '',
            modelo: m.modelo || '',
            marca: m.marca || '',
            ano: m.ano || '',
            cor: m.cor || '',
            chassi: m.chassi || '',
            proprietario: m.dono || '',
            status,
            inativo
        };
    });
}

let dadosAtuais = [];
let paginaAtual = 1;
let porPagina = 10;

function corBadgeStatusMoto(status) {
    if (status === 'Inativo') return 'bg-red-500/10 text-red-400';
    if (status === 'Em Manutenção') return 'bg-amber-500/10 text-amber-400';
    if (status === 'Aguardando Peça') return 'bg-violet-500/10 text-violet-300';
    return 'bg-blue-500/10 text-blue-400';
}

function renderTabela(lista) {
    const tbody = document.getElementById('tabelaMotos');
    if (!tbody) return;

    const podeEdit = window.ConsultaUtils ? ConsultaUtils.podeEditar('motos') : true;
    const thAcoes = document.getElementById('thAcoesMoto');
    if (thAcoes) thAcoes.classList.toggle('hidden', !podeEdit);

    const info = window.ConsultaUtils
        ? ConsultaUtils.paginar(lista, paginaAtual, porPagina)
        : { itens: lista, pagina: 1, totalPaginas: 1, total: lista.length, inicio: lista.length ? 1 : 0, fim: lista.length };
    paginaAtual = info.pagina;

    const cols = podeEdit ? 7 : 6;
    tbody.innerHTML = (!info.itens || info.itens.length === 0)
        ? `<tr><td colspan="${cols}" class="p-6 text-center text-slate-500">Nenhuma moto encontrada.</td></tr>`
        : '';

    info.itens.forEach(item => {
        const acoesHtml = podeEdit ? `
            <td class="p-4 text-right space-x-2 whitespace-nowrap">
                <button type="button" onclick="abrirModalEditarMoto('${item.id}')" class="px-2.5 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition text-xs font-medium" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button type="button" onclick="alternarInativoMoto('${item.id}')" class="px-2.5 py-1.5 rounded-lg ${item.inativo ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'} transition text-xs font-medium" title="${item.inativo ? 'Reativar' : 'Inativar'}">
                    <i class="fa-solid ${item.inativo ? 'fa-rotate-left' : 'fa-ban'}"></i>
                </button>
            </td>` : '';

        tbody.innerHTML += `
            <tr class="hover:bg-slate-800/40 transition ${item.inativo ? 'opacity-60' : ''}">
                <td class="p-4 font-mono font-bold text-[#E06666]">${item.placa}</td>
                <td class="p-4 font-medium text-slate-100">${item.modelo}</td>
                <td class="p-4 text-slate-400">${item.marca}</td>
                <td class="p-4 text-slate-400">${item.ano}</td>
                <td class="p-4 text-slate-300">${item.proprietario}</td>
                <td class="p-4 text-center"><span class="${corBadgeStatusMoto(item.status)} px-3 py-1 rounded-full text-xs font-medium">${item.status}</span></td>
                ${acoesHtml}
            </tr>`;
    });

    if (window.ConsultaUtils) {
        ConsultaUtils.renderPaginacao(
            'paginacaoMotos',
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
        const matchTexto = item.placa.toLowerCase().includes(texto) ||
                           item.modelo.toLowerCase().includes(texto) ||
                           item.proprietario.toLowerCase().includes(texto);
        if (status === 'Inativo') return matchTexto && item.inativo;
        if (status === '') return matchTexto && !item.inativo;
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

function abrirModalEditarMoto(id) {
    const m = getDados().find(x => String(x.id) === String(id));
    if (!m) return;
    document.getElementById('editMotoId').value = m.id;
    document.getElementById('editMotoDono').value = m.proprietario;
    document.getElementById('editMotoStatus').value = m.status;
    document.getElementById('editMotoMarca').value = m.marca;
    document.getElementById('editMotoModelo').value = m.modelo;
    document.getElementById('editMotoPlaca').value = m.placa;
    document.getElementById('editMotoAno').value = m.ano;
    document.getElementById('editMotoCor').value = m.cor;
    document.getElementById('editMotoChassi').value = m.chassi;

    const modal = document.getElementById('modalEditarMoto');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharModalEditarMoto() {
    const modal = document.getElementById('modalEditarMoto');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function salvarEdicaoMoto(e) {
    e.preventDefault();
    const id = document.getElementById('editMotoId').value;
    const status = document.getElementById('editMotoStatus').value;
    const payload = {
        dono: document.getElementById('editMotoDono').value.trim(),
        marca: document.getElementById('editMotoMarca').value.trim(),
        modelo: document.getElementById('editMotoModelo').value.trim(),
        placa: document.getElementById('editMotoPlaca').value.trim().toUpperCase(),
        ano: document.getElementById('editMotoAno').value.trim(),
        cor: document.getElementById('editMotoCor').value.trim(),
        chassi: document.getElementById('editMotoChassi').value.trim().toUpperCase(),
        status
    };

    try {
        if (typeof Api !== 'undefined') {
            try {
                await Api.atualizar('motos', id, payload);
            } catch (apiErr) {
                // Caso o back-end ainda não aceite algum valor de status personalizado,
                // atualiza os dados cadastrais sem o campo status e salva o status no controle local.
                if (apiErr && /status/i.test(apiErr.message || '')) {
                    const { status: _ignorar, ...payloadSemStatus } = payload;
                    await Api.atualizar('motos', id, payloadSemStatus);
                } else {
                    throw apiErr;
                }
            }
            localStorage.setItem('oficina_motos', JSON.stringify(Api.cache.motos));
        } else {
            const lista = getMotosRaw().map(m => String(m.id) === String(id) ? { ...m, ...payload } : m);
            localStorage.setItem('oficina_motos', JSON.stringify(lista));
        }
        if (window.ConsultaUtils) ConsultaUtils.setStatusMoto(id, status);
        fecharModalEditarMoto();
        filtrarLista(false);
        showToast('Moto atualizada com sucesso!');
    } catch (err) {
        showToast(err.message || 'Erro ao atualizar moto.', true);
    }
}

function alternarInativoMoto(id) {
    const m = getDados().find(x => String(x.id) === String(id));
    if (!m || !window.ConsultaUtils) return;
    const novoInativo = !m.inativo;
    if (!confirm(novoInativo ? 'Deseja inativar esta moto?' : 'Deseja reativar esta moto?')) return;
    ConsultaUtils.setInativo('motos', id, novoInativo);
    if (!novoInativo) ConsultaUtils.setStatusMoto(id, 'Disponível');
    filtrarLista(false);
    showToast(novoInativo ? 'Moto inativada com sucesso!' : 'Moto reativada com sucesso!');
}

async function gerarRelatorio() {
    const texto = (document.getElementById('filtroTexto')?.value || '').trim();
    const status = document.getElementById('filtroStatus')?.value || '';

    const filtrosAplicados = [
        texto ? `Busca: "${texto}"` : null,
        `Status: ${status || 'Todos (Ativos)'}`
    ].filter(Boolean);

    const marcasDistintas = new Set(dadosAtuais.map(m => m.marca).filter(Boolean)).size;
    const disponiveis = dadosAtuais.filter(m => m.status === 'Disponível').length;

    const kpis = [
        { rotulo: 'Total de Motos', valor: dadosAtuais.length },
        { rotulo: 'Marcas Distintas', valor: marcasDistintas },
        { rotulo: 'Disponíveis', valor: disponiveis }
    ];

    const colunas = ['Placa', 'Modelo', 'Marca', 'Ano', 'Proprietário', 'Status'];
    const linhas = dadosAtuais.map(m => [
        m.placa,
        m.modelo,
        m.marca,
        String(m.ano),
        m.proprietario,
        m.status
    ]);

    if (window.RelatoriosPdf) {
        await window.RelatoriosPdf.exportarRelatorioPDF({
            titulo: 'Relatório de Motos Cadastradas',
            subtitulo: 'Listagem de motocicletas e proprietários registrados na oficina',
            filtros: filtrosAplicados,
            kpis,
            colunas,
            linhas,
            nomeArquivo: 'relatorio-motos-motorpoint'
        });
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const chassiEdit = document.getElementById('editMotoChassi');
    const anoEdit = document.getElementById('editMotoAno');
    if (chassiEdit && anoEdit) {
        chassiEdit.addEventListener('input', () => {
            const v = chassiEdit.value.trim().toUpperCase();
            if (v.length >= 10) {
                const cod = 'ABCDEFGHJKLMNPRSTVWXY123456789';
                const idx = cod.indexOf(v[9]);
                if (idx >= 0) {
                    const atual = new Date().getFullYear();
                    const cand = [2040 + idx, 2010 + idx, 1980 + idx].find(a => a <= atual + 1);
                    if (cand) anoEdit.value = Math.min(cand, atual);
                }
            }
        });
    }

    filtrarLista(true);
    if (typeof Api !== 'undefined' && Api.carregar) {
        try {
            await Api.carregar('me', 'motos', 'usuarios');
            localStorage.setItem('oficina_motos', JSON.stringify(Api.cache.motos || []));
            localStorage.setItem('oficina_usuarios', JSON.stringify(Api.cache.usuarios || []));
            const dl = document.getElementById('listaClientesMoto');
            if (dl) {
                const nomes = Array.from(new Set(
                    (Api.cache.usuarios || [])
                        .filter(u => u.nivelPermissao === 'Cliente' || String(u.cargo || '').trim().toLowerCase() === 'cliente')
                        .map(u => u.nome)
                        .filter(Boolean)
                ));
                dl.innerHTML = nomes.map(n => `<option value="${n.replace(/"/g, '&quot;')}">`).join('');
            }
            filtrarLista(false);
        } catch (e) {
            console.warn('Servidor offline:', e);
        }
    }
});
