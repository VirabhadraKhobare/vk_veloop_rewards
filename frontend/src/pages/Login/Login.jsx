import {
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Award,
  ArrowRight,
} from "lucide-react";
import Wordmark from "../../components/Wordmark";

function Login({ children }) {
  return (
    <main className="auth-page-shell">
      <div className="auth-brand-panel">
        <div className="brand auth-brand-logo">
          <Wordmark size="xl" />
        </div>
        <p className="eyebrow">REWARD WITH PURPOSE</p>
        <h1>
          Turn every action into <em>progress.</em>
        </h1>
        <p>
          Track your rewards, unlock achievements, and grow with the VLoop
          community — all in one beautifully simple dashboard.
        </p>

        <ul className="auth-feature-list">
          <li>
            <span className="auth-feature-icon">
              <Sparkles size={18} />
            </span>
            <div>
              <strong>Personalized rewards</strong>
              <small>Earn XP and coins tailored to your activity</small>
            </div>
          </li>
          <li>
            <span className="auth-feature-icon">
              <TrendingUp size={18} />
            </span>
            <div>
              <strong>Level &amp; streak tracking</strong>
              <small>Watch your progress climb in real time</small>
            </div>
          </li>
          <li>
            <span className="auth-feature-icon">
              <Award size={18} />
            </span>
            <div>
              <strong>Achievements &amp; referrals</strong>
              <small>Unlock badges and invite friends to earn more</small>
            </div>
          </li>
          <li>
            <span className="auth-feature-icon">
              <ShieldCheck size={18} />
            </span>
            <div>
              <strong>Bank-grade security</strong>
              <small>Encrypted sessions with HTTP-only auth</small>
            </div>
          </li>
        </ul>

        <div className="auth-brand-cta">
          <span className="auth-brand-cta-text">
            Join 1,000+ members earning smarter
          </span>
          <span className="auth-brand-cta-arrow">
            <ArrowRight size={16} />
          </span>
        </div>
      </div>
      {children}
    </main>
  );
}

export default Login;
