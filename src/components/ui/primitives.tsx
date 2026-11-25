"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Star, X } from "lucide-react";

type Variant = "primary" | "lime" | "outline" | "ghost" | "dark" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-teal-700 text-white shadow-[0_8px_20px_-10px_rgba(13,148,136,0.65)] hover:bg-teal-900 disabled:bg-teal-700/50",
  lime: "bg-lime text-navy hover:bg-[#14b8a6] shadow-sm",
  outline:
    "border border-navy/15 text-navy bg-white hover:border-teal-700 hover:text-teal-700",
  ghost: "text-teal-900 hover:bg-teal-100",
  dark: "bg-teal-950 text-white hover:bg-[#0b0e18] shadow-sm",
  danger: "bg-danger text-white hover:bg-[#c02c2c]",
};

const sizes: Record<Size, string> = {
  sm: "px-3.5 py-2 text-xs rounded-lg gap-1.5",
  md: "px-5 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3.5 text-[15px] rounded-xl gap-2",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  href?: string;
  full?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  href,
  full,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    sizes[size],
    full && "w-full",
    className
  );
  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "teal" | "lime" | "amber" | "danger" | "white";
  className?: string;
}) {
  const tones = {
    neutral: "bg-surface-2 text-muted border-line",
    teal: "bg-teal-100 text-teal-900 border-teal-100",
    lime: "bg-teal-100 text-teal-900 border-teal-100",
    amber: "bg-[#FFF8E1] text-[#8A6100] border-[#F6E6B4]",
    danger: "bg-promo-soft text-promo border-[#F7D3D6]",
    white: "bg-white/15 text-white border-white/25",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Avatar({
  initials,
  bg = "#0D9488",
  size = "md",
  className,
}: {
  initials: string;
  bg?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const dims = {
    sm: "w-7 h-7 text-[10px]",
    md: "w-10 h-10 text-xs",
    lg: "w-14 h-14 text-base",
    xl: "w-20 h-20 text-2xl",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-white/60",
        dims[size],
        className
      )}
      style={{ backgroundColor: bg }}
    >
      {initials}
    </span>
  );
}

export function Stars({
  rating,
  count,
  size = 14,
  className,
}: {
  rating: number;
  count?: number;
  size?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            width={size}
            height={size}
            className={
              i <= Math.round(rating)
                ? "fill-amber text-amber"
                : "fill-transparent text-line"
            }
          />
        ))}
      </span>
      <span className="text-xs font-semibold text-ink">{rating.toFixed(1)}</span>
      {count !== undefined && (
        <span className="text-[11px] text-muted">({count.toLocaleString()})</span>
      )}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-teal-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        className={cn(
          "animate-slide-up max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6",
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-teal-950">{title}</h3>
            {subtitle && <p className="mt-1 text-xs leading-relaxed text-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-muted transition hover:bg-surface-2 hover:text-ink"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-teal-700 focus:ring-4 focus:ring-teal-700/10";

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-surface grain flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-teal-950">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
