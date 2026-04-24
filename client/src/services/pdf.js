import jsPDF from 'jspdf';

const GRADE_LABEL = {
  A: 'Compatible',
  B: 'Conditional',
  C: 'Incompatible',
  UNKNOWN: 'No Data',
};

const INSTITUTION =
  process.env.REACT_APP_INSTITUTION_NAME || 'Clinical Pharmacy Lab';

export function exportReportPdf({ manifold, result, flushData, temperature }) {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  let y = margin;

  const ensureSpace = (needed) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const hr = () => {
    ensureSpace(12);
    doc.setDrawColor(180);
    doc.line(margin, y, pageWidth - margin, y);
    y += 12;
  };

  // ---------- Header ----------
  doc.setFillColor(11, 18, 34);
  doc.rect(0, 0, pageWidth, 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('STABILITAS Compatibility Report', margin, 30);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(INSTITUTION, margin, 48);
  doc.text(new Date().toLocaleString(), pageWidth - margin, 48, { align: 'right' });
  y = 88;

  doc.setTextColor(30, 30, 30);

  // ---------- Queried drugs ----------
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Queried Drugs', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  if (temperature != null) {
    doc.text(`Study temperature: ${temperature} \u00B0C`, margin, y);
    y += 14;
  }
  manifold.forEach((d, i) => {
    ensureSpace(14);
    const vesicant = d.is_vesicant ? ' [VESICANT]' : '';
    doc.text(
      `${i + 1}. ${d.name} - ${d.concentration} mg/mL in ${d.diluent}${vesicant}`,
      margin,
      y
    );
    y += 14;
  });
  y += 8;
  hr();

  // ---------- Overall grade ----------
  if (result?.overall) {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Overall Result', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      `Grade ${result.overall} - ${result.overallLabel || GRADE_LABEL[result.overall]}`,
      margin,
      y
    );
    y += 14;
    if (result.hasConcentrationAlerts) {
      doc.setTextColor(153, 76, 0);
      doc.text(
        '! One or more pairs have concentrations outside the studied range.',
        margin,
        y
      );
      doc.setTextColor(30, 30, 30);
      y += 14;
    }
    y += 6;
    hr();
  }

  // ---------- Matrix (text table) ----------
  if (result?.pairs?.length) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Compatibility Matrix', margin, y);
    y += 18;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const cols = ['Drug A', 'Drug B', 'Grade', 'Diluent', 'Conc. Alert'];
    const widths = [140, 140, 60, 60, 80];
    let x = margin;
    cols.forEach((c, i) => {
      doc.text(c, x, y);
      x += widths[i];
    });
    y += 12;
    doc.setDrawColor(100);
    doc.line(margin, y - 8, pageWidth - margin, y - 8);

    doc.setFont('helvetica', 'normal');
    result.pairs.forEach((p) => {
      ensureSpace(14);
      x = margin;
      const cells = [
        p.drugA,
        p.drugB,
        `${p.grade} (${p.gradeLabel})`,
        p.studiedDiluent || '-',
        p.concentrationAlert ? 'YES' : 'no',
      ];
      cells.forEach((val, i) => {
        const wrapped = doc.splitTextToSize(String(val), widths[i] - 4);
        doc.text(wrapped[0] || '', x, y);
        x += widths[i];
      });
      y += 12;
    });
    y += 8;
    hr();

    // Pair details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    ensureSpace(18);
    doc.text('Pair Details', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    result.pairs.forEach((p) => {
      ensureSpace(40);
      doc.setFont('helvetica', 'bold');
      doc.text(`${p.drugA} <-> ${p.drugB}`, margin, y);
      y += 12;
      doc.setFont('helvetica', 'normal');
      const lines = [
        `Grade: ${p.grade} (${p.gradeLabel})`,
        p.source ? `Source: ${p.source}` : null,
        p.studiedDiluent ? `Studied diluent: ${p.studiedDiluent}` : null,
        p.studiedTempC != null ? `Study temp: ${p.studiedTempC} \u00B0C` : null,
        p.studiedHours != null ? `Observation: ${p.studiedHours} h` : null,
        p.notes ? `Notes: ${p.notes}` : null,
      ].filter(Boolean);
      lines.forEach((line) => {
        const wrapped = doc.splitTextToSize(line, pageWidth - margin * 2);
        wrapped.forEach((w) => {
          ensureSpace(11);
          doc.text(w, margin, y);
          y += 11;
        });
      });
      y += 6;
    });
    hr();
  }

  // ---------- Flush protocol ----------
  if (flushData?.sequence?.length) {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Flush Sequencing Protocol', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    if (flushData.order?.length) {
      const orderStr = `Order: ${flushData.order.join(' -> ')}`;
      doc.splitTextToSize(orderStr, pageWidth - margin * 2).forEach((line) => {
        ensureSpace(12);
        doc.text(line, margin, y);
        y += 12;
      });
      y += 4;
    }
    flushData.sequence.forEach((step) => {
      ensureSpace(18);
      const head =
        step.action === 'flush'
          ? `${step.position}. FLUSH - ${step.flushSolution || ''} ${step.volume_mL || ''} mL`
          : `${step.position}. INFUSE - ${step.drug}`;
      doc.setFont('helvetica', 'bold');
      doc.text(head.trim(), margin, y);
      y += 12;
      doc.setFont('helvetica', 'normal');
      if (step.rationale) {
        doc.splitTextToSize(step.rationale, pageWidth - margin * 2 - 12).forEach((line) => {
          ensureSpace(11);
          doc.text(line, margin + 12, y);
          y += 11;
        });
      }
      y += 4;
    });
    hr();
  }

  // ---------- Disclaimer ----------
  ensureSpace(40);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  const disclaimer =
    'Clinical reference only - verify with primary literature (Trissel\'s, King Guide) before patient administration.';
  doc.splitTextToSize(disclaimer, pageWidth - margin * 2).forEach((line) => {
    ensureSpace(11);
    doc.text(line, margin, y);
    y += 11;
  });

  // ---------- Page numbers ----------
  const total = doc.internal.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`Page ${i} of ${total}`, pageWidth / 2, pageHeight - 20, {
      align: 'center',
    });
  }

  const filename = `stabilitas-report-${new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .slice(0, 19)}.pdf`;
  doc.save(filename);
}
