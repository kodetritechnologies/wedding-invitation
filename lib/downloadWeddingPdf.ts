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

    // Remove or inline cross-origin stylesheets (e.g. Google Fonts) so html-to-image
    // does not throw SecurityError / DOMException when reading sheet.cssRules.
    const extLinks = Array.from(
      doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href^="http"]')
    );
    await Promise.all(
      extLinks.map(async (link) => {
        try {
          const url = new URL(link.href, window.location.href);
          if (url.origin !== window.location.origin) {
            try {
              const cssRes = await fetch(link.href);
              if (cssRes.ok) {
                const cssText = await cssRes.text();
                const styleEl = doc.createElement("style");
                styleEl.textContent = cssText;
                link.parentNode?.insertBefore(styleEl, link);
              }
            } catch {
              // Ignore fetch failure; fonts are already loaded in doc.fonts
            }
            link.remove();
          }
        } catch {
          link.remove();
        }
      })
    );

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

    const cardNodes = Array.from(
      doc.querySelectorAll<HTMLElement>(".card, section.s, #mangal-shagun-section")
    );
    const targets = cardNodes.length > 0 ? cardNodes : [doc.body];

    const CARD_W = 941;
    const CARD_H = 1672;
    const pdf = new JsPDF({
      orientation: "portrait",
      unit: "px",
      format: [CARD_W, CARD_H],
      hotfixes: ["px_scaling"],
    });

    const templateCards = targets.filter((t) => t.id !== "mangal-shagun-section");
    const refCard = templateCards.length > 0 ? templateCards[templateCards.length - 1] : null;
    const refStyle = refCard ? iframe.contentWindow?.getComputedStyle(refCard) : null;

    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      if (el.id === "mangal-shagun-section") {
        el.style.margin = "0";
        el.style.padding = "72px 64px";
        el.style.boxSizing = "border-box";
        el.style.display = "flex";
        el.style.flexDirection = "column";
        el.style.justifyContent = "center";
        el.style.alignItems = "center";
        el.style.backgroundColor =
          refStyle?.backgroundColor && refStyle.backgroundColor !== "rgba(0, 0, 0, 0)"
            ? refStyle.backgroundColor
            : "#fdfaf4";
        if (refStyle?.backgroundImage && refStyle.backgroundImage !== "none") {
          el.style.backgroundImage = refStyle.backgroundImage;
          el.style.backgroundSize = refStyle.backgroundSize || "100% 100%";
          el.style.backgroundPosition = refStyle.backgroundPosition || "center";
          el.style.backgroundRepeat = refStyle.backgroundRepeat || "no-repeat";
        }
        if (refStyle?.fontFamily) {
          el.style.fontFamily = refStyle.fontFamily;
        }
        if (refStyle?.color) {
          el.style.color = refStyle.color;
        }
        const innerCard = el.firstElementChild as HTMLElement | null;
        if (innerCard) {
          innerCard.style.background = "rgba(255, 252, 246, 0.9)";
          innerCard.style.border = "1.5px solid rgba(184, 146, 58, 0.55)";
          innerCard.style.borderRadius = "22px";
          innerCard.style.padding = "48px 40px";
          innerCard.style.maxWidth = "680px";
          innerCard.style.width = "100%";
          innerCard.style.boxShadow = "0 14px 36px rgba(0, 0, 0, 0.08)";
          innerCard.style.textAlign = "center";
          const qrImg = innerCard.querySelector("img") as HTMLImageElement | null;
          if (qrImg) {
            qrImg.style.width = "260px";
            qrImg.style.height = "260px";
            qrImg.style.margin = "18px auto";
          }
        }
      }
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
        skipFonts: true,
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
