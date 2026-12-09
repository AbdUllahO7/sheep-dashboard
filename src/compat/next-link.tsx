import React from "react";
import { Link as RouterLink } from "react-router-dom";

export interface NextLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href?: string;
  to?: string;
  replace?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  passHref?: boolean;
  prefetch?: boolean | "intent" | "render" | "none";
  children?: React.ReactNode;
}

export const Link = React.forwardRef<HTMLAnchorElement, NextLinkProps>(
  ({ href, to, replace, scroll, shallow, passHref, prefetch, children, ...props }, ref) => {
    const destination = to || href || "#";
    return (
      <RouterLink ref={ref} to={destination} replace={replace} {...props}>
        {children}
      </RouterLink>
    );
  }
);

Link.displayName = "Link";
export default Link;
