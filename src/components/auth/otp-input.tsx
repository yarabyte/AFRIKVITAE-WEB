"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  length?: number;
  autoFocus?: boolean;
  className?: string;
};

function onlyDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  length = 6,
  autoFocus = true,
  className,
}: OtpInputProps) {
  const id = useId();
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? "");

  const focusIndex = useCallback((index: number) => {
    const el = inputsRef.current[index];
    el?.focus();
    el?.select();
  }, []);

  useEffect(() => {
    if (autoFocus) focusIndex(0);
  }, [autoFocus, focusIndex]);

  const emit = useCallback(
    (next: string) => {
      const clipped = onlyDigits(next).slice(0, length);
      onChange(clipped);
      if (clipped.length === length) {
        onComplete?.(clipped);
      }
    },
    [length, onChange, onComplete],
  );

  const handleChange = (index: number, raw: string) => {
    const cleaned = onlyDigits(raw);
    if (cleaned.length === 0) {
      const next = digits.map((digit, i) => (i === index ? "" : digit)).join("");
      emit(next);
      return;
    }

    if (cleaned.length > 1) {
      emit(cleaned);
      const nextIndex = Math.min(cleaned.length, length - 1);
      focusIndex(nextIndex);
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    emit(nextDigits.join(""));
    if (index < length - 1) focusIndex(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        const nextDigits = [...digits];
        nextDigits[index] = "";
        emit(nextDigits.join(""));
        return;
      }
      if (index > 0) {
        event.preventDefault();
        focusIndex(index - 1);
        const nextDigits = [...digits];
        nextDigits[index - 1] = "";
        emit(nextDigits.join(""));
      }
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
    }
    if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      focusIndex(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = onlyDigits(event.clipboardData.getData("text"));
    if (!pasted) return;
    emit(pasted);
    focusIndex(Math.min(pasted.length, length) - 1);
  };

  return (
    <div className={cn("grid grid-cols-6 gap-2", className)} role="group" aria-label="Code OTP">
      {digits.map((digit, index) => (
        <Input
          key={`${id}-${index}`}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={length}
          value={digit}
          disabled={disabled}
          aria-label={`Chiffre ${index + 1}`}
          className={cn(
            "bg-surface-container-lowest h-12 px-0 text-center font-mono text-base font-semibold tabular-nums",
            digit ? "border-primary" : "border-outline-variant",
          )}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
        />
      ))}
    </div>
  );
}
