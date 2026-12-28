import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export const exportAnalyticsPdf = async (
  element,
  fileName,
  {
    orientation = "portrait",
    stackCharts = false,
    singlePage = false,
    title = "",
    subtitle = "",
    batchLabel = "",
  } = {}
) => {
  if (!element) return;

  const pdf = new jsPDF(orientation, "mm", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 10;
  const headerHeight = title ? 18 : 6;
  const footerHeight = 10;
  const contentWidth = pageWidth - marginX * 2;
  const maxContentHeight = pageHeight - headerHeight - footerHeight - 4;

  const sections = element.querySelectorAll(".analytics-card");
  let elementsToCapture = [element];
  if (!singlePage && sections.length > 0) {
    elementsToCapture = [...sections];
  }

  const generatedDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const drawHeader = () => {
    if (!title) return;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(15, 23, 42);
    pdf.text(title, marginX, 9);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(71, 85, 105);
    const metaParts = [subtitle, batchLabel ? `Batch: ${batchLabel}` : "", `Generated: ${generatedDate}`]
      .filter(Boolean)
      .join("  •  ");
    pdf.text(metaParts, marginX, 14);

    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.3);
    pdf.line(marginX, 16.5, pageWidth - marginX, 16.5);
  };

  let cursorY = headerHeight + 2;
  let hasDrawnOnPage = false;
  drawHeader();

  for (let index = 0; index < elementsToCapture.length; index++) {
    const section = elementsToCapture[index];
    const canvas = await html2canvas(section, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      onclone: (clonedDocument) => {
        clonedDocument.querySelectorAll("button").forEach((button) => {
          button.style.display = "none";
        });
        if (stackCharts) {
          clonedDocument.querySelectorAll(".analytics-stats").forEach((stats) => {
            stats.style.flexDirection = "column";
          });
          clonedDocument.querySelectorAll(".chart-container").forEach((chart) => {
            chart.style.width = "100%";
          });
        }
      },
    });

    const ratio = canvas.height / canvas.width;
    let renderWidth = contentWidth;
    let renderHeight = renderWidth * ratio;

    if (renderHeight > maxContentHeight) {
      const shrink = maxContentHeight / renderHeight;
      renderHeight = maxContentHeight;
      renderWidth = renderWidth * shrink;
    }

    if (hasDrawnOnPage && cursorY + renderHeight > pageHeight - footerHeight) {
      pdf.addPage();
      drawHeader();
      cursorY = headerHeight + 2;
      hasDrawnOnPage = false;
    }

    const x = (pageWidth - renderWidth) / 2;
    pdf.addImage(canvas, "PNG", x, cursorY, renderWidth, renderHeight);
    cursorY += renderHeight + 6;
    hasDrawnOnPage = true;
  }

  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 5, { align: "right" });
    pdf.text("VCET CSE Placement Portal", marginX, pageHeight - 5);
  }

  pdf.save(fileName);
};

/**
 * Generates a crisp, print-ready Company Placement Analysis Report PDF using native jsPDF
 * typography/tables and captured chart canvases (no UI-only buttons or clipped DOM text).
 */
