import Link from "next/link";
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const variantClasses: Record<Variant, string> = {
  primary: "bg-gold text-espresso hover:bg-champagne shadow-[0_8px_24px_rgba(227,169,47,0.18)]",
  secondary: "border border-champagne/60 text-ivory hover:border-gold hover:bg-ivory/10",
  ghost: "text-ivory hover:bg-ivory/10",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
  href?: string;
};

export function Button({ children, variant = "primary", href, className = "", ...props }: ButtonProps) {
  const classes = `inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne disabled:pointer-events-none disabled:opacity-50 ${variantClasses[variant]} ${className}`;
  if (href) return <Link href={href} className={classes} onClick={props.onClick as unknown as MouseEventHandler<HTMLAnchorElement>}>{children}</Link>;
  return <button className={classes} {...props}>{children}</button>;
}
