"use client";

import {
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/utils";
import { OTP_LENGTH, sanitizeOtpInput } from "@/lib/auth-helpers";

export interface OtpCodeInputProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  errorId?: string;
}

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  hasError = false,
  errorId,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? "");

  const focusCell = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleChange = (
    index: number,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const clean = sanitizeOtpInput(event.target.value);
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    if (clean.length > 1) {
      const merged = [...digits];
      for (let offset = 0; offset < clean.length && index + offset < OTP_LENGTH; offset += 1) {
        merged[index + offset] = clean[offset] ?? "";
      }
      const nextValue = merged.join("");
      onChange(nextValue);
      focusCell(Math.min(OTP_LENGTH - 1, index + clean.length));
      return;
    }

    const next = [...digits];
    next[index] = clean;
    onChange(next.join(""));
    if (index < OTP_LENGTH - 1) {
      focusCell(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        const next = [...digits];
        next[index] = "";
        onChange(next.join(""));
        return;
      }
      if (index > 0) {
        event.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        onChange(next.join(""));
        focusCell(index - 1);
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusCell(index - 1);
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusCell(index + 1);
    }
  };

  const handlePaste = (
    index: number,
    event: ClipboardEvent<HTMLInputElement>
  ) => {
    const pasted = sanitizeOtpInput(event.clipboardData.getData("text"));
    if (!pasted) {
      return;
    }
    event.preventDefault();

    if (pasted.length === OTP_LENGTH || index === 0) {
      onChange(pasted);
      focusCell(Math.min(OTP_LENGTH - 1, pasted.length - 1));
      return;
    }

    const next = [...digits];
    for (let offset = 0; offset < pasted.length && index + offset < OTP_LENGTH; offset += 1) {
      next[index + offset] = pasted[offset] ?? "";
    }
    onChange(next.join(""));
    focusCell(Math.min(OTP_LENGTH - 1, index + pasted.length - 1));
  };

  return (
    <div
      role="group"
      aria-label="6-digit verification code"
      className="grid grid-cols-6 gap-2 sm:gap-3"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          maxLength={OTP_LENGTH}
          disabled={disabled}
          value={digit}
          onChange={(event) => handleChange(index, event)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            "h-12 w-full rounded-xl border bg-card text-center font-mono text-lg font-semibold text-foreground tabular-nums transition-colors duration-150 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60 sm:h-13 sm:text-xl",
            hasError ? "border-destructive ring-2 ring-destructive/20" : "border-input"
          )}
        />
      ))}
    </div>
  );
}