export const exportCompanyAnalyticsPdf = async ({
  company,
  stats,
  batchLabel = "",
  chartContainerEl,
  fileName,
}) => {
  if (!company) return;

  const pdf = new jsPDF("portrait", "mm", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const generatedDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const totalRounds = company.rounds || 0;
  const totalStudents = stats?.totalStudents || 0;
  const finalSelections = stats?.rounds?.[totalRounds]?.selected || 0;
  const selectionRate =
    totalStudents > 0 ? `${((finalSelections / totalStudents) * 100).toFixed(1)}%` : "—";

  const drawFooter = (pageNum, totalPages) => {
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.25);
    pdf.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text("VCET — Department of CSE Placement Portal", marginX, pageHeight - 7);
    pdf.text(`Page ${pageNum} of ${totalPages}`, pageWidth - marginX, pageHeight - 7, { align: "right" });
  };

  let y = 14;

  // 1. Report Header
  pdf.setFillColor(30, 58, 138);
  pdf.rect(marginX, y - 4, contentWidth, 1.4, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text("Velammal College of Engineering and Technology", pageWidth / 2, y + 3, { align: "center" });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text("Department of Computer Science and Engineering", pageWidth / 2, y + 8, { align: "center" });

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(37, 99, 235);
  pdf.text("Company Placement Analysis Report", pageWidth / 2, y + 14.5, { align: "center" });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(100, 116, 139);
  const metaLine = [
    batchLabel ? `Batch: ${batchLabel}` : "",
    `Generated: ${generatedDate}`,
  ]
    .filter(Boolean)
    .join("   |   ");
  pdf.text(metaLine, pageWidth / 2, y + 19.5, { align: "center" });

  y += 23;
  pdf.setDrawColor(203, 213, 225);
  pdf.setLineWidth(0.35);
  pdf.line(marginX, y, pageWidth - marginX, y);
  y += 6;

  // 2. Complete Company Information Box
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(15, 23, 42);
  pdf.text(String(company.name || "Company").toUpperCase(), marginX, y);
  y += 5.5;

  const infoRows = [
    ["Position", company.position || "Not Specified"],
    ["Recruitment Type", company.recruitmentType || "On Campus"],
    ["Interview Date", company.interviewDate || "Not Specified"],
    ["CTC (Annual)", company.ctc ? `${company.ctc} LPA` : "Not Specified"],
    ["Job Location", company.jobLocation || "Not Specified"],
  ];

  pdf.setFontSize(8.8);
  const colHalf = contentWidth / 2;
  for (let i = 0; i < infoRows.length; i += 2) {
    const [l1, v1] = infoRows[i];
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(71, 85, 105);
    pdf.text(`${l1}:`, marginX, y);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(15, 23, 42);
    pdf.text(String(v1), marginX + 30, y);

    if (infoRows[i + 1]) {
      const [l2, v2] = infoRows[i + 1];
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(71, 85, 105);
      pdf.text(`${l2}:`, marginX + colHalf, y);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(15, 23, 42);
      pdf.text(String(v2), marginX + colHalf + 26, y);
    }
    y += 5.2;
  }

  if (company.description && String(company.description).trim()) {
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(71, 85, 105);
    pdf.text("Description:", marginX, y);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(30, 41, 59);
    const wrapped = pdf.splitTextToSize(String(company.description).trim(), contentWidth - 24);
    const limited = wrapped.slice(0, 3);
    pdf.text(limited, marginX + 24, y);
    y += limited.length * 4.2 + 1.5;
  }

  y += 3;

  // 3. Summary Statistics (4 Equal Boxes)
  const cards = [
    { label: "Total Students", value: String(totalStudents) },
    { label: "Total Rounds", value: String(totalRounds) },
    { label: "Final Selections", value: String(finalSelections) },
    { label: "Selection Rate", value: selectionRate },
  ];
  const cardGap = 4;
  const cardW = (contentWidth - cardGap * 3) / 4;
  const cardH = 16;

  cards.forEach((c, idx) => {
    const cx = marginX + idx * (cardW + cardGap);
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(203, 213, 225);
    pdf.roundedRect(cx, y, cardW, cardH, 2, 2, "FD");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(100, 116, 139);
    pdf.text(c.label.toUpperCase(), cx + cardW / 2, y + 5.5, { align: "center" });

    pdf.setFontSize(12.5);
    pdf.setTextColor(idx === 2 ? 5 : idx === 3 ? 37 : 15, idx === 2 ? 150 : idx === 3 ? 99 : 23, idx === 2 ? 105 : idx === 3 ? 235 : 42);
    pdf.text(c.value, cx + cardW / 2, y + 12.2, { align: "center" });
  });

  y += cardH + 7;

  // 4. Both Analytics Charts Side-by-Side (captured cleanly from live Chart.js canvases)
  const canvases = chartContainerEl ? [...chartContainerEl.querySelectorAll("canvas")] : [];
  if (canvases.length > 0) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text("Round-wise Performance", marginX, y);
    if (canvases.length > 1) {
      pdf.text("Round-wise Success Rate", marginX + contentWidth / 2 + 2, y);
    }
    y += 3;

    const chartGap = 4;
    const chartW = canvases.length > 1 ? (contentWidth - chartGap) / 2 : contentWidth;
    const chartH = 62;

    canvases.slice(0, 2).forEach((cv, idx) => {
      try {
        const imgData = cv.toDataURL("image/png", 1.0);
        const cx = marginX + idx * (chartW + chartGap);
        pdf.setDrawColor(226, 232, 240);
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(cx, y, chartW, chartH, 2, 2, "FD");
        pdf.addImage(imgData, "PNG", cx + 2, y + 2, chartW - 4, chartH - 4);
      } catch {
        // Ignore single canvas export failure
      }
    });

    y += chartH + 8;
  }

  // 5. Round-wise Summary Table
  if (y + 30 > pageHeight - 16) {
    pdf.addPage();
    y = 18;
  }

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.8);
  pdf.setTextColor(15, 23, 42);
  pdf.text("Round-wise Summary", marginX, y);
  y += 4;

  const colWidths = [contentWidth * 0.28, contentWidth * 0.18, contentWidth * 0.18, contentWidth * 0.18, contentWidth * 0.18];
  const headers = ["Round", "Attended", "Selected", "Rejected", "Success Rate"];
  const rowH = 7.2;

  // Table header
  pdf.setFillColor(241, 245, 249);
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(marginX, y, contentWidth, rowH, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8.2);
  pdf.setTextColor(51, 65, 85);

  let hx = marginX;
  headers.forEach((h, i) => {
    pdf.text(h, i === 0 ? hx + 3 : hx + colWidths[i] / 2, y + 4.8, { align: i === 0 ? "left" : "center" });
    hx += colWidths[i];
  });
  y += rowH;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.3);
  for (let r = 1; r <= totalRounds; r++) {
    if (y + rowH > pageHeight - 16) {
      pdf.addPage();
      y = 18;
    }
    const rd = stats?.rounds?.[r] || {};
    const att = rd.attended || 0;
    const sel = rd.selected || 0;
    const rej = Math.max(0, att - sel);
    const rate = att > 0 ? `${((sel / att) * 100).toFixed(1)}%` : "—";
    const rowVals = [`Round ${r}`, String(att), String(sel), String(rej), rate];

    pdf.setDrawColor(226, 232, 240);
    pdf.rect(marginX, y, contentWidth, rowH, "D");

    let rx = marginX;
    rowVals.forEach((val, i) => {
      pdf.setTextColor(i === 2 ? 21 : i === 3 ? 185 : 30, i === 2 ? 128 : i === 3 ? 28 : 41, i === 2 ? 61 : i === 3 ? 28 : 59);
      pdf.text(val, i === 0 ? rx + 3 : rx + colWidths[i] / 2, y + 4.8, { align: i === 0 ? "left" : "center" });
      rx += colWidths[i];
    });
    y += rowH;
  }

  // Page numbering across all pages
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    drawFooter(p, totalPages);
  }

  pdf.save(fileName);
};
