import type { ReactNode } from "react";
import { BuiltOnStellar } from "@/components/brand/BuiltOnStellar";
import { AuthCosmos } from "@/components/space/auth3d/AuthCosmos";
import { StarField } from "@/components/space/StarField";

type AuthShellProps = {
  eyebrow?: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({ eyebrow, title, intro, children, footer }: AuthShellProps) {
  return (
    <div className="auth-page">
      <StarField count={48} seed={29} className="auth-page-stars" />
      <section className="auth-shell">
        <div className="auth-intro">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1>{title}</h1>
          <p>{intro}</p>
          <BuiltOnStellar className="auth-built-on" />
          <AuthCosmos />
        </div>
        <div className="auth-panel">
          {children}
          {footer ? <div className="auth-footer">{footer}</div> : null}
        </div>
      </section>
    </div>
  );
}
