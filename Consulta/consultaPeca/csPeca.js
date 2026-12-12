function showToast(msg, erro) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.innerText = msg;
    t.classList.toggle('bg-red-600', !!erro);
    t.classList.toggle('bg-emerald-600', !erro);
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}

function getPecasArmazenadas() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.pecas && Api.cache.pecas.length) {
        return Api.cache.pecas;
    }
    return JSON.parse(localStorage.getItem('oficina_pecas') || '[]');
}

function getVendasArmazenadas() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.vendas && Api.cache.vendas.length) {
        return Api.cache.vendas;
    }
    return JSON.parse(localStorage.getItem('oficina_vendas') || '[]');
}

function getDados() {
    const pecas = getPecasArmazenadas();
    return pecas.map(p => {
        const inativo = window.ConsultaUtils ? ConsultaUtils.isInativo('pecas', p.id, p) : false;
        const qtd = Number(p.quantidade) || 0;
        const status = inativo ? 'Inativo' : (qtd === 0 ? 'Sem estoque' : (qtd <= 5 ? 'Estoque Baixo' : 'Normal'));
        return {
            id: p.id,
            nome: p.codigoInterno || '',
            codigoOriginal: p.codigoOriginal || '',
            descricao: p.descricao || '',
            marca: p.marca || '',
            fornecedor: p.fornecedor || '',
            aplicacao: p.aplicacao || '',
            unidadeMedida: p.unidadeMedida || 'UN',
            localizacao: p.localizacao || '',
            quantidade: qtd,
            preco: Number(p.precoVenda) || 0,
            status,
            inativo
        };
    });
}

let dadosAtuais = [];
let paginaAtual = 1;
let porPagina = 10;

