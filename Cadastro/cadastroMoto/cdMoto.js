function showToast(msg, erro) {
    const t = document.getElementById('toast');
    t.innerText = msg;
    t.classList.toggle('bg-red-600', !!erro);
    t.classList.toggle('bg-emerald-600', !erro);
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}

function getMotos() {
    if (typeof Api !== 'undefined' && Api.cache && Api.cache.motos && Api.cache.motos.length) {
        return Api.cache.motos;
    }
    return JSON.parse(localStorage.getItem('oficina_motos') || '[]');
}

function saveMotos(motos) {
    localStorage.setItem('oficina_motos', JSON.stringify(motos));
}

async function salvarMoto(e) {
    e.preventDefault();
    if (!validarFormMoto()) {
        showToast('Corrija os campos destacados em vermelho.', true);
        return;
    }
    const id = document.getElementById('motoId').value;
    const chassi = document.getElementById('chassi').value.trim().toUpperCase();

    const nova = {
        dono: document.getElementById('dono').value.trim(),
        marca: document.getElementById('marcaMoto').value.trim(),
        placa: document.getElementById('placa').value.trim().toUpperCase(),
        cor: document.getElementById('cor').value.trim(),
        chassi: chassi,
        ano: document.getElementById('ano').value,
        modelo: document.getElementById('modelo').value.trim()
    };

    try {
        if (typeof Api !== 'undefined') {
            if (id) {
                await Api.atualizar('motos', id, nova);
                showToast('Moto atualizada com sucesso!');
            } else {
                await Api.criar('motos', nova);
                showToast('Moto cadastrada com sucesso!');
            }
            saveMotos(Api.cache.motos);
        } else {
            let motos = getMotos();
            if (id) {
                motos = motos.map(m => m.id === id ? { ...nova, id } : m);
                showToast('Moto atualizada com sucesso!');
            } else {
                motos.push({ ...nova, id: Date.now().toString() });
                showToast('Moto cadastrada com sucesso!');
            }
            saveMotos(motos);
        }
        resetForm();
    } catch (err) {
        if (typeof Api !== 'undefined' && Api.marcarErro) {
            Api.marcarErro(err.message);
        }
        showToast(err.message || 'Erro ao salvar moto.', true);
    }
}

function resetForm() {
    document.getElementById('motoForm').reset();
    limparErrosCampos(document.getElementById('motoForm'));
    document.getElementById('motoId').value = '';
}

function openModal() {
    document.getElementById('consultaModal').classList.remove('hidden');
    renderTabela(getMotos());
}

function abrirModalClientesMoto() {
    const modal = document.getElementById('modalClientesMoto');
    if (!modal) return;
    const busca = document.getElementById('buscaClienteMoto');
    if (busca) busca.value = '';
    renderClientesMotoModal();
    modal.classList.remove('hidden');
}

function fecharModalClientesMoto() {
    const modal = document.getElementById('modalClientesMoto');
    if (modal) modal.classList.add('hidden');
}

function renderClientesMotoModal() {
    const tbody = document.getElementById('listaClientesMotoModal');
    if (!tbody) return;
    const termo = (document.getElementById('buscaClienteMoto')?.value || '').trim().toLowerCase();
    const usuarios = (typeof Api !== 'undefined' && Api.cache && Api.cache.usuarios && Api.cache.usuarios.length)
        ? Api.cache.usuarios
        : JSON.parse(localStorage.getItem('oficina_usuarios') || '[]');
    const clientes = usuarios.filter(u =>
        u.nivelPermissao === 'Cliente' || String(u.cargo || '').trim().toLowerCase() === 'cliente'
    ).filter(u =>
        !termo ||
        (u.nome || '').toLowerCase().includes(termo) ||
        (u.documento || '').toLowerCase().includes(termo) ||
        (u.telefone || '').toLowerCase().includes(termo)
    );

    if (!clientes.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-500">Nenhum cliente encontrado.</td></tr>';
        return;
    }

    tbody.innerHTML = clientes.map(u => `
        <tr class="hover:bg-slate-800/40 transition">
            <td class="py-3 font-medium text-slate-100">${u.nome || ''}</td>
            <td class="py-3 text-slate-300">${u.telefone || '-'}</td>
            <td class="py-3 font-mono text-xs text-slate-400">${u.documento || '-'}</td>
            <td class="py-3 text-right">
                <button type="button" onclick="selecionarClienteMoto('${u.id}')" class="px-3 py-1.5 rounded-lg bg-[#E06666] hover:bg-[#c95252] text-white text-xs font-semibold transition">Selecionar</button>
            </td>
        </tr>
    `).join('');
}

function selecionarClienteMoto(id) {
    const usuarios = (typeof Api !== 'undefined' && Api.cache && Api.cache.usuarios && Api.cache.usuarios.length)
        ? Api.cache.usuarios
        : JSON.parse(localStorage.getItem('oficina_usuarios') || '[]');
    const u = usuarios.find(x => String(x.id) === String(id));
    if (!u) return;
    const donoEl = document.getElementById('dono');
    donoEl.value = u.nome || '';
    if (typeof mostrarErroCampo === 'function') {
        mostrarErroCampo(donoEl, validarClienteCadastrado(donoEl.value).msg);
    }
    fecharModalClientesMoto();
}

function closeModal() {
    document.getElementById('consultaModal').classList.add('hidden');
}

