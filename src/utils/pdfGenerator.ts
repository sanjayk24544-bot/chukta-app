import { jsPDF } from 'jspdf';
import { Client, Invoice, StudioProfile } from '../types';
import {
  buildUpiLink,
  calculateInvoiceTotals,
  formatFullDate,
} from './formatters';

/** Format INR without the Unicode rupee symbol since Helvetica built-in font doesn't include it */
function pdfCurrency(amount: number, showDecimals = false): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
  return `Rs. ${formatted}`;
}

function safeFilename(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-|-$/g, '');
}

export function downloadInvoicePdf(
  invoice: Invoice,
  client: Client | undefined,
  profile: StudioProfile
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  // Brand top accent line
  doc.setFillColor(151, 51, 17); // #973311 Chukta terracotta
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Header left: Studio details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(151, 51, 17);
  doc.text('TAX INVOICE', margin, y);

  y += 7;
  doc.setFontSize(18);
  doc.setTextColor(27, 28, 26);
  doc.text(profile.studioName, margin, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(87, 66, 60);
  doc.text(profile.address, margin, y);

  y += 5;
  doc.text(`Email: ${profile.email}  |  Phone: ${profile.phone}`, margin, y);

  y += 5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(9);
  doc.text(`GSTIN: ${profile.gstin || 'Unregistered'}`, margin, y);

  // Header right: Invoice meta
  const rightX = pageWidth - margin;
  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(27, 28, 26);
  doc.text(invoice.invoiceNumber, rightX, 27, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(87, 66, 60);
  doc.text(`Issued: ${formatFullDate(invoice.issueDate)}`, rightX, 34, { align: 'right' });
  doc.text(`Due: ${formatFullDate(invoice.dueDate)}`, rightX, 39.5, { align: 'right' });

  // Status text right
  const statusLabel =
    invoice.status === 'paid'
      ? `PAID (${invoice.paidMethod || 'UPI'})`
      : invoice.status === 'overdue'
      ? 'OVERDUE'
      : 'PAYMENT PENDING';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  if (invoice.status === 'paid') {
    doc.setTextColor(29, 106, 81); // #1D6A51 forest green
  } else if (invoice.status === 'overdue') {
    doc.setTextColor(186, 26, 26);
  } else {
    doc.setTextColor(151, 51, 17);
  }
  doc.text(statusLabel, rightX, 45.5, { align: 'right' });

  // Divider
  y = 54;
  doc.setDrawColor(222, 192, 184); // #DEC0B8
  doc.setLineWidth(0.4);
  doc.line(margin, y, rightX, y);

  // Bill To & Total Summary Box
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(139, 113, 106);
  doc.text('BILLED TO', margin, y);

  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.gstRate,
    invoice.gstMode,
    invoice.taxInclusive
  );

  doc.text(invoice.status === 'paid' ? 'AMOUNT RECEIVED' : 'AMOUNT DUE', rightX, y, {
    align: 'right',
  });

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(27, 28, 26);
  doc.text(client?.name || 'Client', margin, y);

  doc.setFont('courier', 'bold');
  doc.setFontSize(17);
  if (invoice.status === 'paid') {
    doc.setTextColor(29, 106, 81);
  } else {
    doc.setTextColor(151, 51, 17);
  }
  doc.text(pdfCurrency(totals.total), rightX, y + 1, { align: 'right' });

  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(87, 66, 60);
  if (client) {
    doc.text(`${client.contactPerson}  |  ${client.city}, ${client.state}`, margin, y);
    y += 5;
    doc.text(`Phone: ${client.phone}  |  ${client.email}`, margin, y);
    if (client.gstin) {
      y += 5;
      doc.setFont('courier', 'normal');
      doc.setFontSize(9);
      doc.text(`GSTIN: ${client.gstin}`, margin, y);
    }
  }

  // Table header
  y += 12;
  doc.setFillColor(246, 243, 240); // #F6F3F0
  doc.rect(margin, y - 5, contentWidth, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(87, 66, 60);
  doc.text('Description', margin + 2, y + 0.5);
  doc.text('HSN/SAC', margin + 96, y + 0.5);
  doc.text('Qty', margin + 122, y + 0.5, { align: 'right' });
  doc.text('Rate', margin + 146, y + 0.5, { align: 'right' });
  doc.text('Amount', rightX - 2, y + 0.5, { align: 'right' });

  y += 10;

  // Table rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(27, 28, 26);

  for (const item of invoice.items) {
    const descLines = doc.splitTextToSize(item.description, 88) as string[];
    const rowHeight = Math.max(8, descLines.length * 5 + 3);

    if (y + rowHeight > 245) {
      doc.addPage();
      y = 22;
    }

    doc.text(descLines, margin + 2, y);
    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(87, 66, 60);
    doc.text(item.hsn || '998314', margin + 96, y);
    doc.text(String(item.quantity), margin + 122, y, { align: 'right' });
    doc.text(pdfCurrency(item.rate), margin + 146, y, { align: 'right' });

    doc.setFont('courier', 'bold');
    doc.setTextColor(27, 28, 26);
    doc.text(pdfCurrency(item.quantity * item.rate), rightX - 2, y, { align: 'right' });

    y += rowHeight;
    doc.setDrawColor(235, 226, 221);
    doc.setLineWidth(0.25);
    doc.line(margin, y - 2, rightX, y - 2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(27, 28, 26);
  }

  // Totals breakdown (right side) & UPI block (left side)
  y += 6;
  const boxTopY = y;

  // Left: UPI Payment Details Box
  const upiLink = buildUpiLink(profile, invoice);
  doc.setFillColor(252, 249, 246);
  doc.setDrawColor(222, 192, 184);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, boxTopY, 86, 30, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(151, 51, 17);
  doc.text('PAY VIA UPI', margin + 4, boxTopY + 7);

  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(27, 28, 26);
  doc.text(profile.upiId, margin + 4, boxTopY + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(87, 66, 60);
  const linkLines = doc.splitTextToSize(`Ref: ${invoice.invoiceNumber}  |  ${upiLink}`, 78) as string[];
  doc.text(linkLines.slice(0, 2), margin + 4, boxTopY + 20.5);

  // Right: Tax totals
  const labelX = pageWidth - margin - 72;
  let ty = boxTopY + 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(87, 66, 60);
  doc.text(
    `Taxable subtotal${invoice.taxInclusive && invoice.gstRate > 0 ? ' (excl. GST)' : ''}`,
    labelX,
    ty
  );
  doc.setFont('courier', 'normal');
  doc.text(pdfCurrency(totals.subtotal, true), rightX - 2, ty, { align: 'right' });

  if (invoice.gstRate > 0 && invoice.gstMode === 'intra') {
    ty += 6.5;
    doc.setFont('helvetica', 'normal');
    doc.text(`CGST (${invoice.gstRate / 2}%)`, labelX, ty);
    doc.setFont('courier', 'normal');
    doc.text(pdfCurrency(totals.cgst, true), rightX - 2, ty, { align: 'right' });

    ty += 6.5;
    doc.setFont('helvetica', 'normal');
    doc.text(`SGST (${invoice.gstRate / 2}%)`, labelX, ty);
    doc.setFont('courier', 'normal');
    doc.text(pdfCurrency(totals.sgst, true), rightX - 2, ty, { align: 'right' });
  } else if (invoice.gstRate > 0 && invoice.gstMode === 'inter') {
    ty += 6.5;
    doc.setFont('helvetica', 'normal');
    doc.text(`IGST (${invoice.gstRate}%)`, labelX, ty);
    doc.setFont('courier', 'normal');
    doc.text(pdfCurrency(totals.igst, true), rightX - 2, ty, { align: 'right' });
  }

  ty += 4;
  doc.setDrawColor(151, 51, 17);
  doc.setLineWidth(0.5);
  doc.line(labelX, ty, rightX, ty);

  ty += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(27, 28, 26);
  doc.text('Grand Total', labelX, ty);
  doc.setFont('courier', 'bold');
  doc.setTextColor(151, 51, 17);
  doc.text(pdfCurrency(totals.total), rightX - 2, ty, { align: 'right' });

  // Notes section
  let footY = Math.max(boxTopY + 40, ty + 14);
  if (invoice.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(139, 113, 106);
    doc.text('NOTES / TERMS', margin, footY);
    footY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(87, 66, 60);
    const noteLines = doc.splitTextToSize(invoice.notes, contentWidth) as string[];
    doc.text(noteLines, margin, footY);
  }

  // Footer
  doc.setDrawColor(222, 192, 184);
  doc.setLineWidth(0.3);
  doc.line(margin, 277, rightX, 277);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(139, 113, 106);
  doc.text(
    `Generated with Chukta  |  ${profile.studioName}`,
    margin,
    282.5
  );
  doc.text('Computer-generated tax invoice', rightX, 282.5, { align: 'right' });

  const fileName = `${safeFilename(invoice.invoiceNumber)}-${safeFilename(client?.name || 'client')}.pdf`;
  doc.save(fileName);
  return fileName;
}