function renderTabela(lista) {
    const tbody = document.getElementById('tabelaPecas');
    if (!tbody) return;

    const podeEdit = window.ConsultaUtils ? ConsultaUtils.podeEditar('pecas') : true;
    const thAcoes = document.getElementById('thAcoesPeca');
    if (thAcoes) thAcoes.classList.toggle('hidden', !podeEdit);

    const info = window.ConsultaUtils
        ? ConsultaUtils.paginar(lista, paginaAtual, porPagina)
        : { itens: lista, pagina: 1, totalPaginas: 1, total: lista.length, inicio: lista.length ? 1 : 0, fim: lista.length };
    paginaAtual = info.pagina;

    const cols = podeEdit ? 6 : 5;
    tbody.innerHTML = (!info.itens || info.itens.length === 0)
        ? `<tr><td colspan="${cols}" class="p-6 text-center text-slate-500">Nenhuma peça encontrada.</td></tr>`
        : '';

    info.itens.forEach(item => {
        const corStatus = item.status === 'Inativo' ? 'bg-red-500/10 text-red-400'
                         : item.status === 'Sem estoque' ? 'bg-red-500/10 text-red-400'
                         : (item.status === 'Estoque Baixo' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400');

        const acoesHtml = podeEdit ? `
            <td class="p-4 text-right space-x-2 whitespace-nowrap">
                <button type="button" onclick="abrirModalEditarPeca('${item.id}')" class="px-2.5 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition text-xs font-medium" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button type="button" onclick="alternarInativoPeca('${item.id}')" class="px-2.5 py-1.5 rounded-lg ${item.inativo ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'} transition text-xs font-medium" title="${item.inativo ? 'Reativar' : 'Inativar'}">
                    <i class="fa-solid ${item.inativo ? 'fa-rotate-left' : 'fa-ban'}"></i>
                </button>
            </td>` : '';

        tbody.innerHTML += `
            <tr class="hover:bg-slate-800/40 transition ${item.inativo ? 'opacity-60' : ''}">
                <td class="p-4 font-mono font-bold text-[#E06666]">${item.nome}</td>
                <td class="p-4 text-slate-300">${item.descricao}</td>
                <td class="p-4 text-center font-semibold text-slate-100">${item.quantidade}</td>
                <td class="p-4 text-right text-emerald-400 font-medium">R$ ${item.preco.toFixed(2)}</td>
                <td class="p-4 text-center"><span class="${corStatus} px-3 py-1 rounded-full text-xs font-medium">${item.status}</span></td>
                ${acoesHtml}
            </tr>`;
    });

    if (window.ConsultaUtils) {
        ConsultaUtils.renderPaginacao(
            'paginacaoPecas',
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
        const matchTexto = item.nome.toLowerCase().includes(texto) || item.descricao.toLowerCase().includes(texto);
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

function abrirModalEditarPeca(id) {
    const p = getDados().find(x => String(x.id) === String(id));
    if (!p) return;
    document.getElementById('editPecaId').value = p.id;
    document.getElementById('editPecaCodInt').value = p.nome;
    document.getElementById('editPecaCodOrig').value = p.codigoOriginal;
    document.getElementById('editPecaDesc').value = p.descricao;
    document.getElementById('editPecaMarca').value = p.marca;
    document.getElementById('editPecaForn').value = p.fornecedor;
    document.getElementById('editPecaQtd').value = p.quantidade;
    document.getElementById('editPecaPreco').value = p.preco;
    document.getElementById('editPecaLoc').value = p.localizacao;
    document.getElementById('editPecaUnid').value = p.unidadeMedida || 'UN';

    const modal = document.getElementById('modalEditarPeca');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharModalEditarPeca() {
    const modal = document.getElementById('modalEditarPeca');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function salvarEdicaoPeca(e) {
    e.preventDefault();
    const id = document.getElementById('editPecaId').value;
    const orig = getPecasArmazenadas().find(p => String(p.id) === String(id)) || {};
    const payload = {
        codigoInterno: document.getElementById('editPecaCodInt').value.trim().toUpperCase(),
        codigoOriginal: document.getElementById('editPecaCodOrig').value.trim().toUpperCase(),
        descricao: document.getElementById('editPecaDesc').value.trim(),
        marca: document.getElementById('editPecaMarca').value.trim(),
        fornecedor: document.getElementById('editPecaForn').value.trim(),
        aplicacao: orig.aplicacao || '',
        unidadeMedida: document.getElementById('editPecaUnid').value,
        localizacao: document.getElementById('editPecaLoc').value.trim(),
        quantidade: parseInt(document.getElementById('editPecaQtd').value, 10) || 0,
        precoVenda: parseFloat(document.getElementById('editPecaPreco').value) || 0
    };

    try {
        if (typeof Api !== 'undefined') {
            await Api.atualizar('pecas', id, payload);
            localStorage.setItem('oficina_pecas', JSON.stringify(Api.cache.pecas));
        } else {
            const lista = getPecasArmazenadas().map(p => String(p.id) === String(id) ? { ...p, ...payload } : p);
            localStorage.setItem('oficina_pecas', JSON.stringify(lista));
        }
        fecharModalEditarPeca();
        filtrarLista(false);
        showToast('Peça atualizada com sucesso!');
    } catch (err) {
        showToast(err.message || 'Erro ao atualizar peça.', true);
    }
}

function alternarInativoPeca(id) {
    const p = getDados().find(x => String(x.id) === String(id));
    if (!p || !window.ConsultaUtils) return;
    const novoInativo = !p.inativo;
    if (!confirm(novoInativo ? 'Deseja inativar esta peça?' : 'Deseja reativar esta peça?')) return;
    ConsultaUtils.setInativo('pecas', id, novoInativo);
    filtrarLista(false);
    showToast(novoInativo ? 'Peça inativada com sucesso!' : 'Peça reativada com sucesso!');
}

/* ================= Relatório de Peças & Baixas de Estoque ================= */
function gerarRelatorio() {
    abrirModalRelatorioPecas();
}

function abrirModalRelatorioPecas() {
    const modal = document.getElementById('modalRelatorioPecas');
    if (!modal) return;

    const selPeriodo = document.getElementById('relPecaPeriodo');
    if (selPeriodo) selPeriodo.value = 'mesAtual';

    const hoje = new Date().toISOString().slice(0, 10);
    const dataIni = document.getElementById('relPecaDataIni');
    const dataFim = document.getElementById('relPecaDataFim');
    if (dataIni) dataIni.value = hoje.slice(0, 7) + '-01';
    if (dataFim) dataFim.value = hoje;

    aoMudarPeriodoRelPecas();
    atualizarPreviaRelPecas();

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function fecharModalRelatorioPecas() {
    const modal = document.getElementById('modalRelatorioPecas');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function aoMudarPeriodoRelPecas() {
    const periodo = document.getElementById('relPecaPeriodo')?.value || 'mesAtual';
    const box = document.getElementById('relPecaBoxDatas');
    if (!box) return;

    if (periodo === 'custom') {
        box.classList.remove('hidden');
        box.classList.add('grid');
    } else {
        box.classList.add('hidden');
        box.classList.remove('grid');
    }
    atualizarPreviaRelPecas();
}

function obterIntervaloDatasPeriodo(tipoPeriodo) {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = agora.getMonth() + 1;
    const pad = n => String(n).padStart(2, '0');

    if (tipoPeriodo === 'mesAtual') {
        const ini = `${ano}-${pad(mes)}-01`;
        const ultimoDia = new Date(ano, mes, 0).getDate();
        const fim = `${ano}-${pad(mes)}-${pad(ultimoDia)}`;
        return { ini, fim, rotulo: `Mês Atual (${pad(mes)}/${ano})` };
    }
    if (tipoPeriodo === 'mesAnterior') {
        const mesAnt = mes === 1 ? 12 : mes - 1;
        const anoAnt = mes === 1 ? ano - 1 : ano;
        const ini = `${anoAnt}-${pad(mesAnt)}-01`;
        const ultimoDia = new Date(anoAnt, mesAnt, 0).getDate();
        const fim = `${anoAnt}-${pad(mesAnt)}-${pad(ultimoDia)}`;
        return { ini, fim, rotulo: `Mês Anterior (${pad(mesAnt)}/${anoAnt})` };
    }
    if (tipoPeriodo === 'ultimos3') {
        const data3Meses = new Date();
        data3Meses.setMonth(data3Meses.getMonth() - 3);
        return { ini: data3Meses.toISOString().slice(0, 10), fim: agora.toISOString().slice(0, 10), rotulo: 'Últimos 3 Meses' };
    }
    if (tipoPeriodo === 'anoAtual') {
        return { ini: `${ano}-01-01`, fim: `${ano}-12-31`, rotulo: `Ano Atual (${ano})` };
    }
    if (tipoPeriodo === 'custom') {
        const ini = document.getElementById('relPecaDataIni')?.value || '';
        const fim = document.getElementById('relPecaDataFim')?.value || '';
        const fmt = d => d ? d.split('-').reverse().join('/') : '';
        return { ini, fim, rotulo: `Personalizado (${fmt(ini)} a ${fmt(fim)})` };
    }
    return { ini: '', fim: '', rotulo: 'Todo o Histórico' };
}

function calcularBaixasPorPeca(dataIni, dataFim) {
    const vendas = getVendasArmazenadas();
    const mapa = {};

    vendas.filter(v => v.status === 'Concluída').forEach(v => {
        const dataVenda = v.data ? v.data.slice(0, 10) : '';
        if (dataIni && dataVenda < dataIni) return;
        if (dataFim && dataVenda > dataFim) return;

        (v.itens || []).forEach(it => {
            const cod = (it.codigo || '').toUpperCase();
            const pid = String(it.pecaId || cod);
            if (!mapa[pid]) mapa[pid] = { qtdBaixas: 0, valorTotal: 0 };
            if (cod && !mapa[cod]) mapa[cod] = mapa[pid];

            const qtd = Number(it.qtd) || 0;
            const preco = Number(it.preco) || 0;
            mapa[pid].qtdBaixas += qtd;
            mapa[pid].valorTotal += (qtd * preco);
        });
    });

    return mapa;
}

function obterDadosRelatorioPecas() {
    const tipoRel = document.getElementById('relPecaTipo')?.value || 'baixas';
    const tipoPeriodo = document.getElementById('relPecaPeriodo')?.value || 'mesAtual';
    const statusEstoque = document.getElementById('relPecaStatusEstoque')?.value || '';
    const busca = (document.getElementById('relPecaBusca')?.value || '').trim().toLowerCase();

    const { ini, fim, rotulo: rotuloPeriodo } = obterIntervaloDatasPeriodo(tipoPeriodo);
    const mapaBaixas = calcularBaixasPorPeca(ini, fim);
    const todasPecas = getPecasArmazenadas();

    let itens = todasPecas.map(p => {
        const cod = (p.codigoInterno || '').toUpperCase();
        const id = String(p.id || cod);
        const baixasInfo = mapaBaixas[id] || mapaBaixas[cod] || { qtdBaixas: 0, valorTotal: 0 };

        const qtdEstoque = Number(p.quantidade) || 0;
        const preco = Number(p.precoVenda) || 0;
        let status = 'Normal';
        if (qtdEstoque === 0) status = 'Sem estoque';
        else if (qtdEstoque <= 5) status = 'Baixo';

        return {
            id,
            codigo: p.codigoInterno || '',
            descricao: p.descricao || '',
            marca: p.marca || 'N/A',
            baixas: baixasInfo.qtdBaixas,
            valorBaixado: baixasInfo.valorTotal,
            estoque: qtdEstoque,
            preco,
            status
        };
    });

    if (tipoRel === 'baixas') {
        itens.sort((a, b) => b.baixas - a.baixas || b.valorBaixado - a.valorBaixado);
    } else if (tipoRel === 'critico') {
        itens = itens.filter(i => i.status === 'Sem estoque' || i.status === 'Baixo');
        itens.sort((a, b) => a.estoque - b.estoque);
    } else {
        itens.sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }));
    }

    if (statusEstoque) itens = itens.filter(i => i.status === statusEstoque);
    if (busca) {
        itens = itens.filter(i =>
            i.codigo.toLowerCase().includes(busca) ||
            i.descricao.toLowerCase().includes(busca) ||
            i.marca.toLowerCase().includes(busca)
        );
    }

    return { itens, rotuloPeriodo, tipoRel };
}

function atualizarPreviaRelPecas() {
    const { itens, rotuloPeriodo } = obterDadosRelatorioPecas();
    const tbody = document.getElementById('relPecaTabelaPrevia');
    const msgRodape = document.getElementById('relPecaMsgRodape');

    const totalItens = itens.length;
    const totalBaixas = itens.reduce((s, i) => s + i.baixas, 0);
    const totalValor = itens.reduce((s, i) => s + i.valorBaixado, 0);
    const criticos = itens.filter(i => i.status === 'Sem estoque' || i.status === 'Baixo').length;

    if (document.getElementById('relPecaKpiTotal')) document.getElementById('relPecaKpiTotal').innerText = totalItens;
    if (document.getElementById('relPecaKpiBaixas')) document.getElementById('relPecaKpiBaixas').innerText = totalBaixas;
    if (document.getElementById('relPecaKpiValor')) document.getElementById('relPecaKpiValor').innerText = totalValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (document.getElementById('relPecaKpiCriticas')) document.getElementById('relPecaKpiCriticas').innerText = criticos;
    if (msgRodape) msgRodape.innerText = `Peças listadas: ${totalItens} | Baixas apuradas em: ${rotuloPeriodo}`;

    if (!tbody) return;
    if (!itens.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-6 text-center text-slate-500">Nenhuma peça encontrada com os filtros selecionados.</td></tr>';
        return;
    }

    tbody.innerHTML = itens.map(item => {
        const corStatus = item.status === 'Sem estoque' ? 'bg-red-500/10 text-red-400' :
                         (item.status === 'Baixo' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400');
        return `
            <tr class="hover:bg-slate-800/40 transition">
                <td class="p-3 font-mono font-bold text-[#E06666]">${item.codigo}</td>
                <td class="p-3 text-slate-200 font-medium">${item.descricao}</td>
                <td class="p-3 text-slate-400">${item.marca}</td>
                <td class="p-3 text-center font-bold text-amber-400">${item.baixas}</td>
                <td class="p-3 text-center font-semibold text-slate-100">${item.estoque}</td>
                <td class="p-3 text-right text-slate-300">R$ ${item.preco.toFixed(2)}</td>
                <td class="p-3 text-right font-medium text-emerald-400">R$ ${item.valorBaixado.toFixed(2)}</td>
                <td class="p-3 text-center"><span class="${corStatus} px-2.5 py-0.5 rounded-full text-xs font-medium">${item.status}</span></td>
            </tr>`;
    }).join('');
}

async function gerarPdfPecas() {
    const { itens, rotuloPeriodo, tipoRel } = obterDadosRelatorioPecas();
    const statusEstoque = document.getElementById('relPecaStatusEstoque')?.value;
    const busca = document.getElementById('relPecaBusca')?.value;

    const titulosRel = {
        baixas: 'Relatório de Peças com Maior Baixa no Mês (Saídas)',
        posicao: 'Relatório de Posição de Estoque e Inventário',
        critico: 'Relatório de Peças com Estoque Crítico (Baixo ou Zerado)'
    };

    const filtrosAplicados = [
        `Tipo: ${titulosRel[tipoRel] || tipoRel}`,
        `Período de Baixas: ${rotuloPeriodo}`,
        statusEstoque ? `Status Estoque: ${statusEstoque}` : null,
        busca ? `Busca: "${busca}"` : null
    ].filter(Boolean);

    const kpis = [
        { rotulo: 'Modelos de Peças', valor: itens.length },
        { rotulo: 'Unidades Baixadas', valor: itens.reduce((s, i) => s + i.baixas, 0) },
        { rotulo: 'Valor Baixado', valor: itens.reduce((s, i) => s + i.valorBaixado, 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) },
        { rotulo: 'Estoque Baixo/Zerado', valor: itens.filter(i => i.status === 'Sem estoque' || i.status === 'Baixo').length }
    ];

    const colunas = ['Código', 'Descrição', 'Marca', 'Baixas', 'Estoque', 'Preço Un.', 'Total Baixado', 'Status'];
    const linhas = itens.map(i => [
        i.codigo, i.descricao, i.marca, String(i.baixas), String(i.estoque),
        `R$ ${i.preco.toFixed(2)}`, `R$ ${i.valorBaixado.toFixed(2)}`, i.status
    ]);

    if (window.RelatoriosPdf) {
        await window.RelatoriosPdf.exportarRelatorioPDF({
            titulo: titulosRel[tipoRel] || 'Relatório de Peças e Baixas',
            subtitulo: 'Movimentação de saídas por vendas, estoque e valores faturados em peças',
            filtros: filtrosAplicados,
            kpis,
            colunas,
            linhas,
            nomeArquivo: 'relatorio-baixas-pecas-motorpoint',
            orientacao: 'landscape'
        });
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    filtrarLista(true);
    if (typeof Api !== 'undefined' && Api.carregar) {
        try {
            await Api.carregar('me', 'pecas', 'vendas');
            localStorage.setItem('oficina_pecas', JSON.stringify(Api.cache.pecas || []));
            filtrarLista(false);
        } catch (e) {
            console.warn('Servidor offline:', e);
        }
    }
});
