import type { ReactNode } from "react";
import { BuiltOnStellar } from "@/components/brand/BuiltOnStellar";
import { AuthOrbit } from "@/components/space/AuthOrbit";

type AuthShellProps = {
  eyebrow?: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({ eyebrow, title, intro, children, footer }: AuthShellProps) {
  return (
    <section className="auth-shell">
      <div className="auth-intro">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        <p>{intro}</p>
        <BuiltOnStellar className="auth-built-on" />
        <AuthOrbit />
      </div>
      <div className="auth-panel">
        {children}
        {footer ? <div className="auth-footer">{footer}</div> : null}
      </div>
    </section>
  );
}
