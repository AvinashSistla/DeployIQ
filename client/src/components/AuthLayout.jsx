import { Activity, CloudCog, GitBranch, Sparkles } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-marketing">
          <div className="brand">
            <div className="brand-mark">
              <CloudCog size={22} aria-hidden="true" />
            </div>
            <div>
              <span className="brand-name">DeployIQ</span>
              <span className="brand-tag">Deployment intelligence</span>
            </div>
          </div>

          <div className="auth-marketing-copy">
            <p className="eyebrow">AI-powered DevOps monitoring</p>
            <h1>Ship with confidence. Debug failures in seconds.</h1>
            <p>
              Track every deployment across your projects, inspect logs with severity and timestamps,
              and let Gemini explain failures with actionable fixes.
            </p>
          </div>

          <ul className="auth-features">
            <li>
              <span className="feature-icon">
                <GitBranch size={16} />
              </span>
              <div>
                <strong>Project &amp; deployment tracking</strong>
                <span>Versions, environments, statuses and completion times in one place.</span>
              </div>
            </li>
            <li>
              <span className="feature-icon">
                <Activity size={16} />
              </span>
              <div>
                <strong>Structured deployment logs</strong>
                <span>Inspect every failure with severity levels and precise timestamps.</span>
              </div>
            </li>
            <li>
              <span className="feature-icon">
                <Sparkles size={16} />
              </span>
              <div>
                <strong>Gemini error analysis</strong>
                <span>Root cause, suggested solutions and prevention tips from real logs.</span>
              </div>
            </li>
          </ul>
        </section>

        <section className="auth-card">
          <div className="auth-card-head">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </section>
      </div>
    </div>
  );
}
