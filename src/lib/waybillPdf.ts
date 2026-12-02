import {
  computeClosingSummary,
  computeExpenses,
  isEmptyRate,
  rateCalc,
  sortRatesByPrice,
} from './calculations.ts';
import { formatWaybillDateShort } from './format.ts';
import type { ExpensesInput, Rate, Trip } from './types.ts';

const PAGE_W = 595.28;
const PAGE_H = 419.53;
const MARGIN_X = 24;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const RED = '0.78 0.10 0.14';
const INK = '0.10 0.11 0.14';
const WHITE = '1 1 1';

/** Convert top-down Y (pt) to PDF bottom-up Y (pt). */
function yPt(top: number): number {
  return PAGE_H - top;
}

/** Format a number with Indian grouping and 2 decimal places using ASCII only. */
function fmtRs(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(Math.round(n * 100) / 100);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return neg ? `-${formatted}` : formatted;
}

/** Sanitise text for WinAnsi / Helvetica PDF strings. */
function pdfStr(text: string): string {
  const ascii = text
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim();
  return ascii
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/** Approximate width (pt) of an ASCII string in Helvetica / Helvetica-Bold. */
function approxWidth(text: string, fontSize: number, bold = false): number {
  let units = 0;
  for (const ch of text) {
    if (ch === 'i' || ch === 'l' || ch === 'I' || ch === '.' || ch === ',' || ch === ':' || ch === ' ') {
      units += 0.28;
    } else if (ch === 'm' || ch === 'w' || ch === 'M' || ch === 'W') {
      units += 0.78;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.66;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.56;
    } else {
      units += 0.50;
    }
  }
  return units * fontSize * (bold ? 1.04 : 1);
}

/** Clip text so it fits inside `maxWidth` points. */
function fitText(text: string, fontSize: number, maxWidth: number, bold = false): string {
  const clean = text.trim();
  if (approxWidth(clean, fontSize, bold) <= maxWidth) return clean;
  let out = clean;
  while (out.length > 1 && approxWidth(`${out}...`, fontSize, bold) > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

class PdfBuilder {
  private ops: string[] = [];

  strokeColor(rgb: string, width = 0.7): void {
    this.ops.push(`${width.toFixed(2)} w ${rgb} RG`);
  }

  fillColor(rgb: string): void {
    this.ops.push(`${rgb} rg`);
  }

  line(x1: number, top1: number, x2: number, top2: number): void {
    this.ops.push(
      `${x1.toFixed(2)} ${yPt(top1).toFixed(2)} m ${x2.toFixed(2)} ${yPt(top2).toFixed(2)} l S`,
    );
  }

  dottedLine(x1: number, top: number, x2: number): void {
    this.ops.push(
      `q [1.2 1.8] 0 d ${x1.toFixed(2)} ${yPt(top).toFixed(2)} m ${x2.toFixed(2)} ${yPt(top).toFixed(2)} l S Q`,
    );
  }

  rect(x: number, top: number, w: number, h: number, fill = false): void {
    this.ops.push(
      `${x.toFixed(2)} ${yPt(top + h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fill ? 'f' : 'S'}`,
    );
  }

  text(
    str: string,
    x: number,
    top: number,
    size: number,
    opts?: { bold?: boolean; color?: string; align?: 'left' | 'center' | 'right' },
  ): void {
    const bold = opts?.bold ?? false;
    const color = opts?.color ?? INK;
    const align = opts?.align ?? 'left';
    const font = bold ? '/F2' : '/F1';
    const clean = str.trim();
    if (!clean) return;

    let drawX = x;
    const w = approxWidth(clean, size, bold);
    if (align === 'center') drawX = x - w / 2;
    else if (align === 'right') drawX = x - w;

    this.ops.push(
      `BT ${color} rg ${font} ${size.toFixed(1)} Tf 1 0 0 1 ${drawX.toFixed(2)} ${yPt(top).toFixed(2)} Tm (${pdfStr(clean)}) Tj ET`,
    );
  }

  build(): Uint8Array<ArrayBuffer> {
    const stream = this.ops.join('\n');
    const encoder = new TextEncoder();
    const streamBytes = encoder.encode(stream);

    const objects: Uint8Array[] = [
      encoder.encode('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'),
      encoder.encode('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'),
      encoder.encode(
        `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
      ),
      encoder.encode(
        '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
      ),
      encoder.encode(
        '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
      ),
    ];

    const head6 = encoder.encode(
      `6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`,
    );
    const tail6 = encoder.encode('\nendstream\nendobj\n');
    const obj6 = new Uint8Array(head6.length + streamBytes.length + tail6.length);
    obj6.set(head6, 0);
    obj6.set(streamBytes, head6.length);
    obj6.set(tail6, head6.length + streamBytes.length);
    objects.push(obj6);

    const header = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, // %PDF-1.4\n
      0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, // binary comment
    ]);

    const offsets: number[] = [0];
    let total = header.length;
    for (const obj of objects) {
      offsets.push(total);
      total += obj.length;
    }

    const xrefStart = total;
    const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
    for (let i = 1; i < offsets.length; i++) {
      xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    const xrefBytes = encoder.encode(xrefLines.join('') + trailer);

    const out = new Uint8Array(new ArrayBuffer(total + xrefBytes.length));
    let pos = 0;
    out.set(header, pos);
    pos += header.length;
    for (const obj of objects) {
      out.set(obj, pos);
      pos += obj.length;
    }
    out.set(xrefBytes, pos);
    return out;
  }
}

export type WaybillPdfInput = {
  trip: Trip;
  rates: Rate[];
  expenses: ExpensesInput;
};

/** Generate an A5-landscape PDF matching the Joy Maa Travels paper waybill. */
export function buildWaybillPdf({
  trip,
  rates,
  expenses,
}: WaybillPdfInput): Uint8Array<ArrayBuffer> {
  const visibleRates = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const summary = computeClosingSummary(visibleRates);
  const exp = computeExpenses(summary.grandTotal, expenses);
  const dateLabel = formatWaybillDateShort(trip.dateISO, 'en');
  const bagMoneyVal = parseFloat(trip.bagMoney) || 0;

  const pdf = new PdfBuilder();

  // White page background
  pdf.fillColor(WHITE);
  pdf.rect(0, 0, PAGE_W, PAGE_H, true);

  // Header — Left column
  pdf.text("Driver's Name & Licence No.", MARGIN_X, 24, 7.5, {
    color: RED,
    bold: true,
  });
  pdf.strokeColor(RED, 0.55);
  pdf.dottedLine(MARGIN_X, 39, 185);
  const driverText = [
    trip.driverName.trim(),
    trip.driverLicense.trim() ? `(${trip.driverLicense.trim()})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  pdf.text(fitText(driverText || '-', 8, 158), MARGIN_X, 36.5, 8, { color: INK });

  pdf.text('Trip No.', MARGIN_X, 55, 8, { color: RED, bold: true });
  pdf.dottedLine(62, 56, 165);
  pdf.text(expenses.tripNo || '-', 66, 54, 8.5, { color: INK });

  pdf.text('Time Left', MARGIN_X, 74, 8, { color: RED, bold: true });
  pdf.dottedLine(66, 75, 165);

  // Header — Center column
  const centerX = PAGE_W / 2;
  pdf.text('JOY GURU', centerX, 22, 8.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('JOY MAA TRAVELS', centerX, 37, 15, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.fillColor(RED);
  pdf.rect(centerX - 52, 42, 104, 15, true);
  pdf.text('WAY BILL', centerX, 53, 10, {
    color: WHITE,
    bold: true,
    align: 'center',
  });
  pdf.text("Conductor's Name", centerX, 69, 8, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.dottedLine(205, 84, 390);
  pdf.text(fitText(trip.conductorName || '-', 8.5, 180), centerX, 82, 8.5, {
    color: INK,
    align: 'center',
  });

  // Header — Right column
  const rightX = 425;
  pdf.text(fitText(trip.busNo || 'WAY BILL', 10.5, 146, true), rightX, 26, 10.5, {
    color: RED,
    bold: true,
  });

  pdf.text('Bag Money Rs.', rightX, 45, 8, { color: RED, bold: true });
  pdf.dottedLine(488, 46.5, PAGE_W - MARGIN_X);
  pdf.text(fmtRs(bagMoneyVal), PAGE_W - MARGIN_X - 2, 44, 8.5, {
    color: INK,
    align: 'right',
  });

  pdf.text('Date', rightX, 61, 8, { color: RED, bold: true });
  pdf.dottedLine(450, 62.5, PAGE_W - MARGIN_X);
  pdf.text(dateLabel, PAGE_W - MARGIN_X - 2, 60, 8.5, {
    color: INK,
    align: 'right',
  });

  pdf.text('Mobile : 9143164121', rightX, 77, 8, { color: RED, bold: true });

  // Main table geometry (7 columns matching the paper slip)
  const colWidths = [52, 96, 96, 74, 68, 92, 69.28];
  const colX: number[] = [MARGIN_X];
  for (const w of colWidths) colX.push(colX[colX.length - 1] + w);

  const tableTop = 94;
  const headerH = 24;
  const expenseRows: ReadonlyArray<{ label: string; amount: number; alwaysShow?: boolean }> = [
    { label: 'Diesel', amount: exp.diesel },
    { label: 'Mobil', amount: exp.mobil },
    { label: `Driver's Pay (${exp.driverPct}%)`, amount: exp.driverPay, alwaysShow: true },
    { label: `Conductor's Pay (${exp.conductorPct}%)`, amount: exp.conductorPay, alwaysShow: true },
    { label: 'Toll Tax', amount: exp.toll },
    { label: 'Syndicate Fund', amount: exp.syndicate },
    { label: 'Pujo', amount: exp.pujo },
    { label: 'Petty (Starter)', amount: exp.petty },
    { label: 'Late Fine', amount: exp.lateFine },
    { label: 'Tyre Work', amount: exp.tyreWork },
    { label: 'Bata', amount: exp.bata },
    { label: 'Others', amount: exp.others },
  ];

  const rowCount = Math.max(12, visibleRates.length, expenseRows.length);
  const maxBodyH = 196;
  const rowH = Math.min(16, maxBodyH / rowCount);
  const bodyBottom = tableTop + headerH + rowCount * rowH;
  const totalRowH = 20;

  // Outer table box + header separator
  pdf.strokeColor(RED, 0.75);
  pdf.rect(MARGIN_X, tableTop, CONTENT_W, headerH + rowCount * rowH);

  // Column lines (full height down to bodyBottom)
  for (let i = 1; i < colX.length - 1; i++) {
    pdf.line(colX[i], tableTop, colX[i], bodyBottom);
  }

  // Header text
  pdf.text('Rate', (colX[0] + colX[1]) / 2, tableTop + 15, 8, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('No. of Tickets Issued', (colX[1] + colX[2]) / 2, tableTop + 15, 7.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('No. of Tickets Returned', (colX[2] + colX[3]) / 2, tableTop + 15, 7.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('No. of', (colX[3] + colX[4]) / 2, tableTop + 10, 7.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('Tickets Sold', (colX[3] + colX[4]) / 2, tableTop + 19, 7.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('Amount', (colX[4] + colX[5]) / 2, tableTop + 10, 7.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('Rs.    P.', (colX[4] + colX[5]) / 2, tableTop + 19, 7, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('Expenses', (colX[5] + colX[6]) / 2, tableTop + 15, 8, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('Amount', (colX[6] + colX[7]) / 2, tableTop + 10, 7.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text('Rs.    P.', (colX[6] + colX[7]) / 2, tableTop + 19, 7, {
    color: RED,
    bold: true,
    align: 'center',
  });

  // Horizontal row rules + data
  for (let r = 0; r < rowCount; r++) {
    const rowTop = tableTop + headerH + r * rowH;
    pdf.strokeColor(RED, 0.55);
    pdf.line(MARGIN_X, rowTop, colX[7], rowTop);

    const textY = rowTop + rowH * 0.72;
    const rate = visibleRates[r];
    if (rate) {
      const rc = rateCalc(rate);
      const priceLabel =
        typeof rate.price === 'number' ? fmtRs(rate.price) : '-';
      pdf.text(priceLabel, (colX[0] + colX[1]) / 2, textY, 8, {
        color: RED,
        bold: true,
        align: 'center',
      });
      pdf.text(String(rc.issued), (colX[1] + colX[2]) / 2, textY, 8, {
        color: INK,
        align: 'center',
      });
      pdf.text(String(rc.returned), (colX[2] + colX[3]) / 2, textY, 8, {
        color: INK,
        align: 'center',
      });
      pdf.text(String(rc.sold), (colX[3] + colX[4]) / 2, textY, 8, {
        color: INK,
        align: 'center',
      });
      pdf.text(fmtRs(rc.amount), colX[5] - 5, textY, 8, {
        color: INK,
        align: 'right',
      });
    }

    const expItem = expenseRows[r];
    if (expItem) {
      pdf.text(fitText(expItem.label, 7.5, colWidths[5] - 8, true), colX[5] + 4, textY, 7.5, {
        color: RED,
        bold: true,
      });
      if (expItem.amount > 0 || expItem.alwaysShow) {
        pdf.text(fmtRs(expItem.amount), colX[7] - 5, textY, 8, {
          color: INK,
          align: 'right',
        });
      }
    }
  }

  // TOTAL SALE / TOTAL EXPENSES row spanning cols 3..7
  pdf.strokeColor(RED, 0.75);
  pdf.rect(colX[2], bodyBottom, colX[7] - colX[2], totalRowH);
  pdf.line(colX[4], bodyBottom, colX[4], bodyBottom + totalRowH);
  pdf.line(colX[5], bodyBottom, colX[5], bodyBottom + totalRowH);
  pdf.line(colX[6], bodyBottom, colX[6], bodyBottom + totalRowH);

  const totalTextY = bodyBottom + 13.5;
  pdf.text('TOTAL SALE', (colX[2] + colX[4]) / 2, totalTextY, 8.5, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text(fmtRs(summary.grandTotal), colX[5] - 5, totalTextY, 8.5, {
    color: INK,
    bold: true,
    align: 'right',
  });
  pdf.text('TOTAL EXPENSES', (colX[5] + colX[6]) / 2, totalTextY, 8, {
    color: RED,
    bold: true,
    align: 'center',
  });
  pdf.text(fmtRs(exp.totalExpenses), colX[7] - 5, totalTextY, 8.5, {
    color: INK,
    bold: true,
    align: 'right',
  });

  // Bottom-left settlement summary box
  const boxTop = bodyBottom + totalRowH + 14;
  const boxH = 52;
  const boxW = 200;
  pdf.strokeColor(RED, 0.75);
  pdf.rect(MARGIN_X, boxTop, boxW, boxH);

  const summaryItems: ReadonlyArray<{ label: string; value: number; bold?: boolean }> = [
    { label: 'Total Sale', value: summary.grandTotal },
    { label: 'Total Expenses', value: exp.totalExpenses },
    { label: 'Cash in Hand', value: exp.cashInHand, bold: true },
  ];
  summaryItems.forEach((item, idx) => {
    const lineTop = boxTop + 14 + idx * 16;
    pdf.text(item.label, MARGIN_X + 8, lineTop, 8.5, {
      color: RED,
      bold: true,
    });
    pdf.text(':', MARGIN_X + 78, lineTop, 8.5, { color: RED, bold: true });
    pdf.dottedLine(MARGIN_X + 86, lineTop + 2.5, MARGIN_X + boxW - 8);
    pdf.text(`Rs. ${fmtRs(item.value)}`, MARGIN_X + boxW - 10, lineTop, 8.5, {
      color: INK,
      bold: Boolean(item.bold),
      align: 'right',
    });
  });

  // Bottom-right Signature
  pdf.strokeColor(RED, 0.55);
  pdf.dottedLine(445, boxTop + 34, PAGE_W - MARGIN_X);
  pdf.text('Signature', 508, boxTop + 47, 8.5, {
    color: RED,
    bold: true,
    align: 'center',
  });

  return pdf.build();
}
