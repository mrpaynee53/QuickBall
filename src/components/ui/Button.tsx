import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "icon";

export function Button({
  variant = "primary",
  block = false,
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  const classes = ["btn", `btn-${variant}`, block ? "btn-block" : "", className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...rest} />;
}
