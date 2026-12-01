import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { ContractSignature, ContractSnapshot } from "@meninges/db";
import { formatINR } from "@meninges/db";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const ink = rgb(0.13, 0.13, 0.13);
const muted = rgb(0.42, 0.42, 0.42);
const accent = rgb(0.72, 0.29, 0.1);
const line = rgb(0.86, 0.83, 0.79);

function formatIst(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = String(text ?? "").split("\n");
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function generateContractPdf(input: {
  snapshot: ContractSnapshot;
  status: string;
  signatures: ContractSignature[];
  contentHash: string;
}): Promise<Uint8Array> {
  const { snapshot, status, signatures, contentHash } = input;
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${snapshot.contractNumber} — Services Agreement`);
  pdf.setAuthor(snapshot.provider.legalName || "Meninges Labs");
  pdf.setSubject(snapshot.offer.title);
  pdf.setProducer("Meninges Labs Client Portal");

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  let page: PDFPage = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const newPage = () => {
    page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
  };

  const ensure = (needed: number) => {
    if (y - needed < MARGIN + 28) {
      newPage();
      page.drawText(`${snapshot.contractNumber} · v${snapshot.version}`, {
        x: MARGIN,
        y: PAGE_HEIGHT - 32,
        size: 7,
        font: regular,
        color: muted,
      });
    }
  };

  const text = (
    value: string,
    options: { size?: number; font?: PDFFont; color?: typeof ink; gap?: number; x?: number; width?: number; lineHeight?: number } = {},
  ) => {
    const size = options.size ?? 9.5;
    const font = options.font ?? regular;
    const width = options.width ?? CONTENT_WIDTH;
    const lineHeight = options.lineHeight ?? size * 1.5;
    const lines = wrap(value, font, size, width);
    for (const lineText of lines) {
      ensure(lineHeight);
      page.drawText(lineText, {
        x: options.x ?? MARGIN,
        y,
        size,
        font,
        color: options.color ?? ink,
      });
      y -= lineHeight;
    }
    y -= options.gap ?? 0;
  };

  // Cover
  page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 8, width: PAGE_WIDTH, height: 8, color: accent });
  page.drawText("MENINGES LABS", { x: MARGIN, y: y - 8, size: 9, font: bold, color: accent });
  y -= 42;
  page.drawText("Services Agreement", { x: MARGIN, y, size: 26, font: bold, color: ink });
  y -= 30;
  page.drawText(snapshot.offer.title, { x: MARGIN, y, size: 12, font: regular, color: muted });
  y -= 24;
  page.drawText(`${snapshot.contractNumber}   ·   Version ${snapshot.version}   ·   ${formatIst(snapshot.effectiveDate)}`, {
    x: MARGIN,
    y,
    size: 8,
    font: mono,
    color: muted,
  });
  y -= 34;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_WIDTH - MARGIN, y }, thickness: 0.7, color: line });
  y -= 24;

  const leftX = MARGIN;
  const rightX = MARGIN + CONTENT_WIDTH / 2 + 10;
  const labelSize = 7.5;
  const valueSize = 9;

  const block = (x: number, label: string, lines: string[]) => {
    let blockY = y;
    page.drawText(label.toUpperCase(), { x, y: blockY, size: labelSize, font: bold, color: muted });
    blockY -= 14;
    for (const value of lines.filter(Boolean)) {
      for (const wrapped of wrap(value, regular, valueSize, CONTENT_WIDTH / 2 - 14)) {
        page.drawText(wrapped, { x, y: blockY, size: valueSize, font: regular, color: ink });
        blockY -= 12.5;
      }
    }
    return blockY;
  };

  const leftEnd = block(leftX, "Meninges Labs", [
    snapshot.provider.legalName || "[Legal name not configured]",
    snapshot.provider.address || "[Registered address not configured]",
    snapshot.provider.gstin ? `GSTIN: ${snapshot.provider.gstin}` : "",
    snapshot.provider.supportEmail,
  ]);
  const rightEnd = block(rightX, "Client", [
    snapshot.client.businessName,
    snapshot.client.authorizedName,
    snapshot.client.email,
    `Offer: ${snapshot.offer.reference}`,
  ]);
  y = Math.min(leftEnd, rightEnd) - 14;

  if (status !== "executed") {
    page.drawText("PREVIEW — NOT YET EXECUTED", {
      x: MARGIN,
      y,
      size: 8,
      font: bold,
      color: accent,
    });
    y -= 20;
  }

  const contents = snapshot.clauses.map((clause) => `${clause.number}. ${clause.title}`).join("    ");
  text(contents, { size: 7.5, color: muted, gap: 12, lineHeight: 11 });
  page.drawLine({ start: { x: MARGIN, y: y + 4 }, end: { x: PAGE_WIDTH - MARGIN, y: y + 4 }, thickness: 0.7, color: line });
  y -= 14;

  for (const clause of snapshot.clauses) {
    ensure(42);
    page.drawText(`${clause.number}. ${clause.title}`, { x: MARGIN, y, size: 11, font: bold, color: ink });
    y -= 17;
    for (const paragraph of clause.body) {
      text(paragraph, { size: 9, gap: 4, lineHeight: 13 });
    }
    y -= 8;
  }

  ensure(120);
  y -= 4;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_WIDTH - MARGIN, y }, thickness: 0.7, color: line });
  y -= 22;
  page.drawText("Pricing summary", { x: MARGIN, y, size: 11, font: bold });
  y -= 18;
  const priceRows: Array<[string, number]> = [
    ["Project amount", snapshot.pricing.projectAmountPaise],
    ...(snapshot.pricing.discountPaise ? ([["Discount", -snapshot.pricing.discountPaise]] as Array<[string, number]>) : []),
    [`GST (${snapshot.pricing.taxRatePercent}%)`, snapshot.pricing.taxPaise],
    ["Total contract value", snapshot.pricing.totalPaise],
    [`Advance (${snapshot.pricing.advancePercent}%)`, snapshot.pricing.advancePaise],
    ["Remaining balance", snapshot.pricing.balancePaise],
    ...(snapshot.pricing.monthlyFeePaise ? ([["Monthly service", snapshot.pricing.monthlyFeePaise]] as Array<[string, number]>) : []),
  ];
  for (const [label, value] of priceRows) {
    ensure(16);
    page.drawText(label, { x: MARGIN, y, size: 9, font: regular, color: muted });
    const amount = formatINR(value).replace("₹", "INR ");
    page.drawText(amount, { x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(amount, 9), y, size: 9, font: mono, color: ink });
    y -= 15;
  }

  ensure(150);
  y -= 18;
  page.drawText("Signatures", { x: MARGIN, y, size: 11, font: bold });
  y -= 26;

  const signatureBaseY = y;
  const columnWidth = CONTENT_WIDTH / 2 - 16;
  page.drawText("FOR MENINGES LABS", { x: MARGIN, y: signatureBaseY, size: 7.5, font: bold, color: muted });

  let signatureImageDrawn = false;
  try {
    const imagePath = path.join(process.cwd(), "public", "assets", "meninges-signature.jpeg");
    const bytes = await readFile(imagePath);
    const image = await pdf.embedJpg(bytes);
    const maxWidth = Math.min(150, columnWidth);
    const naturalHeight = (image.height / image.width) * maxWidth;
    // Cap the company signature to a compact strip so a full-size photo
    // never dominates the signature block. Aspect ratio is preserved.
    const targetHeight = Math.min(48, naturalHeight);
    const targetWidth = (image.width / image.height) * targetHeight;
    page.drawImage(image, {
      x: MARGIN,
      y: signatureBaseY - 16 - targetHeight,
      width: targetWidth,
      height: targetHeight,
    });
    signatureImageDrawn = true;
  } catch {
    // The PDF remains valid without the image; the provider signature record is still printed.
  }

  const providerSignature = signatures.find((signature) => signature.signer_role === "provider");
  const clientSignature = signatures.find((signature) => signature.signer_role === "client");
  const providerLineY = signatureBaseY - (signatureImageDrawn ? 72 : 36);
  page.drawLine({ start: { x: MARGIN, y: providerLineY }, end: { x: MARGIN + columnWidth, y: providerLineY }, thickness: 0.7, color: line });
  page.drawText(providerSignature?.signer_name ?? "Authorised Representative", { x: MARGIN, y: providerLineY - 12, size: 8.5, font: bold });
  page.drawText("Authorised representative · Meninges Labs", { x: MARGIN, y: providerLineY - 23, size: 7, font: regular, color: muted });
  if (providerSignature) {
    page.drawText(`Signature image inserted · ${formatIst(providerSignature.signed_at)}`, { x: MARGIN, y: providerLineY - 33, size: 6.5, font: regular, color: muted });
  }

  page.drawText("FOR THE CLIENT", { x: rightX, y: signatureBaseY, size: 7.5, font: bold, color: muted });
  page.drawText(clientSignature?.signer_name ?? snapshot.client.authorizedName, {
    x: rightX,
    y: signatureBaseY - 34,
    size: 16,
    font: italic,
    color: rgb(0.2, 0.2, 0.2),
  });
  page.drawLine({ start: { x: rightX, y: providerLineY }, end: { x: rightX + columnWidth, y: providerLineY }, thickness: 0.7, color: line });
  page.drawText(clientSignature?.signer_name ?? snapshot.client.authorizedName, { x: rightX, y: providerLineY - 12, size: 8.5, font: bold });
  page.drawText("Authorised client representative", { x: rightX, y: providerLineY - 23, size: 7, font: regular, color: muted });
  if (clientSignature) {
    page.drawText(`Electronically signed · ${formatIst(clientSignature.signed_at)} IST`, { x: rightX, y: providerLineY - 33, size: 6.5, font: regular, color: muted });
  }

  y = providerLineY - 48;
  ensure(50);
  page.drawText("Document hash (SHA-256)", { x: MARGIN, y, size: 6.5, font: bold, color: muted });
  y -= 11;
  page.drawText(contentHash, { x: MARGIN, y, size: 6.3, font: mono, color: muted });
  y -= 16;
  page.drawText(`Template ${snapshot.template} v${snapshot.templateVersion} · Generated ${formatIst(snapshot.generatedAt)} · Timezone Asia/Kolkata`, {
    x: MARGIN,
    y,
    size: 6.5,
    font: regular,
    color: muted,
  });

  if (status !== "executed") {
    const pages = pdf.getPages();
    for (const current of pages) {
      current.drawText("PREVIEW", {
        x: 150,
        y: 320,
        size: 90,
        font: bold,
        color: rgb(0.72, 0.29, 0.1),
        opacity: 0.08,
        rotate: degrees(35),
      });
    }
  }

  const pages = pdf.getPages();
  pages.forEach((current, index) => {
    current.drawLine({
      start: { x: MARGIN, y: 34 },
      end: { x: PAGE_WIDTH - MARGIN, y: 34 },
      thickness: 0.5,
      color: line,
    });
    current.drawText(`Meninges Labs · ${snapshot.contractNumber} · v${snapshot.version}`, {
      x: MARGIN,
      y: 22,
      size: 6.5,
      font: regular,
      color: muted,
    });
    const label = `Page ${index + 1} of ${pages.length}`;
    current.drawText(label, {
      x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(label, 6.5),
      y: 22,
      size: 6.5,
      font: regular,
      color: muted,
    });
  });

  return pdf.save();
}
