import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { APP_CONFIG } from "@/config/app";

const BRAND = {
  primary: [0, 105, 192] as [number, number, number],
  primaryDark: [0, 84, 160] as [number, number, number],
  ink: [35, 40, 45] as [number, number, number],
  muted: [94, 98, 102] as [number, number, number],
  line: [210, 216, 222] as [number, number, number],
  headerBg: [0, 105, 192] as [number, number, number],
  zebra: [245, 248, 252] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

export type ReportPdfOptions = {
  title: string;
  subtitle?: string;
  sectionLabel: string;
  matrix: string[][];
  filtersSummary?: string;
};

/**
 * Gera PDF de relatório jurídico com cabeçalho, tabela e rodapé profissionais.
 */
export function toReportPdf(options: ReportPdfOptions): Uint8Array {
  const headers = options.matrix[0] ?? [];
  const body = (options.matrix.slice(1) || []).map((row) =>
    headers.map((_, index) => String(row[index] ?? "—"))
  );

  const columnCount = Math.max(headers.length, 1);
  const orientation = columnCount >= 5 ? "landscape" : "portrait";
  const doc = new jsPDF({
    orientation,
    unit: "pt",
    format: "a4",
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const topBandHeight = 72;

  drawHeaderBand(doc, pageWidth, topBandHeight);
  drawTitleBlock(doc, {
    pageWidth,
    marginX,
    sectionLabel: options.sectionLabel,
    subtitle: options.subtitle,
    filtersSummary: options.filtersSummary,
    recordCount: body.length,
  });

  const tableStartY = options.filtersSummary ? 118 : 104;

  autoTable(doc, {
    startY: tableStartY,
    head: [headers.length ? headers : ["Sem colunas"]],
    body: body.length
      ? body
      : [["Nenhum registro encontrado para os filtros selecionados."]],
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: columnCount >= 7 ? 7.5 : 8.5,
      cellPadding: { top: 5, right: 5, bottom: 5, left: 5 },
      textColor: BRAND.ink,
      lineColor: BRAND.line,
      lineWidth: 0.4,
      overflow: "linebreak",
      valign: "middle",
      minCellHeight: 18,
    },
    headStyles: {
      fillColor: BRAND.headerBg,
      textColor: BRAND.white,
      fontStyle: "bold",
      fontSize: columnCount >= 7 ? 7.5 : 8.5,
      halign: "left",
      valign: "middle",
      cellPadding: { top: 6, right: 5, bottom: 6, left: 5 },
    },
    bodyStyles: {
      fillColor: BRAND.white,
    },
    alternateRowStyles: {
      fillColor: BRAND.zebra,
    },
    columnStyles: buildColumnStyles(headers),
    margin: { left: marginX, right: marginX, top: 48, bottom: 48 },
    tableLineColor: BRAND.line,
    tableLineWidth: 0.4,
    showHead: "everyPage",
    didDrawPage: (data) => {
      // Refaz o cabeçalho nas páginas seguintes
      if (data.pageNumber > 1) {
        drawHeaderBand(doc, pageWidth, 42);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(...BRAND.white);
        doc.text(
          `${APP_CONFIG.name}  ·  ${options.sectionLabel}`,
          marginX,
          26
        );
      }
      drawFooter(doc, {
        pageWidth,
        pageHeight,
        marginX,
        pageNumber: data.pageNumber,
      });
    },
  });

  // Atualiza numeração "página X de Y" agora que o total é conhecido
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    // cobre o texto anterior do rodapé direito
    doc.setFillColor(...BRAND.white);
    doc.rect(pageWidth - marginX - 90, pageHeight - 32, 90, 14, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...BRAND.muted);
    doc.text(
      `Página ${page} de ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 22,
      { align: "right" }
    );
  }

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}

function drawHeaderBand(
  doc: jsPDF,
  pageWidth: number,
  height: number
): void {
  doc.setFillColor(...BRAND.primary);
  doc.rect(0, 0, pageWidth, height, "F");
  doc.setFillColor(...BRAND.primaryDark);
  doc.rect(0, height - 3, pageWidth, 3, "F");
}

function drawTitleBlock(
  doc: jsPDF,
  options: {
    pageWidth: number;
    marginX: number;
    sectionLabel: string;
    subtitle?: string;
    filtersSummary?: string;
    recordCount: number;
  }
): void {
  const { pageWidth, marginX, sectionLabel, subtitle, filtersSummary, recordCount } =
    options;

  doc.setTextColor(...BRAND.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(APP_CONFIG.name, marginX, 28);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Relatório jurídico operacional", marginX, 44);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(sectionLabel, pageWidth - marginX, 28, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const rightMeta = [
    subtitle ?? "",
    `${recordCount} registro${recordCount === 1 ? "" : "s"}`,
  ]
    .filter(Boolean)
    .join("  ·  ");
  doc.text(rightMeta, pageWidth - marginX, 44, { align: "right" });

  if (filtersSummary) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...BRAND.white);
    doc.text(`Filtros: ${filtersSummary}`, marginX, 60);
  }
}

function drawFooter(
  doc: jsPDF,
  options: {
    pageWidth: number;
    pageHeight: number;
    marginX: number;
    pageNumber: number;
  }
): void {
  const { pageWidth, pageHeight, marginX, pageNumber } = options;
  doc.setDrawColor(...BRAND.line);
  doc.setLineWidth(0.6);
  doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...BRAND.muted);
  doc.text(
    `${APP_CONFIG.name} — documento interno · uso restrito`,
    marginX,
    pageHeight - 22
  );
  doc.text(`Página ${pageNumber}`, pageWidth - marginX, pageHeight - 22, {
    align: "right",
  });
}

function buildColumnStyles(headers: string[]): Record<
  number,
  { cellWidth?: "auto" | "wrap" | number; halign?: "left" | "center" | "right" }
> {
  const styles: Record<
    number,
    { cellWidth?: "auto" | "wrap" | number; halign?: "left" | "center" | "right" }
  > = {};

  headers.forEach((header, index) => {
    const normalized = header.toLowerCase();
    if (
      /valor|mensalidade|quantidade|tamanho|amount/i.test(normalized)
    ) {
      styles[index] = { halign: "right" };
    } else if (/status|risco|tipo|visibilidade/i.test(normalized)) {
      styles[index] = { halign: "left" };
    } else if (/n[uú]mero|numero/i.test(normalized)) {
      styles[index] = { cellWidth: 128 };
    } else if (/t[ií]tulo|titulo/i.test(normalized)) {
      styles[index] = { cellWidth: "auto" };
    } else if (/tribunal/i.test(normalized)) {
      styles[index] = { cellWidth: 48 };
    } else if (/[aá]rea|area/i.test(normalized)) {
      styles[index] = { cellWidth: 72 };
    } else if (/risco/i.test(normalized)) {
      styles[index] = { cellWidth: 52 };
    } else if (/status/i.test(normalized)) {
      styles[index] = { cellWidth: 78 };
    } else if (/movimenta/i.test(normalized)) {
      styles[index] = { cellWidth: 88 };
    }
  });

  return styles;
}

/** @deprecated Use toReportPdf */
export function toSimplePdf(options: {
  title: string;
  subtitle?: string;
  matrix: string[][];
}): Uint8Array {
  return toReportPdf({
    title: options.title,
    subtitle: options.subtitle,
    sectionLabel: options.title.replace(/^Legal Cockpit\s*[-—]\s*/i, ""),
    matrix: options.matrix,
  });
}