function renderTabela(dados) {
    const tbody = document.getElementById('tabelaMotos');
    tbody.innerHTML = (!dados || dados.length === 0) ? '<tr><td colspan="5" class="py-6 text-center text-slate-500">Nenhuma moto cadastrada.</td></tr>' : '';
    if (!dados) return;
    dados.forEach(m => {
        tbody.innerHTML += `
            <tr class="hover:bg-slate-800/40 transition">
                <td class="py-3.5 font-medium text-slate-100">${m.placa || ''}</td>
                <td class="py-3.5 text-slate-400">${m.modelo || ''}</td>
                <td class="py-3.5 text-slate-400">${m.dono || ''}</td>
                <td class="py-3.5"><span class="bg-[#E06666]/10 text-[#E06666] px-2.5 py-1 rounded-md text-xs font-medium">${m.ano || ''}</span></td>
                <td class="py-3.5 text-right space-x-3">
                    <button onclick="editarMoto('${m.id}')" class="text-blue-400 hover:text-blue-300 transition"><i class="fa-solid fa-pen"></i></button>
                    <button onclick="excluirMoto('${m.id}')" class="text-red-400 hover:text-red-300 transition"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`;
    });
}

function filtrarMotos() {
    const termo = document.getElementById('searchMoto').value.toLowerCase();
    const motos = getMotos();
    const filtradas = motos.filter(m =>
        (m.placa && m.placa.toLowerCase().includes(termo)) ||
        (m.dono && m.dono.toLowerCase().includes(termo)) ||
        (m.modelo && m.modelo.toLowerCase().includes(termo))
    );
    renderTabela(filtradas);
}

function editarMoto(id) {
    const m = getMotos().find(item => item.id === id);
    if (!m) return;
    document.getElementById('motoId').value = m.id;
    document.getElementById('dono').value = m.dono || '';
    document.getElementById('marcaMoto').value = m.marca || '';
    document.getElementById('placa').value = mascaraPlaca(m.placa || '');
    document.getElementById('cor').value = m.cor || '';
    document.getElementById('chassi').value = m.chassi || '';
    document.getElementById('ano').value = m.ano || '';
    document.getElementById('modelo').value = m.modelo || '';
    limparErrosCampos(document.getElementById('motoForm'));
    closeModal();
    showToast('Moto carregada para edição.');
}

async function excluirMoto(id) {
    if (confirm('Deseja realmente excluir esta moto?')) {
        try {
            if (typeof Api !== 'undefined') {
                await Api.excluir('motos', id);
                saveMotos(Api.cache.motos);
            } else {
                let motos = getMotos().filter(m => m.id !== id);
                saveMotos(motos);
            }
            renderTabela(getMotos());
            showToast('Moto excluída com sucesso!');
        } catch (err) {
            showToast(err.message || 'Erro ao excluir moto.', true);
        }
    }
}

/* ===== Validações do formulário ===== */
function camposMoto() {
    const $ = id => document.getElementById(id);
    return [
        ['dono', validarClienteCadastrado],
        ['marcaMoto', validarMarcaMoto],
        ['placa', validarPlaca],
        ['cor', validarCor],
        ['chassi', v => validarChassi(v, $('ano').value)],
        ['ano', validarAnoFabricacao],
        ['modelo', validarModelo]
    ];
}
function validarFormMoto() { return validarLista(camposMoto()); }

document.addEventListener('DOMContentLoaded', async () => {
    const $ = id => document.getElementById(id);
    $('marcaMoto').innerHTML = '<option value="">Selecione...</option>' + MARCAS_MOTO.map(m => `<option value="${m}">${m}</option>`).join('');
    $('ano').max = new Date().getFullYear();

    // sugestões de clientes já cadastrados no campo "Dono"
    const dl = document.createElement('datalist');
    dl.id = 'listaDonos';
    document.body.appendChild(dl);
    $('dono').setAttribute('list', 'listaDonos');
    const atualizarDonos = () => { dl.innerHTML = nomesClientesCadastrados().map(n => `<option value="${n.replace(/"/g, '&quot;')}">`).join(''); };
    atualizarDonos();
    $('dono').addEventListener('focus', atualizarDonos);

    aplicarMascaraFn('placa', mascaraPlaca);
    aplicarMascaraFn('chassi', mascaraChassi);
    ligarValidacaoCampos(camposMoto());

    // Preenche o ano de fabricação automaticamente pelo 10º caractere do chassi
    $('chassi').addEventListener('input', () => {
        if (typeof anoDoChassi === 'function') {
            const anoDetectado = anoDoChassi($('chassi').value);
            if (anoDetectado) {
                $('ano').value = anoDetectado;
                mostrarErroCampo($('ano'), validarAnoFabricacao(String(anoDetectado)).msg);
                if ($('chassi').value.trim().length === 17) {
                    mostrarErroCampo($('chassi'), validarChassi($('chassi').value, $('ano').value).msg);
                }
            }
        }
    });

    // ao mudar o ano, reconfere o chassi (o 10º caractere precisa combinar com o ano)
    $('ano').addEventListener('change', () => { if ($('chassi').value.trim()) mostrarErroCampo($('chassi'), validarChassi($('chassi').value, $('ano').value).msg); });

    // Carregar motos e usuários do back-end
    if (typeof Api !== 'undefined' && Api.carregar) {
        try {
            await Api.carregar('motos', 'usuarios');
            saveMotos(Api.cache.motos);
            localStorage.setItem('oficina_usuarios', JSON.stringify(Api.cache.usuarios || []));
            atualizarDonos();
        } catch (e) {
            console.warn('Servidor offline, utilizando armazenamento local:', e);
        }
    }
});
