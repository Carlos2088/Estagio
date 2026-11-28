/* ============================================================
   MOTORPOINT - Utilitário Gerador de Relatórios e Exportação em PDF
   Formatação padronizada: cabeçalho, data/hora, filtros, KPIs,
   tabela zebra e numeração de páginas (Página X de Y).
   Suporta jsPDF / AutoTable com fallback nativo de alta qualidade.
   ============================================================ */

(function () {
  function formatarMoeda(valor) {
    const n = Number(valor) || 0;
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatarDataHoraAtual() {
    const agora = new Date();
    const data = agora.toLocaleDateString('pt-BR');
    const hora = agora.toLocaleTimeString('pt-BR');
    return `${data} às ${hora}`;
  }

  function sanitizarTexto(t) {
    if (t == null) return '';
    return String(t).trim();
  }

  /**
   * Gera o PDF formatado da MotorPoint
   * @param {Object} opcoes
   * @param {string} opcoes.titulo - Ex.: "Relatório de Agendamentos de Serviços"
   * @param {string} opcoes.subtitulo - Ex.: "Listagem de atendimentos e manutenções agendadas"
   * @param {Array<string>} opcoes.filtros - Array de strings com filtros aplicados
   * @param {Array<{ rotulo: string, valor: string|number, cor?: string }>} opcoes.kpis - Indicadores no topo
   * @param {Array<string>} opcoes.colunas - Títulos das colunas
   * @param {Array<Array<string>>} opcoes.linhas - Dados da tabela
   * @param {string} opcoes.nomeArquivo - Nome do arquivo sugerido (sem .pdf)
   * @param {string} [opcoes.orientacao='portrait'] - 'portrait' ou 'landscape'
   */
  async function exportarRelatorioPDF(opcoes) {
    const {
      titulo = 'Relatório MotorPoint',
      subtitulo = '',
      filtros = [],
      kpis = [],
      colunas = [],
      linhas = [],
      nomeArquivo = 'relatorio-motorpoint',
      orientacao = 'portrait'
    } = opcoes;

    const dataHoraEmissao = formatarDataHoraAtual();

    // 1. Tentar gerar via jsPDF + autoTable se as bibliotecas estiverem disponíveis
    const jsPdfGlobal = (typeof window !== 'undefined' && window.jspdf && window.jspdf.jsPDF) || (typeof jsPDF !== 'undefined' ? jsPDF : null);

    if (jsPdfGlobal) {
      try {
        const doc = new jsPdfGlobal({
          orientation: orientacao,
          unit: 'mm',
          format: 'a4'
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margem = 14;

        // Cabeçalho da Empresa
        doc.setFillColor(28, 37, 65); // #1C2541
        doc.rect(0, 0, pageWidth, 24, 'F');

        doc.setFillColor(224, 102, 102); // #E06666 (acento coral)
        doc.rect(0, 24, pageWidth, 2, 'F');

        // Título e Subtítulo da Marca
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text('MOTORPOINT', margem, 12);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(203, 213, 225);
        doc.text('CENTRO AUTOMOTIVO & GESTÃO DE OFICINA', margem, 18);

        // Data e Hora de emissão no cabeçalho (lado direito)
        doc.setFontSize(8);
        doc.setTextColor(226, 232, 240);
        doc.text(`Emissão: ${dataHoraEmissao}`, pageWidth - margem, 12, { align: 'right' });
        doc.text('Sistema MotorPoint v1.0', pageWidth - margem, 18, { align: 'right' });

        let cursorY = 33;

        // Título do Relatório
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        doc.text(titulo, margem, cursorY);
        cursorY += 5;

        if (subtitulo) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(100, 116, 139);
          doc.text(subtitulo, margem, cursorY);
          cursorY += 5;
        }

        // Filtros Aplicados
        if (filtros && filtros.length) {
          doc.setFillColor(241, 245, 249);
          doc.roundedRect(margem, cursorY, pageWidth - (margem * 2), 8, 1.5, 1.5, 'F');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(71, 85, 105);
          doc.text('Filtros aplicados:', margem + 3, cursorY + 5.2);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(51, 65, 85);
          const txtFiltros = filtros.join('  |  ');
          doc.text(txtFiltros, margem + 28, cursorY + 5.2);
          cursorY += 12;
        } else {
          cursorY += 4;
        }

        // Cards de KPIs / Resumo
        if (kpis && kpis.length) {
          const cardWidth = (pageWidth - (margem * 2) - ((kpis.length - 1) * 3)) / kpis.length;
          const cardHeight = 13;

          kpis.forEach((kpi, idx) => {
            const cardX = margem + (idx * (cardWidth + 3));
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(cardX, cursorY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(100, 116, 139);
            doc.text(String(kpi.rotulo).toUpperCase(), cardX + 3, cursorY + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(30, 41, 59);
            doc.text(String(kpi.valor), cardX + 3, cursorY + 10.5);
          });

          cursorY += cardHeight + 6;
        }

        // Tabela de Dados via AutoTable
        if (typeof doc.autoTable === 'function') {
          doc.autoTable({
            startY: cursorY,
            head: [colunas],
            body: linhas,
            theme: 'grid',
            headStyles: {
              fillColor: [28, 37, 65],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 8.5,
              halign: 'left',
              valign: 'middle'
            },
            styles: {
              font: 'helvetica',
              fontSize: 8,
              textColor: [51, 65, 85],
              cellPadding: 2.5,
              valign: 'middle'
            },
            alternateRowStyles: {
              fillColor: [248, 250, 252]
            },
            margin: { left: margem, right: margem, bottom: 18 },
            didDrawPage: function (data) {
              // Rodapé em cada página
              const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(8);
              doc.setTextColor(148, 163, 184);

              // Linha divisória de rodapé
              doc.setDrawColor(226, 232, 240);
              doc.line(margem, pageHeight - 12, pageWidth - margem, pageHeight - 12);

              // Texto do rodapé esquerdo
              doc.text('MOTORPOINT · Sistema de Gestão de Oficina', margem, pageHeight - 7);
            }
          });

          // Numeração completa "Página X de Y" em todas as páginas
          const totalPaginas = doc.internal.getNumberOfPages();
          for (let i = 1; i <= totalPaginas; i++) {
            doc.setPage(i);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(148, 163, 184);
            doc.text(`Página ${i} de ${totalPaginas}`, pageWidth - margem, pageHeight - 7, { align: 'right' });
          }

          doc.save(`${nomeArquivo}-${new Date().toISOString().slice(0, 10)}.pdf`);
          return true;
        }
      } catch (err) {
        console.warn('Erro ao gerar via jsPDF, utilizando impressão/salvar como PDF nativo:', err);
      }
    }

    // 2. Fallback nativo: abre janela com estilo de impressão profissional formatado para PDF
    abrirJanelaImpressaoFormatada({
      titulo,
      subtitulo,
      filtros,
      kpis,
      colunas,
      linhas,
      dataHoraEmissao
    });
    return true;
  }

  function abrirJanelaImpressaoFormatada(dados) {
    const { titulo, subtitulo, filtros, kpis, colunas, linhas, dataHoraEmissao } = dados;

    const win = window.open('', '_blank');
    if (!win) {
      alert('Por favor, permita pop-ups para gerar a visualização e salvar o relatório em PDF.');
      return;
    }

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>${titulo} - MOTORPOINT</title>
<style>
  @page {
    size: A4 portrait;
    margin: 12mm 14mm 15mm 14mm;
    @bottom-right {
      content: "Página " counter(page) " de " counter(pages);
      font-size: 8pt;
      color: #64748b;
    }
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    background: #ffffff;
    font-size: 9pt;
    line-height: 1.4;
    padding: 10px;
  }
  .header-box {
    background: #1C2541;
    color: #ffffff;
    padding: 14px 18px;
    border-radius: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 4px solid #E06666;
    margin-bottom: 16px;
  }
  .header-box h1 {
    font-size: 15pt;
    letter-spacing: 1px;
    font-weight: 800;
  }
  .header-box p {
    font-size: 8pt;
    color: #cbd5e1;
    margin-top: 2px;
  }
  .header-right {
    text-align: right;
    font-size: 8pt;
    color: #cbd5e1;
  }
  .report-title-section {
    margin-bottom: 14px;
  }
  .report-title {
    font-size: 13pt;
    font-weight: 700;
    color: #0f172a;
  }
  .report-sub {
    font-size: 8.5pt;
    color: #64748b;
    margin-top: 2px;
  }
  .filters-bar {
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 12px;
    font-size: 8pt;
    margin-bottom: 14px;
  }
  .filters-bar strong {
    color: #334155;
    margin-right: 6px;
  }
  .kpis-container {
    display: flex;
    gap: 10px;
    margin-bottom: 16px;
  }
  .kpi-card {
    flex: 1;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 10px;
  }
  .kpi-label {
    font-size: 7pt;
    text-transform: uppercase;
    color: #64748b;
    font-weight: 600;
  }
  .kpi-value {
    font-size: 11pt;
    font-weight: 700;
    color: #0f172a;
    margin-top: 2px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 8px;
    font-size: 8pt;
  }
  th {
    background: #1C2541;
    color: #ffffff;
    text-align: left;
    padding: 8px 10px;
    font-weight: 600;
    font-size: 8pt;
  }
  td {
    padding: 7px 10px;
    border-bottom: 1px solid #e2e8f0;
    color: #334155;
  }
  tr:nth-child(even) td {
    background: #f8fafc;
  }
  .footer-bar {
    margin-top: 24px;
    padding-top: 8px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    font-size: 7.5pt;
    color: #94a3b8;
  }
  .badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 7pt;
    font-weight: 600;
  }
  @media print {
    body { padding: 0; }
    .no-print { display: none !important; }
  }
  .actions-top {
    margin-bottom: 12px;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .btn-print {
    background: #E06666;
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 9pt;
    cursor: pointer;
  }
</style>
</head>
<body>
  <div class="actions-top no-print">
    <button class="btn-print" onclick="window.print()">Salvar como PDF / Imprimir</button>
  </div>

  <div class="header-box">
    <div>
      <h1>MOTORPOINT</h1>
      <p>CENTRO AUTOMOTIVO & GESTÃO DE OFICINA</p>
    </div>
    <div class="header-right">
      <p><strong>Emissão:</strong> ${dataHoraEmissao}</p>
      <p>Sistema MotorPoint v1.0</p>
    </div>
  </div>

  <div class="report-title-section">
    <div class="report-title">${titulo}</div>
    ${subtitulo ? `<div class="report-sub">${subtitulo}</div>` : ''}
  </div>

  ${filtros && filtros.length ? `
    <div class="filters-bar">
      <strong>Filtros aplicados:</strong> ${filtros.join(' &nbsp;|&nbsp; ')}
    </div>
  ` : ''}

  ${kpis && kpis.length ? `
    <div class="kpis-container">
      ${kpis.map(k => `
        <div class="kpi-card">
          <div class="kpi-label">${k.rotulo}</div>
          <div class="kpi-value">${k.valor}</div>
        </div>
      `).join('')}
    </div>
  ` : ''}

  <table>
    <thead>
      <tr>
        ${colunas.map(c => `<th>${c}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${linhas.length ? linhas.map(row => `
        <tr>
          ${row.map(cell => `<td>${cell != null ? cell : ''}</td>`).join('')}
        </tr>
      `).join('') : `
        <tr><td colspan="${colunas.length}" style="text-align: center; padding: 20px; color: #94a3b8;">Nenhum registro encontrado para os filtros selecionados.</td></tr>
      `}
    </tbody>
  </table>

  <div class="footer-bar">
    <span>MOTORPOINT · Sistema de Gestão de Oficina</span>
    <span>Documento gerado eletronicamente</span>
  </div>

  <script>
    // Sugere abrir a impressão automaticamente após renderizar
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 400);
    });
  <\/script>
</body>
</html>
    `;

    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  window.RelatoriosPdf = {
    exportarRelatorioPDF,
    formatarMoeda,
    formatarDataHoraAtual
  };
})();
