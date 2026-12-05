"use client";

import React, { useState, useEffect, useRef } from "react";
import { Calendar } from "lucide-react";
import { formatDateDDMMYYYY, parseDDMMYYYYToISO } from "@/lib/calculations";

interface DateInputProps {
  value: string;
  onChange: (isoDate: string) => void;
  className?: string;
  placeholder?: string;
  required?: boolean;
}

export default function DateInput({
  value,
  onChange,
  className = "",
  placeholder = "dd/mm/yyyy",
  required = false,
}: DateInputProps) {
  const [textValue, setTextValue] = useState<string>(() => formatDateDDMMYYYY(value));
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setTextValue(formatDateDDMMYYYY(value));
    }
  }, [value]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setTextValue(raw);

    const iso = parseDDMMYYYYToISO(raw);
    if (iso) {
      onChange(iso);
    }
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    const iso = parseDDMMYYYYToISO(textValue);
    if (iso) {
      setTextValue(formatDateDDMMYYYY(iso));
      if (iso !== value) {
        onChange(iso);
      }
    } else if (!textValue.trim() && !required) {
      onChange("");
    } else {
      setTextValue(formatDateDDMMYYYY(value));
    }
  };

  const handlePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pickedIso = e.target.value;
    if (pickedIso) {
      onChange(pickedIso);
      setTextValue(formatDateDDMMYYYY(pickedIso));
    }
  };

  const isoForPicker = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        value={textValue}
        onChange={handleTextChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        maxLength={10}
        required={required}
        className={`${className} pr-10`}
      />
      <div
        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-slate-400 hover:text-blue-400 transition-colors"
        title="Pick date (dd/mm/yyyy)"
      >
        <Calendar className="w-4 h-4 pointer-events-none" />
        <input
          type="date"
          aria-label="Pick date from calendar"
          value={isoForPicker}
          onChange={handlePickerChange}
          onClick={(e) => {
            try {
              (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
            } catch {
              // Ignore if browser restricts programmatic showPicker
            }
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
        />
      </div>
    </div>
  );
}
