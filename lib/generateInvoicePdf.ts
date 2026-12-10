"use client";

import { jsPDF } from "jspdf";

export interface InvoiceOrderInput {
  _id: string;
  orderNumber?: string;
  orderId?: string;
  templateSlug?: string;
  templateTitle?: string;
  format?: string;
  amount: number;
  currency?: string;
  status: string;
  createdAt: string;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  payment?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  };
}

export interface InvoiceCompanyInfo {
  siteName?: string;
  logoUrl?: string;
  email?: string;
  phone?: string;
  address?: string;
}

async function loadImageAsDataUrl(url: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 300;
    canvas.height = img.naturalHeight || 100;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return {
      dataUrl: canvas.toDataURL("image/png"),
      width: canvas.width,
      height: canvas.height,
    };
  } catch {
    return null;
  }
}

function formatMoney(amount: number): string {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function downloadOrderInvoicePdf(
  order: InvoiceOrderInput,
  company: InvoiceCompanyInfo = {}
): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 16;
  const contentW = pageW - margin * 2;

  const brandName = company.siteName || "Mangal Patrika";
  const brandEmail = company.email || "support@mangalpatrika.com";
  const brandPhone = company.phone || "";
  const brandAddress = company.address || "Indore, Madhya Pradesh, India";
  const logoSrc = company.logoUrl || "/uploads/templates/header-logo.webp";

  const invoiceNo =
    order.orderNumber ||
    order.orderId ||
    order.payment?.razorpayOrderId ||
    order._id.slice(-8).toUpperCase();

  const invoiceDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // Top Royal Maroon & Gold Accent Bar
  doc.setFillColor(107, 13, 20); // #6B0D14
  doc.rect(0, 0, pageW, 6, "F");
  doc.setFillColor(214, 166, 75); // #D6A64B
  doc.rect(0, 6, pageW, 1.4, "F");

  let y = 16;

  // Company Logo + Info (Left)
  const logoImg = await loadImageAsDataUrl(logoSrc);
  let leftTextY = y;
  if (logoImg) {
    const targetH = 14;
    const targetW = Math.min(48, (logoImg.width / logoImg.height) * targetH);
    doc.addImage(logoImg.dataUrl, "PNG", margin, y, targetW, targetH);
    leftTextY = y + targetH + 4;
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(107, 13, 20);
    doc.text(brandName, margin, y + 7);
    leftTextY = y + 12;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(40, 35, 34);
  doc.text(brandName, margin, leftTextY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 95, 92);
  const addrLines = doc.splitTextToSize(brandAddress, 85);
  doc.text(addrLines, margin, leftTextY + 4.5);
  let contactLineY = leftTextY + 4.5 + addrLines.length * 4;
  if (brandEmail) {
    doc.text(`Email: ${brandEmail}`, margin, contactLineY);
    contactLineY += 4;
  }
  if (brandPhone) {
    doc.text(`Phone: ${brandPhone}`, margin, contactLineY);
    contactLineY += 4;
  }

  // Right Header: INVOICE Title & Metadata
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(107, 13, 20);
  doc.text("INVOICE", pageW - margin, y + 7, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 85, 82);
  doc.text(`Invoice No: #${invoiceNo}`, pageW - margin, y + 14, { align: "right" });
  doc.text(`Date: ${invoiceDate}`, pageW - margin, y + 19, { align: "right" });

  const isPaid =
    order.status === "paid" || order.status === "completed" || order.status === "captured";
  const statusLabel = isPaid ? "PAID" : String(order.status || "PENDING").toUpperCase();
  const badgeW = 24;
  const badgeH = 6.5;
  const badgeX = pageW - margin - badgeW;
  const badgeY = y + 23;

  if (isPaid) {
    doc.setFillColor(236, 253, 245); // emerald-50
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(4, 120, 87);
  } else {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(252, 211, 77);
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9);
  }
  doc.text(statusLabel, badgeX + badgeW / 2, badgeY + 4.4, { align: "center" });

  y = Math.max(contactLineY, badgeY + badgeH) + 8;

  // Divider
  doc.setDrawColor(234, 219, 206);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // 2-Column Info Box: BILLED TO & PAYMENT DETAILS
  const boxH = 34;
  doc.setFillColor(250, 246, 238); // #FAF6EE
  doc.setDrawColor(234, 219, 206);
  doc.roundedRect(margin, y, contentW, boxH, 3, 3, "FD");

  const col1X = margin + 5;
  const col2X = margin + contentW / 2 + 4;

  // Left: Billed To
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(107, 13, 20);
  doc.text("BILLED TO", col1X, y + 7);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text(order.customer?.name || "Valued Customer", col1X, y + 13.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(87, 83, 78);
  if (order.customer?.email) {
    doc.text(order.customer.email, col1X, y + 19);
  }
  if (order.customer?.phone) {
    doc.text(`Phone: ${order.customer.phone}`, col1X, y + 24.5);
  }

  // Vertical divider inside box
  doc.setDrawColor(234, 219, 206);
  doc.line(margin + contentW / 2, y + 4, margin + contentW / 2, y + boxH - 4);

  // Right: Payment Details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(107, 13, 20);
  doc.text("PAYMENT DETAILS", col2X, y + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(87, 83, 78);
  doc.text("Method: Razorpay Online", col2X, y + 13.5);
  if (order.payment?.razorpayPaymentId) {
    doc.text(`Payment ID: ${order.payment.razorpayPaymentId}`, col2X, y + 19);
  }
  if (order.payment?.razorpayOrderId) {
    doc.text(`Gateway Order: ${order.payment.razorpayOrderId}`, col2X, y + 24.5);
  }
  doc.text(`Currency: ${(order.currency || "INR").toUpperCase()}`, col2X, y + 30);

  y += boxH + 12;

  // Itemized Table Header
  const tableHeaderH = 11;
  doc.setFillColor(107, 13, 20);
  doc.roundedRect(margin, y, contentW, tableHeaderH, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 248, 234);

  const cNum = margin + 4;
  const cDesc = margin + 14;
  const cFmt = margin + 108;
  const cQty = margin + 134;
  const cRate = margin + 152;
  const cAmt = pageW - margin - 4;

  doc.text("#", cNum, y + 7);
  doc.text("ITEM DESCRIPTION", cDesc, y + 7);
  doc.text("TYPE", cFmt, y + 7);
  doc.text("QTY", cQty, y + 7);
  doc.text("UNIT PRICE", cRate, y + 7);
  doc.text("TOTAL", cAmt, y + 7, { align: "right" });

  y += tableHeaderH;

  // Itemized Table Body (clean single line item)
  const itemTitle =
    order.templateTitle || order.templateSlug || "Digital Wedding Invitation Template";
  const titleLines = doc.splitTextToSize(itemTitle, 88);
  const tableBodyH = Math.max(36, titleLines.length * 4.6 + 20);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(234, 219, 206);
  doc.rect(margin, y, contentW, tableBodyH, "FD");

  // Row 1: Purchased Template
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(68, 64, 60);
  doc.text("1", cNum, y + 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text(titleLines, cDesc, y + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110, 104, 100);
  doc.text(
    "Digital Wedding Invitation Template",
    cDesc,
    y + 10 + titleLines.length * 4.6
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(107, 13, 20);
  doc.text((order.format || "website").toUpperCase(), cFmt, y + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(68, 64, 60);
  doc.text("1", cQty + 2, y + 10);
  doc.text(formatMoney(order.amount), cRate, y + 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(28, 25, 23);
  doc.text(formatMoney(order.amount), cAmt, y + 10, { align: "right" });

  y += tableBodyH + 14;

  // Right-Aligned Totals Summary
  const totalsW = 78;
  const totalsX = pageW - margin - totalsW;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(87, 83, 78);
  doc.text("Subtotal", totalsX, y + 5);
  doc.text(formatMoney(order.amount), pageW - margin, y + 5, { align: "right" });

  doc.setDrawColor(234, 219, 206);
  doc.line(totalsX, y + 9, pageW - margin, y + 9);

  doc.setFillColor(107, 13, 20);
  doc.roundedRect(totalsX - 2, y + 13, totalsW + 2, 12, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 243, 218);
  doc.text("Total Paid", totalsX + 2, y + 20.8);
  doc.text(formatMoney(order.amount), pageW - margin - 2, y + 20.8, { align: "right" });

  y += 38;

  // Notes & Authorized Signatory (anchored cleanly in lower A4 area)
  const termsY = Math.max(y, pageH - 58);
  doc.setDrawColor(234, 219, 206);
  doc.line(margin, termsY, pageW - margin, termsY);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(107, 13, 20);
  doc.text("NOTE", margin, termsY + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 92);
  const termsText = doc.splitTextToSize(
    "This invoice confirms your digital template purchase. For any billing assistance, please contact support with your Invoice No.",
    110
  );
  doc.text(termsText, margin, termsY + 12.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(40, 35, 34);
  doc.text(`For ${brandName}`, pageW - margin, termsY + 11, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text("Authorized Digital Receipt", pageW - margin, termsY + 16.5, { align: "right" });

  // Footer
  const footerY = pageH - 28;
  doc.setDrawColor(214, 166, 75);
  doc.setLineWidth(0.35);
  doc.line(margin, footerY, pageW - margin, footerY);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(107, 13, 20);
  doc.text(`Thank you for choosing ${brandName}!`, pageW / 2, footerY + 7, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text(
    "This is a computer-generated official payment receipt and does not require a physical signature.",
    pageW / 2,
    footerY + 12.5,
    { align: "center" }
  );

  // Bottom Gold & Maroon Bar
  doc.setFillColor(214, 166, 75);
  doc.rect(0, pageH - 5.4, pageW, 1.4, "F");
  doc.setFillColor(107, 13, 20);
  doc.rect(0, pageH - 4, pageW, 4, "F");

  doc.save(`invoice-${invoiceNo}.pdf`);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function printOrderInvoice(
  order: InvoiceOrderInput,
  company: InvoiceCompanyInfo = {}
): void {
  if (typeof window === "undefined") return;

  const brandName = company.siteName || "Mangal Patrika";
  const brandEmail = company.email || "support@mangalpatrika.com";
  const brandPhone = company.phone || "";
  const brandAddress = company.address || "Indore, Madhya Pradesh, India";
  const rawLogo = company.logoUrl || "/uploads/templates/header-logo.webp";
  const logoSrc = /^https?:\/\//i.test(rawLogo)
    ? rawLogo
    : `${window.location.origin}${rawLogo.startsWith("/") ? rawLogo : `/${rawLogo}`}`;

  const invoiceNo =
    order.orderNumber ||
    order.orderId ||
    order.payment?.razorpayOrderId ||
    order._id.slice(-8).toUpperCase();

  const invoiceDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const isPaid =
    order.status === "paid" || order.status === "completed" || order.status === "captured";
  const statusLabel = isPaid ? "PAID" : String(order.status || "PENDING").toUpperCase();
  const itemTitle =
    order.templateTitle || order.templateSlug || "Digital Wedding Invitation Template";
  const formattedAmt = formatMoney(order.amount);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice #${escapeHtml(invoiceNo)} - ${escapeHtml(brandName)}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #1c1917;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      background: #ffffff;
    }
    .top-bar { height: 6mm; background: #6B0D14; }
    .gold-bar { height: 1.4mm; background: #D6A64B; }
    .content { padding: 10mm 16mm 12mm; flex: 1; display: flex; flex-direction: column; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12mm; }
    .logo { height: 14mm; width: auto; object-fit: contain; margin-bottom: 3mm; display: block; }
    .brand-name { font-size: 10pt; font-weight: 700; color: #282322; margin-bottom: 1.5mm; }
    .brand-meta { font-size: 8.5pt; color: #645f5c; line-height: 1.45; max-width: 85mm; }
    .invoice-right { text-align: right; }
    .invoice-title { font-size: 22pt; font-weight: 700; color: #6B0D14; letter-spacing: 0.5px; }
    .invoice-meta { font-size: 9pt; color: #5a5552; margin-top: 2mm; line-height: 1.55; }
    .status-badge {
      display: inline-block;
      margin-top: 3mm;
      padding: 1.2mm 4.5mm;
      border-radius: 2mm;
      font-size: 8pt;
      font-weight: 700;
      ${
        isPaid
          ? "background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;"
          : "background: #fef3c7; color: #b45309; border: 1px solid #fcd34d;"
      }
    }
    .divider { border: 0; border-top: 0.4mm solid #eadbce; margin: 7mm 0; }
    .info-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: #FAF6EE;
      border: 0.35mm solid #eadbce;
      border-radius: 3mm;
      padding: 5mm;
      gap: 6mm;
      margin-bottom: 10mm;
    }
    .info-col-right { border-left: 0.35mm solid #eadbce; padding-left: 6mm; }
    .box-label { font-size: 8pt; font-weight: 700; color: #6B0D14; letter-spacing: 0.4px; margin-bottom: 2.5mm; }
    .cust-name { font-size: 10pt; font-weight: 700; color: #1c1917; margin-bottom: 1.5mm; }
    .box-text { font-size: 8.5pt; color: #57534e; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; }
    thead tr { background: #6B0D14; color: #FFF8EA; }
    th {
      text-align: left;
      font-size: 8.5pt;
      font-weight: 700;
      padding: 3mm 3.5mm;
    }
    th.right, td.right { text-align: right; }
    tbody td {
      border-bottom: 0.35mm solid #eadbce;
      border-left: 0.35mm solid #eadbce;
      border-right: 0.35mm solid #eadbce;
      padding: 5mm 3.5mm 9mm;
      vertical-align: top;
      font-size: 9pt;
      color: #44403c;
    }
    tbody td:not(:first-child) { border-left: none; }
    tbody td:not(:last-child) { border-right: none; }
    .item-title { font-size: 10pt; font-weight: 700; color: #1c1917; margin-bottom: 1.2mm; }
    .item-sub { font-size: 8.5pt; color: #6e6864; }
    .item-type { font-size: 8.5pt; font-weight: 700; color: #6B0D14; }
    .totals-wrap { display: flex; justify-content: flex-end; margin-top: 10mm; }
    .totals { width: 78mm; }
    .subtotal-row {
      display: flex;
      justify-content: space-between;
      font-size: 9.5pt;
      color: #57534e;
      padding-bottom: 2.5mm;
      border-bottom: 0.35mm solid #eadbce;
      margin-bottom: 3mm;
    }
    .total-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #6B0D14;
      color: #FFF3DA;
      font-size: 11pt;
      font-weight: 700;
      padding: 3mm 4mm;
      border-radius: 2mm;
    }
    .lower-section { margin-top: auto; padding-top: 10mm; }
    .note-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10mm;
      border-top: 0.35mm solid #eadbce;
      padding-top: 5mm;
      margin-bottom: 8mm;
    }
    .note-box { max-width: 110mm; }
    .note-title { font-size: 8.5pt; font-weight: 700; color: #6B0D14; margin-bottom: 1.5mm; }
    .note-text { font-size: 8pt; color: #645f5c; line-height: 1.5; }
    .sign-box { text-align: right; }
    .sign-brand { font-size: 9pt; font-weight: 700; color: #282322; }
    .sign-sub { font-size: 8pt; color: #78716c; margin-top: 1.5mm; }
    .footer-note {
      border-top: 0.35mm solid #D6A64B;
      padding-top: 4mm;
      text-align: center;
    }
    .footer-thanks { font-size: 9.5pt; font-weight: 700; color: #6B0D14; margin-bottom: 1.5mm; }
    .footer-legal { font-size: 8pt; color: #78716c; }
    .bottom-gold { height: 1.4mm; background: #D6A64B; }
    .bottom-maroon { height: 4mm; background: #6B0D14; }
  </style>
</head>
<body>
  <div class="page">
    <div>
      <div class="top-bar"></div>
      <div class="gold-bar"></div>
    </div>
    <div class="content">
      <div class="header">
        <div>
          <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(brandName)}" class="logo" />
          <div class="brand-name">${escapeHtml(brandName)}</div>
          <div class="brand-meta">
            <div>${escapeHtml(brandAddress)}</div>
            ${brandEmail ? `<div>Email: ${escapeHtml(brandEmail)}</div>` : ""}
            ${brandPhone ? `<div>Phone: ${escapeHtml(brandPhone)}</div>` : ""}
          </div>
        </div>
        <div class="invoice-right">
          <div class="invoice-title">INVOICE</div>
          <div class="invoice-meta">
            <div>Invoice No: #${escapeHtml(invoiceNo)}</div>
            <div>Date: ${escapeHtml(invoiceDate)}</div>
          </div>
          <span class="status-badge">${escapeHtml(statusLabel)}</span>
        </div>
      </div>

      <hr class="divider" />

      <div class="info-box">
        <div>
          <div class="box-label">BILLED TO</div>
          <div class="cust-name">${escapeHtml(order.customer?.name || "Valued Customer")}</div>
          <div class="box-text">
            ${order.customer?.email ? `<div>${escapeHtml(order.customer.email)}</div>` : ""}
            ${order.customer?.phone ? `<div>Phone: ${escapeHtml(order.customer.phone)}</div>` : ""}
          </div>
        </div>
        <div class="info-col-right">
          <div class="box-label">PAYMENT DETAILS</div>
          <div class="box-text">
            <div>Method: Razorpay Online</div>
            ${order.payment?.razorpayPaymentId ? `<div>Payment ID: ${escapeHtml(order.payment.razorpayPaymentId)}</div>` : ""}
            ${order.payment?.razorpayOrderId ? `<div>Gateway Order: ${escapeHtml(order.payment.razorpayOrderId)}</div>` : ""}
            <div>Currency: ${escapeHtml((order.currency || "INR").toUpperCase())}</div>
          </div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 10mm;">#</th>
            <th>ITEM DESCRIPTION</th>
            <th style="width: 26mm;">TYPE</th>
            <th style="width: 16mm;">QTY</th>
            <th style="width: 28mm;">UNIT PRICE</th>
            <th class="right" style="width: 30mm;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>
              <div class="item-title">${escapeHtml(itemTitle)}</div>
              <div class="item-sub">Digital Wedding Invitation Template</div>
            </td>
            <td class="item-type">${escapeHtml((order.format || "website").toUpperCase())}</td>
            <td>1</td>
            <td>${escapeHtml(formattedAmt)}</td>
            <td class="right" style="font-weight:700;color:#1c1917;">${escapeHtml(formattedAmt)}</td>
          </tr>
        </tbody>
      </table>

      <div class="totals-wrap">
        <div class="totals">
          <div class="subtotal-row">
            <span>Subtotal</span>
            <span>${escapeHtml(formattedAmt)}</span>
          </div>
          <div class="total-bar">
            <span>Total Paid</span>
            <span>${escapeHtml(formattedAmt)}</span>
          </div>
        </div>
      </div>

      <div class="lower-section">
        <div class="note-row">
          <div class="note-box">
            <div class="note-title">NOTE</div>
            <div class="note-text">
              This invoice confirms your digital template purchase. For any billing assistance, please contact support with your Invoice No.
            </div>
          </div>
          <div class="sign-box">
            <div class="sign-brand">For ${escapeHtml(brandName)}</div>
            <div class="sign-sub">Authorized Digital Receipt</div>
          </div>
        </div>

        <div class="footer-note">
          <div class="footer-thanks">Thank you for choosing ${escapeHtml(brandName)}!</div>
          <div class="footer-legal">
            This is a computer-generated official payment receipt and does not require a physical signature.
          </div>
        </div>
      </div>
    </div>
    <div>
      <div class="bottom-gold"></div>
      <div class="bottom-maroon"></div>
    </div>
  </div>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const printWin = window.open("", "_blank", "width=900,height=1050");
  if (!printWin) {
    window.print();
    return;
  }
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
}
