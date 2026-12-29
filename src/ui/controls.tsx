import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';
import { Link, type LinkProps } from 'react-router';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded px-4 text-center font-semibold no-underline transition-transform active:translate-y-px disabled:opacity-50';
const styles = {
  primary: 'bg-coral text-on-coral',
  secondary: 'border-2 border-ink text-ink bg-transparent',
  quiet: 'text-ink underline decoration-edge underline-offset-4',
};
type Variant = keyof typeof styles;

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = 'primary', className = '', ...props }: LinkProps & { variant?: Variant }) {
  return <Link className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

/** A row of mutually exclusive options, built on native radio buttons. */
export function Options<T extends string>({
  legend,
  value,
  options,
  onChange,
  columns = 'grid-cols-2',
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string; note?: string }[];
  onChange: (value: T) => void;
  columns?: string;
}) {
  const name = useId();
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-2 p-0 font-semibold">{legend}</legend>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded border-2 border-edge bg-card px-3 py-1.5 has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coral-text"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="size-4 shrink-0 accent-coral outline-none"
            />
            <span className="leading-tight">
              <span className="font-medium">{option.label}</span>
              {option.note && <span className="block text-sm opacity-85">{option.note}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({
  label,
  note,
  checked,
  onChange,
}: {
  label: ReactNode;
  note?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="font-semibold">{label}</span>
        {note && <span className="block text-sm text-muted">{note}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-6 shrink-0 accent-coral"
      />
    </label>
  );
}
