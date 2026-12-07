"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { ToggleGroup, ToggleGroupItem } from "@/shared/components/ui/toggle-group";

const OPTIONS = [
  { value: "light", label: "Sáng", Icon: Sun },
  { value: "dark", label: "Tối", Icon: Moon },
  { value: "system", label: "Theo máy", Icon: Monitor },
] as const;

/** Chọn Sáng / Tối / Theo máy. Mặc định Sáng (ADR-0015). */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <ToggleGroup
      value={theme ? [theme] : []}
      onValueChange={(v) => v[0] && setTheme(v[0])}
      aria-label="Giao diện"
      size="sm"
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <ToggleGroupItem key={value} value={value} aria-label={label}>
          <Icon />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
