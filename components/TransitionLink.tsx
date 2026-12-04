"use client";
import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useSite } from "./SiteProvider";

/** Drop-in <Link> that closes the transition veil before navigating. */
export default function TransitionLink({ href, onClick, children, ...rest }: ComponentProps<typeof Link>) {
  const { navigate } = useSite();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (typeof href === "string" && href.startsWith("/")) {
      e.preventDefault();
      navigate(href);
    }
  };
  return (
    <Link href={href} onClick={handle} {...rest}>
      {children}
    </Link>
  );
}
