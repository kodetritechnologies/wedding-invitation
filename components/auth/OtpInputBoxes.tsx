"use client";

import { useRef, useEffect } from "react";

interface OtpInputBoxesProps {
  value: string;
  onChange: (nextOtp: string) => void;
  length?: number;
  hasError?: boolean;
  variant?: "light" | "dark";
  autoFocus?: boolean;
}

/**
 * Renders separate single-digit OTP boxes with auto-advance, backspace navigation,
 * arrow-key navigation, and full-OTP paste support.
 */
export default function OtpInputBoxes({
  value,
  onChange,
  length = 4,
  hasError = false,
  variant = "light",
  autoFocus = true,
}: OtpInputBoxesProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  useEffect(() => {
    if (autoFocus) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus]);

  const updateDigit = (index: number, char: string) => {
    const clean = char.replace(/\D/g, "");
    if (!clean) return;

    // Handle multi-digit input (e.g. mobile SMS autofill or paste)
    if (clean.length > 1) {
      const next = clean.slice(0, length);
      onChange(next);
      const focusIdx = Math.min(next.length, length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = clean;
    onChange(nextDigits.join(""));

    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const nextDigits = [...digits];
      if (nextDigits[index]) {
        nextDigits[index] = "";
        onChange(nextDigits.join(""));
      } else if (index > 0) {
        nextDigits[index - 1] = "";
        onChange(nextDigits.join(""));
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const boxClass =
    variant === "dark"
      ? hasError
        ? "bg-zinc-950 border-red-500 text-white focus:border-red-400 focus:ring-2 focus:ring-red-500/30"
        : "bg-zinc-950 border-zinc-800 text-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30"
      : hasError
        ? "bg-red-50/20 border-red-400 text-stone-900 focus:border-red-500 focus:ring-2 focus:ring-red-400/30"
        : "bg-white border-stone-200 text-stone-900 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/30";

  return (
    <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`OTP digit ${idx + 1}`}
          value={digit}
          onChange={(e) => updateDigit(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-full rounded-xl border text-center text-lg font-bold focus:outline-none transition ${boxClass}`}
        />
      ))}
    </div>
  );
}
