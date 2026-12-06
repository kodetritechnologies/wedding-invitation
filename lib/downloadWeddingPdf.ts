import type { jsPDF } from "jspdf";

async function buildWeddingCardPdf(
  renderUrl: string,
  fileName = "wedding-invitation.pdf"
): Promise<{ pdf: jsPDF; safeName: string }> {
  const [{ toJpeg }, { jsPDF: JsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);
  const res = await fetch(renderUrl, { credentials: "include" });
  if (!res.ok) {
    throw new Error("Failed to load wedding card for PDF export.");
  }
  const html = await res.text();

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-99999px";
  iframe.style.top = "0";
  iframe.style.width = "941px";
  iframe.style.height = "1672px";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Timed out loading card")), 20000);
      iframe.onload = () => {
        clearTimeout(timeout);
        resolve();
      };
      iframe.srcdoc = html;
    });

    const doc = iframe.contentDocument;
    if (!doc || !doc.body) {
      throw new Error("Could not access rendered card document.");
    }

    if (doc.fonts?.ready) {
      await doc.fonts.ready.catch(() => {});
    }
    const imgs = Array.from(doc.querySelectorAll("img"));
    await Promise.all(
      imgs.map(
        (img) =>
          img.complete ||
          new Promise<void>((resImg) => {
            img.onload = () => resImg();
            img.onerror = () => resImg();
          })
      )
    );
    await new Promise((r) => setTimeout(r, 450));

    const cardNodes = Array.from(doc.querySelectorAll<HTMLElement>(".card"));
    const targets = cardNodes.length > 0 ? cardNodes : [doc.body];

    const CARD_W = 941;
    const CARD_H = 1672;
    const pdf = new JsPDF({
      orientation: "portrait",
      unit: "px",
      format: [CARD_W, CARD_H],
      hotfixes: ["px_scaling"],
    });

    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      el.style.width = `${CARD_W}px`;
      el.style.height = `${CARD_H}px`;
      el.style.maxWidth = "none";
      el.style.borderRadius = "0";
      el.style.boxShadow = "none";

      const dataUrl = await toJpeg(el, {
        quality: 0.93,
        pixelRatio: 1.5,
        width: CARD_W,
        height: CARD_H,
        cacheBust: true,
      });

      if (i > 0) {
        pdf.addPage([CARD_W, CARD_H], "portrait");
      }
      pdf.addImage(dataUrl, "JPEG", 0, 0, CARD_W, CARD_H, undefined, "FAST");
    }

    const safeName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    return { pdf, safeName };
  } finally {
    document.body.removeChild(iframe);
  }
}

/**
 * Fetches rendered wedding card HTML from `renderUrl` and downloads a multi-page `.pdf`.
 */
export async function downloadWeddingCardPdf(
  renderUrl: string,
  fileName = "wedding-invitation.pdf"
): Promise<void> {
  const { pdf, safeName } = await buildWeddingCardPdf(renderUrl, fileName);
  pdf.save(safeName);
}

/**
 * Generates the `.pdf` File and shares it via native Web Share API (e.g. WhatsApp on mobile),
 * falling back to downloading the `.pdf` file on desktop browsers.
 */
export async function shareWeddingCardPdf(
  renderUrl: string,
  fileName = "wedding-invitation.pdf",
  title = "Wedding Invitation"
): Promise<void> {
  const { pdf, safeName } = await buildWeddingCardPdf(renderUrl, fileName);
  const blob = pdf.output("blob");
  const file = new File([blob], safeName, { type: "application/pdf" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] }) &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share({
        title,
        text: "🙏 You are cordially invited to our wedding! Please find the invitation PDF attached.",
        files: [file],
      });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      // Fall through to download if share fails
    }
  }

  pdf.save(safeName);
}
