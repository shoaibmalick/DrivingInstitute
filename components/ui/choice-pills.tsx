"use client";

import { cn } from "@/lib/utils";

/**
 * A short single choice (Yes/No, G2/G) as native radios styled as pills.
 *
 * Native inputs rather than buttons with `role="radio"`: arrow keys, the
 * fieldset's grouping and the checked state all come from the browser, where
 * a hand-built radio group has to re-implement each one and usually misses
 * the arrow keys.
 */
export function ChoicePills<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  legendClassName,
}: {
  /**
   * Fixed rather than from `useId`. `Reveal` renders a different tree under
   * reduced motion than on the server, which shifts every generated id below
   * it and turned these names into a hydration mismatch. Give each group on a
   * page its own name.
   */
  name: string;
  legend: string;
  options: readonly { value: T; label: string }[];
  /** `null` while nothing is chosen. */
  value: T | null;
  onChange: (value: T) => void;
  legendClassName?: string;
}) {
  return (
    <fieldset>
      <legend className={cn("text-foreground text-sm font-medium", legendClassName)}>
        {legend}
      </legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "border-input text-foreground inline-flex min-h-10 min-w-20 cursor-pointer items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors duration-150 select-none",
                "hover:border-primary",
                "peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:border-primary",
                "peer-focus-visible:ring-ring/50 peer-focus-visible:ring-3",
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
