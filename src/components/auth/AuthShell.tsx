import type { ReactNode } from "react";
import { AuthCosmos } from "@/components/space/auth3d/AuthCosmos";
import type { OrbitLogo } from "@/components/space/auth3d/types";
import { StarField } from "@/components/space/StarField";

type AuthShellProps = {
  eyebrow?: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
  footer?: ReactNode;
  // Signup only: project logos that orbit the black hole (decorative).
  orbit?: OrbitLogo[];
};

export function AuthShell({ eyebrow, title, intro, children, footer, orbit }: AuthShellProps) {
  return (
    <div className="auth-page">
      <StarField count={48} seed={29} className="auth-page-stars" />
      <section className="auth-shell">
        <div className="auth-intro">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1>{title}</h1>
          <p>{intro}</p>
          <AuthCosmos orbit={orbit} />
        </div>
        <div className="auth-panel">
          {children}
          {footer ? <div className="auth-footer">{footer}</div> : null}
        </div>
      </section>
    </div>
  );
}
