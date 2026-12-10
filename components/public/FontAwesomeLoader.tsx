"use client";

import { useEffect } from "react";

const FA_CSS_URL =
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css";

/**
 * Loads FontAwesome CSS asynchronously after mount so it does not render-block
 * initial page paint.
 */
export default function FontAwesomeLoader() {
  useEffect(() => {
    if (document.querySelector(`link[href="${FA_CSS_URL}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FA_CSS_URL;
    link.crossOrigin = "anonymous";
    link.referrerPolicy = "no-referrer";
    document.head.appendChild(link);
  }, []);

  return null;
}
