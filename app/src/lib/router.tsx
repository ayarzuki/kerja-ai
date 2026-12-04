import { useEffect, useState } from "react";

export function usePath(): string {
  const [path, setPath] = useState(() => location.hash.replace(/^#/, "") || "/");
  useEffect(() => {
    const on = () => setPath(location.hash.replace(/^#/, "") || "/");
    window.addEventListener("hashchange", on);
    if (!location.hash) location.replace("#/");
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return path;
}

export function navigate(to: string, replace = false) {
  const target = `#${to.startsWith("/") ? to : `/${to}`}`;
  if (replace) location.replace(target);
  else location.hash = target;
}

export function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split("/").filter(Boolean);
  const a = path.split("?")[0].split("/").filter(Boolean);
  if (p.length !== a.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(":")) out[p[i].slice(1)] = decodeURIComponent(a[i]);
    else if (p[i] !== a[i]) return null;
  }
  return out;
}

export function query(path: string): URLSearchParams {
  return new URLSearchParams(path.split("?")[1] || "");
}

export function Link({
  to,
  children,
  className,
  onClick,
  ...rest
}: { to: string; children: React.ReactNode; className?: string; onClick?: () => void } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        onClick?.();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
