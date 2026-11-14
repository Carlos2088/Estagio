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
    return pecas.map(p => ({
        id: p.id,
        nome: p.codigoInterno || '',
        descricao: p.descricao || '',
        marca: p.marca || '',
        quantidade: Number(p.quantidade) || 0,
        preco: Number(p.precoVenda) || 0,
        status: (Number(p.quantidade) || 0) === 0 ? 'Sem estoque' : (Number(p.quantidade) <= 5 ? 'Estoque Baixo' : 'Normal')
    }));
}

let dadosAtuais = getDados();

function renderTabela(lista) {
    const tbody = document.getElementById('tabelaPecas');
    if (!tbody) return;
    tbody.innerHTML = (!lista || lista.length === 0) ? '<tr><td colspan="5" class="p-6 text-center text-slate-500">Nenhuma peça encontrada.</td></tr>' : '';
    if (!lista) return;

    lista.forEach(item => {
        const corStatus = item.status === 'Sem estoque' ? 'bg-red-500/10 text-red-400' :
                         (item.status === 'Estoque Baixo' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400');
        tbody.innerHTML += `
            <tr class="hover:bg-slate-800/40 transition">
                <td class="p-4 font-mono font-bold text-[#E06666]">${item.nome}</td>
                <td class="p-4 text-slate-300">${item.descricao}</td>
                <td class="p-4 text-center font-semibold text-slate-100">${item.quantidade}</td>
                <td class="p-4 text-right text-emerald-400 font-medium">R$ ${item.preco.toFixed(2)}</td>
                <td class="p-4 text-center"><span class="${corStatus} px-3 py-1 rounded-full text-xs font-medium">${item.status}</span></td>
            </tr>`;
    });
}

function aplicarFiltros() {
    const texto = (document.getElementById('filtroTexto')?.value || '').toLowerCase();
    const status = document.getElementById('filtroStatus')?.value || '';
    
    const todos = getDados();
    dadosAtuais = todos.filter(item => {
        const matchTexto = item.nome.toLowerCase().includes(texto) || item.descricao.toLowerCase().includes(texto);
        const matchStatus = status === '' || item.status === status;
        return matchTexto && matchStatus;
    });
    renderTabela(dadosAtuais);
}

function limparFiltros() {
    if (document.getElementById('filtroTexto')) document.getElementById('filtroTexto').value = '';
    if (document.getElementById('filtroStatus')) document.getElementById('filtroStatus').value = '';
    dadosAtuais = getDados();
    renderTabela(dadosAtuais);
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
        const ini = data3Meses.toISOString().slice(0, 10);
        const fim = agora.toISOString().slice(0, 10);
        return { ini, fim, rotulo: 'Últimos 3 Meses' };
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
    const mapa = {}; // chave: pecaId ou codigo -> { qtdBaixas: 0, valorTotal: 0 }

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
            preco: preco,
            status: status
        };
    });

    // Filtro por tipo de relatório
    if (tipoRel === 'baixas') {
        // Ordena primeiro pelas peças com maior baixa no mês/período
        itens.sort((a, b) => b.baixas - a.baixas || b.valorBaixado - a.valorBaixado);
    } else if (tipoRel === 'critico') {
        itens = itens.filter(i => i.status === 'Sem estoque' || i.status === 'Baixo');
        itens.sort((a, b) => a.estoque - b.estoque);
    } else {
        // Posição de estoque
        itens.sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }));
    }

    // Filtros adicionais
    if (statusEstoque) {
        itens = itens.filter(i => i.status === statusEstoque);
    }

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
    const { itens, rotuloPeriodo, tipoRel } = obterDadosRelatorioPecas();
    const tbody = document.getElementById('relPecaTabelaPrevia');
    const msgRodape = document.getElementById('relPecaMsgRodape');

    const totalItens = itens.length;
    const totalBaixas = itens.reduce((s, i) => s + i.baixas, 0);
    const totalValor = itens.reduce((s, i) => s + i.valorBaixado, 0);
    const criticos = itens.filter(i => i.status === 'Sem estoque' || i.status === 'Baixo').length;

    // Atualiza KPIs
    const elTotal = document.getElementById('relPecaKpiTotal');
    const elBaixas = document.getElementById('relPecaKpiBaixas');
    const elValor = document.getElementById('relPecaKpiValor');
    const elCriticos = document.getElementById('relPecaKpiCriticas');

    if (elTotal) elTotal.innerText = totalItens;
    if (elBaixas) elBaixas.innerText = totalBaixas;
    if (elValor) elValor.innerText = totalValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (elCriticos) elCriticos.innerText = criticos;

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

    const totalItens = itens.length;
    const totalBaixas = itens.reduce((s, i) => s + i.baixas, 0);
    const totalValor = itens.reduce((s, i) => s + i.valorBaixado, 0);
    const criticos = itens.filter(i => i.status === 'Sem estoque' || i.status === 'Baixo').length;

    const kpis = [
        { rotulo: 'Modelos de Peças', valor: totalItens },
        { rotulo: 'Unidades Baixadas', valor: totalBaixas },
        { rotulo: 'Valor Baixado', valor: totalValor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) },
        { rotulo: 'Estoque Baixo/Zerado', valor: criticos }
    ];

    const colunas = ['Código', 'Descrição', 'Marca', 'Baixas', 'Estoque', 'Preço Un.', 'Total Baixado', 'Status'];
    const linhas = itens.map(i => [
        i.codigo,
        i.descricao,
        i.marca,
        String(i.baixas),
        String(i.estoque),
        `R$ ${i.preco.toFixed(2)}`,
        `R$ ${i.valorBaixado.toFixed(2)}`,
        i.status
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
    renderTabela(dadosAtuais);
    if (typeof Api !== 'undefined' && Api.carregar) {
        try {
            await Api.carregar('pecas', 'vendas');
            dadosAtuais = getDados();
            renderTabela(dadosAtuais);
        } catch (e) {
            console.warn('Servidor offline:', e);
        }
    }
});
