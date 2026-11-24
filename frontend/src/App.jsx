import { useEffect, useMemo, useState } from "react";
import {
  Lock,
  Gem,
  Home,
  LogOut,
  Menu,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Trophy,
  UserRound,
  Wallet,
  Zap,
  Coins,
  Copy,
  Check,
  Gift,
  Clock3,
  Landmark,
  Users,
  ShieldCheck,
  Mail,
  AtSign,
  Eye,
  EyeOff,
  ArrowRight,
  Award,
} from "lucide-react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  achievementsApi,
  adminApi,
  api,
  authApi,
  profileApi,
  referralsApi,
  rewardsApi,
  withdrawalsApi,
} from "./services/api";
import useRequest from "./hooks/useRequest";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  getErrorMessage,
} from "./utils";
import UserProfile from "./pages/UserProfile/UserProfile";
import CaptchaPage from "./pages/Captcha/CaptchaPage";

const navigationLinks = [
  ["/user-profile", "My Profile", Home],
  ["/rewards", "Rewards", Gem],
  ["/achievements", "Achievements", Trophy],
  ["/referrals", "Referrals", Send],
  ["/withdrawals", "Withdrawals", Wallet],
];

function getNavigationLinks(role) {
  return role === "admin"
    ? [...navigationLinks, ["/admin", "Admin Panel", Trophy]]
    : navigationLinks;
}

function AuthForm({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    referralCode: "",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const update = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        // Registration only creates the account. The user is NOT authenticated
        // here — they are returned to the login form and must sign in with
        // their credentials, so the session token is only ever issued after a
        // verified password check.
        await authApi.register(form);
        setMode("login");
        setForm({
          fullName: "",
          username: "",
          email: form.email,
          password: "",
          referralCode: "",
        });
        setNotice("Account created successfully. Please sign in to continue.");
        return;
      }
      const response = await authApi.login({
        email: form.email,
        password: form.password,
      });
      // Save the bearer token. Online the frontend and API live on different
      // sites, so browsers block the auth cookie — the Authorization header
      // (persisted in localStorage) is the fallback that keeps the session
      // working after login and on every page reload.
      const token = response.data?.token;
      if (token) {
        localStorage.setItem("veloop_token", token);
        api.defaults.headers.common.Authorization = `Bearer ${token}`;
      }
      onAuthenticated(response.data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }
  const registering = mode === "register";
  return (
    <main className="auth-shell auth-shell-premium">
      <section className="auth-card">
      <div className="auth-card-glow" aria-hidden="true" />
      <div className="brand auth-card-brand">
        <span className="brand-word">VELO</span>
        <span>op</span>
      </div>
      <p className="eyebrow">
        {registering ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}
      </p>
      <h1>{registering ? "Start earning rewards" : "Sign in to VELOop"}</h1>
      <p className="auth-description">
        {registering
          ? "Create your free account and unlock your rewards dashboard."
          : "Your rewards dashboard is waiting for you."}
      </p>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="form-notice success-notice" role="status">
          {notice}
        </div>
      )}
      <form onSubmit={submit} className="auth-form">
        {registering && (
          <>
            <label>
              Full name
              <span className="auth-input-wrap">
                <UserRound size={16} className="auth-input-icon" />
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={update}
                  required
                  minLength="2"
                  maxLength="100"
                  autoComplete="name"
                />
              </span>
            </label>
            <label>
              Username
              <span className="auth-input-wrap">
                <AtSign size={16} className="auth-input-icon" />
                <input
                  name="username"
                  value={form.username}
                  onChange={update}
                  required
                  pattern="[a-zA-Z0-9_]{3,30}"
                  autoComplete="username"
                />
              </span>
            </label>
            <label>
              Referral code (optional)
              <span className="auth-input-wrap">
                <Gift size={16} className="auth-input-icon" />
                <input
                  name="referralCode"
                  value={form.referralCode}
                  onChange={update}
                  maxLength="20"
                />
              </span>
            </label>
          </>
        )}
        <label>
          Email
          <span className="auth-input-wrap">
            <Mail size={16} className="auth-input-icon" />
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              required
              maxLength="254"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </span>
        </label>
        <label>
          Password
          <span className="auth-input-wrap">
            <Lock size={16} className="auth-input-icon" />
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={update}
              required
              minLength="8"
              maxLength="72"
              autoComplete={registering ? "new-password" : "current-password"}
              placeholder="Minimum 8 characters"
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>
        <button
          className="primary-button auth-submit"
          type="submit"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="auth-spinner" aria-hidden="true" />
              Please wait...
            </>
          ) : (
            <>
              {registering ? "Create account" : "Sign in"}
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
      <div className="auth-divider" role="separator">
        <span>or</span>
      </div>
      <button
        className="auth-mode-switch"
        type="button"
        onClick={() => {
          setMode(registering ? "login" : "register");
          setError("");
          setNotice("");
        }}
      >
        {registering
          ? "Already have an account? Sign in"
          : "New to VELOop? Create an account"}
      </button>
      <p className="auth-secure-note">
        <ShieldCheck size={13} />
        Secured with encrypted sessions
      </p>
      </section>
    </main>
  );
}

function AuthFlow({ onAuthenticated }) {
  return <AuthForm onAuthenticated={onAuthenticated} />;
}

function resolveAvatarUrl(url) {
  if (!url) return "";
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  // Device-uploaded avatars live on the API server — resolve relative
  // /uploads/... paths against the API origin, not the frontend origin.
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
  const origin = new URL(base, window.location.origin).origin;
  return url.startsWith("/") ? `${origin}${url}` : `${origin}/${url}`;
}

function DashboardLayout({ user, onLogout, onUserUpdated }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const links = getNavigationLinks(user.role);
  function toggleNavigation() {
    if (window.innerWidth <= 760) {
      setMobileNavOpen((open) => !open);
      return;
    }
    setSidebarCollapsed((collapsed) => !collapsed);
  }
  async function logout() {
    await onLogout();
    navigate("/");
  }
  return (
    <div
      className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${mobileNavOpen ? "mobile-nav-open" : ""}`}
    >
      <aside className="sidebar">
        <div className="brand">
          VELO<span>op</span>
        </div>
        <button
          className="sidebar-toggle"
          type="button"
          onClick={toggleNavigation}
          aria-expanded={mobileNavOpen}
          aria-controls="account-navigation"
          aria-label="Toggle navigation"
          title="Toggle navigation"
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        <p className="nav-heading">ACCOUNT</p>
        <nav
          className="sidebar-nav"
          id="account-navigation"
          aria-label="Account navigation"
        >
          <div className="drawer-brand" aria-hidden="true">
            <span className="brand-word">VELO</span>
            <span>op</span>
          </div>
          {links.map(([path, label, Icon]) => (
            <Link
              className={`nav-item ${location.pathname === path ? "active" : ""}`}
              key={path}
              to={path}
              onClick={() => setMobileNavOpen(false)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <button
          className="logout-button"
          type="button"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-heading">
            <p className="eyebrow">
              {location.pathname === "/user-profile"
                ? "DASHBOARD"
                : "YOUR ACCOUNT"}
            </p>
            <h1>
              <span className="topbar-title-icon">
                {(() => {
                  const Icon = links.find(([path]) => path === location.pathname)?.[2] || UserRound;
                  return <Icon size={17} />;
                })()}
              </span>
              {location.pathname === "/user-profile"
                ? "My Profile"
                : links.find(([path]) => path === location.pathname)?.[1] ||
                  "My Profile"}
            </h1>
          </div>
          <button
            className="topbar-user"
            type="button"
            onClick={() => navigate("/user-profile")}
            title="Open my profile"
            aria-label="Open my profile"
          >
            {user.avatarUrl ? (
              <img
                src={resolveAvatarUrl(user.avatarUrl)}
                alt=""
                className="topbar-user-img"
              />
            ) : (
              <span className="topbar-user-initials">
                {(user.fullName || user.username || "U")
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()}
              </span>
            )}
          </button>
        </header>
        <Routes>
          <Route
            path="/user-profile"
            element={<ProfilePage user={user} onUserUpdated={onUserUpdated} />}
          />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/referrals" element={<ReferralsPage />} />
          <Route path="/withdrawals" element={<WithdrawalsPage />} />
          {user.role === "admin" && (
            <Route path="/admin" element={<AdminPage />} />
          )}
          <Route path="*" element={<Navigate to="/user-profile" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function AdminPage() {
  const dashboard = useRequest(adminApi.dashboard, {
    users: { total: 0, active: 0, suspended: 0 },
    walletTotals: { ve: 0, sve: 0, gems: 0, tokens: 0, xp: 0 },
    withdrawals: { total: 0, pending: 0 },
    recentAuditLogs: [],
  });
  const users = useRequest(
    (params) => adminApi.users({ page: 1, limit: 25, ...params }),
    { items: [], total: 0, pages: 0 },
  );
  const withdrawalState = useRequest(adminApi.withdrawals, []);
  const auditLogs = useRequest(
    (params) => adminApi.auditLogs({ page: 1, limit: 25, ...params }),
    { items: [], total: 0 },
  );
  const transactions = useRequest(
    (params) => adminApi.transactions({ page: 1, limit: 25, ...params }),
    { items: [], total: 0, pages: 0, typeTotals: [] },
  );
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionDialog, setActionDialog] = useState(null); // {type:'user-status'|'withdrawal', item, status, title, actionLabel, danger}
  const [actionReason, setActionReason] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [txType, setTxType] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [grantForm, setGrantForm] = useState({ tokens: "50", scope: "active", reason: "Free trial tokens for testing" });
  const [grantResult, setGrantResult] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => {
      dashboard.reload();
      withdrawalState.reload();
      auditLogs.reload();
      transactions.reload({ type: txType });
    }, 30000);
    return () => window.clearInterval(timer);
    // Admin data refreshes on a bounded interval while this page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function refresh() {
    dashboard.reload();
    users.reload({ search, status: statusFilter });
    withdrawalState.reload();
    auditLogs.reload();
    transactions.reload({ type: txType });
  }

  async function inspectUser(id) {
    setNotice("");
    try {
      const response = await adminApi.user(id);
      setSelectedUser(response.data.data);
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  }

  async function changeUserStatus(user) {
    const nextStatus = user.status === "active" ? "suspended" : "active";
    setActionReason("");
    setActionError("");
    setActionDialog({
      type: "user-status",
      item: user,
      status: nextStatus,
      title: nextStatus === "suspended" ? `Suspend ${user.fullName}?` : `Restore ${user.fullName}?`,
      actionLabel: nextStatus === "suspended" ? "Suspend user" : "Restore user",
      danger: nextStatus === "suspended",
    });
  }

  async function grantTrialTokens(event) {
    event.preventDefault();
    setGrantResult(null);
    const tokens = Number(grantForm.tokens);
    if (!Number.isInteger(tokens) || tokens <= 0) {
      setGrantResult({ error: "Enter a whole number of tokens greater than 0." });
      return;
    }
    if (grantForm.reason.trim().length < 3) {
      setGrantResult({ error: "Give a short reason (min 3 characters) for the audit log." });
      return;
    }
    setBusy(true);
    try {
      const response = await adminApi.grantTrialTokens({
        tokens,
        scope: grantForm.scope,
        reason: grantForm.reason.trim(),
      });
      setGrantResult(response.data.data);
      refresh();
    } catch (error) {
      setGrantResult({ error: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function changeWithdrawal(item, status) {
    setActionReason("");
    setActionError("");
    setActionDialog({
      type: "withdrawal",
      item,
      status,
      title: `${status.charAt(0).toUpperCase()}${status.slice(1)} withdrawal ${item.referenceId}?`,
      actionLabel: status === "rejected" ? "Reject withdrawal" : `Mark ${status}`,
      danger: status === "rejected",
    });
  }

  async function confirmAction(event) {
    event.preventDefault();
    const dialog = actionDialog;
    if (!dialog) return;
    const reason = actionReason.trim();
    if (reason.length < 3) {
      setActionError("Give a short reason (min 3 characters) for the audit log.");
      return;
    }
    setActionBusy(true);
    setActionError("");
    try {
      if (dialog.type === "user-status") {
        await adminApi.updateUserStatus(dialog.item._id, { status: dialog.status, reason });
        setNotice(`${dialog.item.fullName} is now ${dialog.status} — recorded in the audit log.`);
        if (selectedUser?.user?._id === dialog.item._id) inspectUser(dialog.item._id);
      } else {
        await adminApi.updateWithdrawal(dialog.item._id, { status: dialog.status, reason });
        setNotice(
          dialog.status === "completed"
            ? `Withdrawal ${dialog.item.referenceId} marked completed — ${dialog.item.amount} tokens deducted from the user's wallet.`
            : `Withdrawal ${dialog.item.referenceId} marked ${dialog.status}${dialog.status === "rejected" ? " — reserved tokens returned to the user" : ""}.`,
        );
      }
      setActionDialog(null);
      refresh();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="page-actions">
        <div>
          <p className="eyebrow">OPERATIONS</p>
          <p>Live controls are protected by server-side admin authorization.</p>
        </div>
        <button
          className="secondary-button"
          type="button"
          onClick={refresh}
          disabled={busy}
        >
          <RefreshCw size={15} /> Refresh data
        </button>
      </div>
      {notice && (
        <div className="form-notice success-notice" role="status">
          {notice}
        </div>
      )}
      <StateMessage {...dashboard}>
        <section className="stat-grid admin-stat-grid">
          <article className="stat-card ad-card ad-users">
            <div className="ad-card-head"><span className="ad-ico"><Users size={18} /></span><span>USERS</span></div>
            <strong>{formatNumber(dashboard.data.users.total)}</strong>
            <small>
              <em className="ad-dot ok" /> {dashboard.data.users.active} active · {dashboard.data.users.suspended} suspended
            </small>
          </article>
          <article className="stat-card ad-card ad-wd">
            <div className="ad-card-head"><span className="ad-ico"><Clock3 size={18} /></span><span>PENDING WITHDRAWALS</span></div>
            <strong>{formatNumber(dashboard.data.withdrawals.pending)}</strong>
            <small>{dashboard.data.withdrawals.total} total requests</small>
          </article>
          <article className="stat-card ad-card ad-tok">
            <div className="ad-card-head"><span className="ad-ico"><Coins size={18} /></span><span>TOTAL TOKENS</span></div>
            <strong>{formatNumber(dashboard.data.walletTotals.tokens)}</strong>
            <small>Across all persisted wallets</small>
          </article>
          <article className="stat-card ad-card ad-xp">
            <div className="ad-card-head"><span className="ad-ico"><Zap size={18} /></span><span>TOTAL XP</span></div>
            <strong>{formatNumber(dashboard.data.walletTotals.xp)}</strong>
            <small>Across all persisted wallets</small>
          </article>
        </section>
        <section className="ad-vault">
          {["ve", "sve", "gems", "tokens", "xp"].map((key, i) => (
            <div className="ad-vault-cell" key={key} style={{ "--i": i }}>
              <small>{key.toUpperCase()} IN CIRCULATION</small>
              <strong>{formatNumber(dashboard.data.walletTotals[key] || 0)}</strong>
            </div>
          ))}
        </section>
      </StateMessage>
      <section className="panel">
        <div className="panel-heading">
          <h2>User management</h2>
          <div className="admin-filters">
            <input
              aria-label="Search users"
              placeholder="Search name, username, email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) =>
                event.key === "Enter" &&
                users.reload({ search, status: statusFilter })
              }
            />
            <select
              aria-label="Filter users by status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                users.reload({ search, status: event.target.value });
              }}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
        <StateMessage {...users} empty="No users match the current filters.">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.data.items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.fullName}</strong>
                      <small>
                        @{item.username} · {item.email}
                      </small>
                    </td>
                    <td>
                      <span className={`status-pill ${item.status}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>{formatDate(item.memberSince)}</td>
                    <td className="table-actions">
                      <button
                        className="copy-button"
                        type="button"
                        onClick={() => inspectUser(item._id)}
                      >
                        Inspect
                      </button>
                      <button
                        className="copy-button"
                        type="button"
                        onClick={() => changeUserStatus(item)}
                        disabled={busy}
                      >
                        {item.status === "active" ? "Suspend" : "Restore"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateMessage>
      </section>
      {selectedUser && (
        <section className="panel">
          <div className="panel-heading">
            <h2>User detail: {selectedUser.user.fullName}</h2>
            <button
              className="copy-button"
              type="button"
              onClick={() => setSelectedUser(null)}
            >
              Close
            </button>
          </div>
          <div className="admin-detail-grid">
            {Object.entries(selectedUser.wallet || {})
              .filter(([key]) =>
                ["ve", "sve", "gems", "tokens", "xp"].includes(key),
              )
              .map(([key, value], i) => (
                <div className="stat-card ad-card" key={key} style={{ "--i": i }}>
                  <div className="ad-card-head"><span className="ad-ico"><Gem size={16} /></span><span>{key.toUpperCase()}</span></div>
                  <strong>{formatNumber(value)}</strong>
                </div>
              ))}
          </div>
          <div className="admin-detail-cols">
            <div className="ad-subcard">
              <h4><Clock3 size={14} /> Reward transactions ({selectedUser.transactions.length})</h4>
              <div className="admin-table-wrap">
                <table className="admin-table ad-mini">
                  <thead><tr><th>Description</th><th>Type</th><th>Amount</th><th>Date</th></tr></thead>
                  <tbody>
                    {selectedUser.transactions.length === 0 && (
                      <tr><td colSpan="4" className="ad-empty">No transactions for this user.</td></tr>
                    )}
                    {selectedUser.transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="ad-desc">{tx.description}</td>
                        <td><span className={`ad-type ad-${tx.type}`}>{tx.type.toUpperCase()}</span></td>
                        <td><b className={tx.amount >= 0 ? "positive" : "negative"}>{tx.amount >= 0 ? "+" : ""}{formatNumber(tx.amount)}</b></td>
                        <td>{formatDateTime(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="ad-subcard">
              <h4><Send size={14} /> Withdrawals ({selectedUser.withdrawals.length})</h4>
              <div className="admin-table-wrap">
                <table className="admin-table ad-mini">
                  <thead><tr><th>Reference</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {selectedUser.withdrawals.length === 0 && (
                      <tr><td colSpan="4" className="ad-empty">No withdrawals for this user.</td></tr>
                    )}
                    {selectedUser.withdrawals.map((wd) => (
                      <tr key={wd._id}>
                        <td>{wd.referenceId}</td>
                        <td>{formatNumber(wd.amount)} tokens</td>
                        <td><span className={`status-pill ${wd.status}`}>{wd.status}</span></td>
                        <td>{formatDateTime(wd.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h4><Users size={14} /> Referrals ({selectedUser.referrals.length})</h4>
              <div className="record-list">
                {selectedUser.referrals.length === 0 && <p className="ad-empty">No referrals yet.</p>}
                {selectedUser.referrals.map((rf) => (
                  <div className="record-row" key={rf._id}>
                    <div><strong>Referral {rf.status || "recorded"}</strong><span>{formatDate(rf.createdAt)}</span></div>
                    <b className={rf.status === "successful" ? "positive" : ""}>{rf.status || "—"}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      <section className="panel">
        <div className="panel-heading">
          <h2>Trial token grants (admin testing)</h2>
        </div>
        <p className="admin-muted">
          Grant free tokens to users for testing withdrawals and rewards. Every grant is recorded in the audit log.
        </p>
        {grantResult && (
          <div
            className={`form-notice ${grantResult.error ? "" : "success-notice"}`}
            role={grantResult.error ? "alert" : "status"}
          >
            {grantResult.error
              ? grantResult.error
              : `Granted ${grantResult.tokensPerUser} tokens to ${grantResult.granted} user(s) (scope: ${grantResult.scope}).`}
          </div>
        )}
        <form className="admin-grant-form" onSubmit={grantTrialTokens}>
          <label>
            Tokens per user
            <input
              type="number"
              min="1"
              max="100000"
              step="1"
              value={grantForm.tokens}
              onChange={(e) => setGrantForm({ ...grantForm, tokens: e.target.value })}
              required
            />
          </label>
          <label>
            Scope
            <select
              value={grantForm.scope}
              onChange={(e) => setGrantForm({ ...grantForm, scope: e.target.value })}
            >
              <option value="active">Active users only</option>
              <option value="all">All users</option>
            </select>
          </label>
          <label>
            Reason (audit log)
            <input
              value={grantForm.reason}
              onChange={(e) => setGrantForm({ ...grantForm, reason: e.target.value })}
              minLength="3"
              maxLength="300"
              required
            />
          </label>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "Granting..." : "Grant tokens"}
          </button>
        </form>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>Platform reward transactions</h2>
          <select
            aria-label="Filter platform transactions by type"
            value={txType}
            onChange={(event) => {
              setTxType(event.target.value);
              transactions.reload(event.target.value ? { type: event.target.value } : {});
            }}
          >
            <option value="">All types</option>
            <option value="ve">VE</option>
            <option value="sve">SVE</option>
            <option value="gems">Gems</option>
            <option value="tokens">Tokens</option>
            <option value="xp">XP</option>
          </select>
        </div>
        <div className="ad-tx-totals">
          {(transactions.data.typeTotals || []).map((t) => (
            <div key={t._id} className={`ad-type-chip ad-${t._id}`}>
              <span>{t._id.toUpperCase()}</span>
              <b>{t.total >= 0 ? "+" : ""}{formatNumber(t.total)}</b>
              <small>{formatNumber(t.count)} entries</small>
            </div>
          ))}
        </div>
        <StateMessage
          {...transactions}
          empty="No reward transactions recorded on the platform yet."
        >
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.data.items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.user?.fullName || "Unknown user"}</strong>
                      <small>{item.user?.username ? `@${item.user.username}` : item.user?.email || ""}</small>
                    </td>
                    <td className="ad-desc">{item.description}</td>
                    <td><span className={`ad-type ad-${item.type}`}>{item.type.toUpperCase()}</span></td>
                    <td><b className={item.amount >= 0 ? "positive" : "negative"}>{item.amount >= 0 ? "+" : ""}{formatNumber(item.amount)}</b></td>
                    <td>{formatDateTime(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateMessage>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>Withdrawal review</h2>
        </div>
        <StateMessage
          {...withdrawalState}
          empty="No pending withdrawal requests."
        >
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>User</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {withdrawalState.data.map((item) => (
                  <tr key={item._id}>
                    <td>{item.referenceId}</td>
                    <td>{item.user?.username || item.user?.email || "User"}</td>
                    <td>{formatNumber(item.amount)} tokens</td>
                    <td>
                      <span className={`status-pill ${item.status}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="table-actions">
                      {item.status === "pending" && (
                        <button
                          className="copy-button"
                          type="button"
                          onClick={() => changeWithdrawal(item, "approved")}
                          disabled={busy}
                        >
                          Approve
                        </button>
                      )}
                      {item.status === "approved" && (
                        <button
                          className="copy-button"
                          type="button"
                          onClick={() => changeWithdrawal(item, "completed")}
                          disabled={busy}
                        >
                          Mark completed
                        </button>
                      )}
                      {!["completed", "rejected"].includes(item.status) && (
                        <button
                          className="copy-button danger-button"
                          type="button"
                          onClick={() => changeWithdrawal(item, "rejected")}
                          disabled={busy}
                        >
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateMessage>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <h2>Recent audit activity</h2>
        </div>
        <StateMessage
          {...auditLogs}
          empty="No administrative activity recorded yet."
        >
          <div className="record-list ad-audit-list">
            {auditLogs.data.items.map((item, i) => (
              <div
                className="record-row ad-audit-row"
                key={item._id}
                style={{ "--i": i }}
              >
                <span className="ad-audit-icon">
                  {item.action.includes("status") ? (
                    <ShieldCheck size={16} />
                  ) : item.action.includes("withdraw") ? (
                    <Landmark size={16} />
                  ) : (
                    <Sparkles size={16} />
                  )}
                </span>
                <div className="ad-audit-body">
                  <div className="ad-audit-head">
                    <strong>{item.action.replaceAll("_", " ")}</strong>
                    <em className="ad-audit-badge">{item.admin?.username || "Administrator"}</em>
                  </div>
                  <p className="ad-audit-reason">{item.reason || "—"}</p>
                  <small className="ad-audit-time">
                    {formatDateTime(item.createdAt)}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </StateMessage>
      </section>
      {actionDialog && (
        <div className="ad-modal-backdrop" onClick={() => !actionBusy && setActionDialog(null)}>
          <form
            className="ad-modal"
            role="dialog"
            aria-modal="true"
            aria-label={actionDialog.title}
            onSubmit={confirmAction}
            onClick={(event) => event.stopPropagation()}
          >
            <h3>{actionDialog.title}</h3>
            <p className="ad-modal-note">
              {actionDialog.type === "user-status"
                ? `The account will be marked ${actionDialog.status} immediately and the action is written to the audit log.`
                : actionDialog.status === "completed"
                  ? "The reserved tokens will be deducted from the user's wallet and a payout transaction recorded."
                  : actionDialog.status === "rejected"
                    ? "The reserved tokens will be returned to the user's wallet."
                    : "The request stays reserved and moves to the next review stage."}
            </p>
            <label>
              Reason (audit log)
              <textarea
                autoFocus
                rows="3"
                value={actionReason}
                onChange={(event) => setActionReason(event.target.value)}
                placeholder="Explain why this action is being taken..."
                minLength="3"
                maxLength="300"
                required
                disabled={actionBusy}
              />
            </label>
            {actionError && (
              <div className="form-notice" role="alert">{actionError}</div>
            )}
            <div className="ad-modal-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setActionDialog(null)}
                disabled={actionBusy}
              >
                Cancel
              </button>
              <button
                className={`primary-button ${actionDialog.danger ? "danger" : ""}`}
                type="submit"
                disabled={actionBusy}
              >
                {actionBusy ? "Working..." : actionDialog.actionLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function StateMessage({ loading, error, empty, data, children }) {
  if (loading)
    return (
      <div className="state-message" aria-live="polite">
        Loading your verified data...
      </div>
    );
  if (error)
    return (
      <div className="state-message error-state" role="alert">
        {error}
      </div>
    );
  const isEmpty = !data
    || (Array.isArray(data)
      ? data.length === 0
      : Array.isArray(data.items)
        ? data.items.length === 0
        : typeof data === "object" && Object.keys(data).length === 0);
  if (empty && isEmpty) return <div className="state-message">{empty}</div>;
  return children;
}

function ProfilePage({ user, onUserUpdated }) {
  const summary = useRequest(profileApi.me, {
    profile: user,
    rewards: { ve: 0, sve: 0, gems: 0, tokens: 0, xp: 0 },
    levelProgress: {
      currentLevel: 1,
      currentLevelName: "Reward Level 01",
      nextLevel: 2,
      currentXp: 0,
      nextLevelXp: 1000,
      xpRemaining: 1000,
      progressPercent: 0,
    },
  });
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => summary.reload(), 30000);
    return () => window.clearInterval(timer);
    // The request hook intentionally exposes a stable refresh behavior for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [form, setForm] = useState({
    fullName: user.fullName,
    username: user.username,
    avatarUrl: user.avatarUrl || "",
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const profile = summary.data.profile || user;
  async function saveProfile(event) {
    event.preventDefault();
    setMessage("");
    setSaving(true);
    try {
      const response = await authApi.updateProfile(form);
      onUserUpdated(response.data.data);
      setEditing(false);
      setMessage("Profile updated successfully.");
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  return (
    <StateMessage
      loading={summary.loading && !summary.data.profile}
      error={summary.error}
    >
      <UserProfile
        profile={profile}
        rewards={summary.data.rewards}
        levelProgress={summary.data.levelProgress}
        achievements={summary.data.achievements}
        referrals={summary.data.referrals || {}}
        activity={summary.data.activity || []}
        editing={editing}
        form={form}
        setForm={setForm}
        saving={saving}
        message={message}
        onSave={saveProfile}
        onAvatarUpdated={onUserUpdated}
        onEdit={() => {
          setForm({
            fullName: user.fullName,
            username: user.username,
            avatarUrl: user.avatarUrl || "",
          });
          setEditing((current) => !current);
          setMessage("");
        }}
      />
    </StateMessage>
  );
}

function RewardsPage() {
  const summary = useRequest(rewardsApi.summary, {
    balances: { ve: 0, sve: 0, gems: 0, tokens: 0, xp: 0 },
    level: 1,
    nextLevelXp: 1000,
    levelProgress: 0,
    levelProgressPercent: 0,
  });
  const transactions = useRequest(
    (params) => rewardsApi.transactions({ limit: 50, ...params }),
    { items: [], total: 0 },
  );
  const ICONS = { ve: Gem, sve: Star, gems: Sparkles, tokens: Coins, xp: Zap };
  const TONES = {
    ve: "violet",
    sve: "blue",
    gems: "pink",
    tokens: "gold",
    xp: "green",
  };
  const LABELS = {
    ve: "VE",
    sve: "SVE",
    gems: "Gems",
    tokens: "Tokens",
    xp: "XP",
  };
  const [barPct, setBarPct] = useState(0);
  useEffect(() => {
    const t = setTimeout(
      () => setBarPct(summary.data.levelProgressPercent || 0),
      150,
    );
    return () => clearTimeout(t);
  }, [summary.data.levelProgressPercent]);
  return (
    <div className="rw">
      <div className="rw-head vp-rise">
        <div>
          <p className="eyebrow">YOUR VAULT</p>
          <h2>Rewards</h2>
        </div>
        <button
          className="rw-refresh"
          onClick={() => {
            summary.reload();
            transactions.reload();
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <StateMessage {...summary}>
        <section className="vp-wallets" aria-label="Balances">
          {Object.entries(summary.data.balances).map(([key, value], i) => {
            const Icon = ICONS[key] || Coins;
            const total = transactions.data.items.reduce(
              (sum, t) =>
                t.type === key ? sum + (Number(t.amount) || 0) : sum,
              0,
            );
            return (
              <article
                key={key}
                className={`vp-wallet vp-${TONES[key]}`}
                style={{ "--i": i }}
              >
                <span className="vp-wallet-icon">
                  <Icon size={20} />
                </span>
                <strong>{formatNumber(value)}</strong>
                <small>{LABELS[key] || key.toUpperCase()}</small>
                <em>
                  {total >= 0 ? "+" : ""}
                  {formatNumber(total)} earned
                </em>
              </article>
            );
          })}
        </section>
        <section className="vp-card rw-level vp-rise">
          <header>
            <h3>
              <Zap size={16} /> Level {summary.data.level}
            </h3>
            <span>
              {formatNumber(summary.data.levelProgress)} /{" "}
              {formatNumber(summary.data.nextLevelXp)} XP
            </span>
          </header>
          <div
            className="vp-bar"
            role="progressbar"
            aria-valuenow={summary.data.levelProgressPercent}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span style={{ width: `${barPct}%` }} />
          </div>
          <p className="vp-bar-note">
            <span>{summary.data.levelProgressPercent}%</span>
            <span>
              <Zap size={12} />{" "}
              {formatNumber(
                Math.max(
                  summary.data.nextLevelXp -
                    (summary.data.level - 1) * 1000 -
                    summary.data.levelProgress,
                  0,
                ),
              )}{" "}
              XP to Level {summary.data.level + 1}
            </span>
          </p>
        </section>
        <section className="vp-card vp-rise">
          <header>
            <h3>Transactions</h3>
            <select
              aria-label="Filter reward type"
              onChange={(e) =>
                transactions.reload(
                  e.target.value ? { type: e.target.value } : {},
                )
              }
            >
              <option value="">All types</option>
              <option value="ve">VEs</option>
              <option value="sve">SVEs</option>
              <option value="gems">Gems</option>
              <option value="tokens">Tokens</option>
              <option value="xp">XP</option>
            </select>
          </header>
          <StateMessage {...transactions} empty="No reward transactions yet.">
            <div className="record-list rw-tx-list">
              {transactions.data.items.map((item, i) => {
                const Icon = ICONS[item.type] || Coins;
                const credit = item.amount >= 0;
                return (
                  <div
                    className="record-row rw-tx-row"
                    key={item._id}
                    style={{ "--i": i }}
                  >
                    <span className={`rw-tx-icon ${TONES[item.type] || ""}`}>
                      <Icon size={17} />
                    </span>
                    <div className="rw-tx-body">
                      <strong>{item.description}</strong>
                      <span>
                        {formatDate(item.createdAt)} · {item.status}
                      </span>
                    </div>
                    <b
                      className={`rw-tx-amount ${credit ? "credit" : "debit"}`}
                    >
                      {credit ? "+" : ""}
                      {item.amount} {item.type.toUpperCase()}
                    </b>
                  </div>
                );
              })}
            </div>
          </StateMessage>
        </section>
      </StateMessage>
    </div>
  );
}

function AchievementsPage() {
  const all = useRequest(achievementsApi.all, []);
  const mine = useRequest(achievementsApi.mine, []);
  const summary = useRequest(achievementsApi.summary, {
    total: 0,
    unlocked: 0,
    locked: 0,
    completionPercent: 0,
  });
  const unlocked = useMemo(
    () => new Map(mine.data.map((item) => [item.achievement?._id, item])),
    [mine.data],
  );
  const [barPct, setBarPct] = useState(0);
  useEffect(() => {
    const t = setTimeout(
      () => setBarPct(summary.data.completionPercent || 0),
      150,
    );
    return () => clearTimeout(t);
  }, [summary.data.completionPercent]);
  return (
    <div className="ach">
      <div className="rw-head vp-rise">
        <div>
          <p className="eyebrow">MILESTONES</p>
          <h2>Achievements</h2>
        </div>
        <button
          className="rw-refresh"
          onClick={() => {
            all.reload();
            mine.reload();
            summary.reload();
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <StateMessage {...summary}>
        <section className="vp-card ach-summary vp-rise">
          <div className="ach-progress">
            <div className="ach-ring" style={{ "--p": barPct }}>
              <span>
                <b>{summary.data.completionPercent}%</b>
                <small>complete</small>
              </span>
            </div>
            <div className="ach-progress-text">
              <h3>Overall Progress</h3>
              <p>
                You have unlocked <strong>{summary.data.unlocked}</strong> of{" "}
                <strong>{summary.data.total}</strong> achievements — keep going
                to earn them all.
              </p>
              <div className="ach-track">
                <span style={{ width: `${barPct}%` }} />
              </div>
              <small className="ach-track-label">
                {summary.data.unlocked} unlocked · {barPct}% of milestones
                reached
              </small>
            </div>
          </div>
          <div className="ach-nums">
            <div className="ach-stat unlocked">
              <Award size={17} />
              <strong>{summary.data.unlocked}</strong>
              <small>Unlocked</small>
            </div>
            <div className="ach-stat locked">
              <Lock size={17} />
              <strong>{summary.data.locked}</strong>
              <small>Locked</small>
            </div>
            <div className="ach-stat total">
              <Trophy size={17} />
              <strong>{summary.data.total}</strong>
              <small>Total</small>
            </div>
          </div>
        </section>
      </StateMessage>
      <StateMessage {...all} empty="No achievements have been configured yet.">
        <div className="ach-grid">
          {all.data.map((item, i) => {
            const progress = unlocked.get(item._id);
            const target = Math.max(Number(item.target) || 1, 1);
            const current = Math.max(Number(progress?.progress) || 0, 0);
            const isUnlocked = Boolean(progress?.unlockedAt);
            const percent = isUnlocked
              ? 100
              : Math.min(Math.round((current / target) * 100), 100);
            return (
              <article
                key={item._id}
                className={`ach-card ${isUnlocked ? "on" : ""}`}
                style={{ "--i": i }}
              >
                <div className="ach-top">
                  <span className="ach-cat">{item.category || "General"}</span>
                  <span className={`ach-state ${isUnlocked ? "on" : ""}`}>
                    {isUnlocked ? <Check size={13} /> : <Lock size={12} />}
                    {isUnlocked ? "Unlocked" : "Locked"}
                  </span>
                </div>
                <div className="ach-icon">
                  <Trophy size={24} />
                </div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                {!isUnlocked && (
                  <i className="ach-bar">
                    <span style={{ width: `${percent}%` }} />
                  </i>
                )}
                <div className="ach-foot">
                  <small>
                    {isUnlocked
                      ? `Unlocked ${new Date(progress.unlockedAt).toLocaleDateString()}`
                      : `${formatNumber(current)} / ${formatNumber(target)}`}
                  </small>
                  <em>
                    +{item.rewardXp} {(item.rewardType || "xp").toUpperCase()}
                  </em>
                </div>
              </article>
            );
          })}
        </div>
      </StateMessage>
    </div>
  );
}

function ReferralsPage() {
  const summary = useRequest(referralsApi.summary, {
    code: "",
    total: 0,
    successful: 0,
    pending: 0,
    eligibleRewards: 0,
  });
  const list = useRequest(referralsApi.list, { items: [] });
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/register?ref=${summary.data.code}`;
  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div className="rf">
      <div className="rw-head vp-rise">
        <div>
          <p className="eyebrow">GROW YOUR NETWORK</p>
          <h2>Referrals</h2>
        </div>
        <button
          className="rw-refresh"
          onClick={() => {
            summary.reload();
            list.reload();
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <StateMessage {...summary}>
        <section className="vp-card rf-banner vp-rise">
          <div className="rf-banner-icon">
            <Users size={26} />
          </div>
          <div className="rf-banner-body">
            <small>YOUR REFERRAL LINK</small>
            <strong>{link}</strong>
          </div>
          <button
            className="rf-copy"
            type="button"
            onClick={copy}
            disabled={!summary.data.code}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </section>
        <section className="vp-wallets rf-stats">
          {[
            ["Invited", summary.data.total, "violet", Users],
            ["Joined", summary.data.successful, "green", Check],
            ["Pending", summary.data.pending, "gold", Clock3],
            ["VEs Earned", summary.data.eligibleRewards, "pink", Gift],
          ].map(([label, value, tone, Icon], i) => (
            <article
              key={label}
              className={`vp-wallet vp-${tone}`}
              style={{ "--i": i }}
            >
              <span className="vp-wallet-icon">
                <Icon size={18} />
              </span>
              <strong>{formatNumber(value)}</strong>
              <small>{label}</small>
            </article>
          ))}
        </section>
      </StateMessage>
      <section className="vp-card vp-rise">
        <header>
          <h3>Referral history</h3>
          <span className="vp-count">{list.data.items?.length || 0}</span>
        </header>
        <StateMessage
          {...list}
          empty="No referrals yet. Share your link to get started."
        >
          <div className="record-list">
            {list.data.items.map((item) => (
              <div className="record-row" key={item._id}>
                <div>
                  <strong>Referral joined</strong>
                  <span>{formatDate(item.createdAt)}</span>
                </div>
                <b className={item.status === "successful" ? "positive" : ""}>
                  {item.status}
                </b>
              </div>
            ))}
          </div>
        </StateMessage>
      </section>
    </div>
  );
}

function WithdrawalsPage() {
  const summary = useRequest(withdrawalsApi.summary, {
    available: 0,
    pending: 0,
    completed: 0,
    minimum: 10,
  });
  const list = useRequest(withdrawalsApi.list, []);
  const [form, setForm] = useState({
    amount: "",
    payoutMethod: "bank",
    payoutDetails: "",
  });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const available = Number(summary.data.available) || 0;
  const minimum = Number(summary.data.minimum) || 10;
  const amount = Number(form.amount);
  const amountError = !form.amount
    ? "Amount is required."
    : !Number.isFinite(amount) || amount <= 0
      ? "Enter a valid amount greater than 0."
      : amount < minimum
        ? `Enter at least ${minimum} tokens.`
        : amount > available
          ? `Your available balance is ${available} tokens.`
          : "";
  const payoutDetailsError = !form.payoutDetails.trim()
    ? "Payout details are required."
    : form.payoutDetails.trim().length < 2
      ? "Enter at least 2 characters."
      : "";
  const payoutMethodError = !["bank", "paypal"].includes(form.payoutMethod)
    ? "Select a valid payout method."
    : "";
  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setMessageType("");
    if (amountError || payoutMethodError || payoutDetailsError) {
      setMessage(amountError || payoutMethodError || payoutDetailsError);
      return;
    }
    setSubmitting(true);
    try {
      await withdrawalsApi.create({
        amount,
        payoutMethod: form.payoutMethod,
        payoutDetails: form.payoutDetails.trim(),
      });
      setForm({ amount: "", payoutMethod: "bank", payoutDetails: "" });
      setMessage(
        "Withdrawal request submitted successfully. It is now pending admin review.",
      );
      setMessageType("success");
      await Promise.allSettled([summary.reload(), list.reload()]);
    } catch (error) {
      setMessage(getErrorMessage(error));
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="wd">
      <div className="rw-head vp-rise">
        <div>
          <p className="eyebrow">CASH OUT</p>
          <h2>Withdrawals</h2>
        </div>
        <button
          className="rw-refresh"
          onClick={() => {
            summary.reload();
            list.reload();
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <StateMessage {...summary}>
        <section className="vp-wallets wd-stats">
          {[
            ["Available", summary.data.available, "green", Wallet],
            ["Pending", summary.data.pending, "gold", Clock3],
            ["Completed", summary.data.completed, "blue", Check],
            ["Minimum", summary.data.minimum, "violet", Landmark],
          ].map(([label, value, tone, Icon], i) => (
            <article
              key={label}
              className={`vp-wallet vp-${tone}`}
              style={{ "--i": i }}
            >
              <span className="vp-wallet-icon">
                <Icon size={18} />
              </span>
              <strong>{value == null ? "—" : formatNumber(value)}</strong>
              <small>{label}</small>
            </article>
          ))}
        </section>
      </StateMessage>
      <div className="wd-grid">
        <section className="vp-card vp-rise">
          <header>
            <h3>Request withdrawal</h3>
          </header>
          {message && (
            <div
              className={`form-notice ${messageType === "success" ? "success-notice" : ""}`}
              role={messageType === "error" ? "alert" : "status"}
            >
              {message}
            </div>
          )}
          <form className="auth-form" onSubmit={submit} noValidate>
            <label>
              Amount
              <input
                type="number"
                min={minimum}
                max={available}
                step="0.01"
                value={form.amount}
                onChange={(e) => {
                  setForm({ ...form, amount: e.target.value });
                  setMessage("");
                  setMessageType("");
                }}
                required
                aria-invalid={Boolean(amountError)}
                aria-describedby="withdrawal-amount-help"
              />
              <span
                className={
                  amountError ? "input-help input-help-error" : "input-help"
                }
                id="withdrawal-amount-help"
              >
                {amountError ||
                  `Minimum ${minimum} tokens · Available ${available} tokens`}
              </span>
            </label>
            <label>
              Payout method
              <select
                value={form.payoutMethod}
                onChange={(e) =>
                  setForm({ ...form, payoutMethod: e.target.value })
                }
                aria-invalid={Boolean(payoutMethodError)}
              >
                <option value="bank">Bank transfer</option>
                <option value="paypal">PayPal</option>
              </select>
            </label>
            <label>
              Payout details
              <input
                value={form.payoutDetails}
                onChange={(e) => {
                  setForm({ ...form, payoutDetails: e.target.value });
                  setMessage("");
                  setMessageType("");
                }}
                placeholder="Account or wallet details"
                required
                minLength="2"
                maxLength="300"
                aria-invalid={Boolean(payoutDetailsError)}
              />
              <span
                className={
                  payoutDetailsError
                    ? "input-help input-help-error"
                    : "input-help"
                }
              >
                {payoutDetailsError ||
                  "Use demo bank or PayPal details for testing."}
              </span>
            </label>
            <button className="vp-btn" type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit request"}
            </button>
          </form>
        </section>
        <section className="vp-card vp-rise">
          <header>
            <h3>Withdrawal history</h3>
            <span className="vp-count">{list.data.length}</span>
          </header>
          <StateMessage {...list} data={list.data} empty="No withdrawal requests yet.">
            <div className="record-list">
              {list.data.map((item) => (
                <div className="record-row wd-row" key={item._id}>
                  <span className="wd-row-icon">
                    {item.payoutMethod === "paypal" ? <Wallet size={16} /> : <Landmark size={16} />}
                  </span>
                  <div className="wd-row-body">
                    <strong>{item.referenceId}</strong>
                    <span>
                      {formatNumber(item.amount)} tokens · {item.payoutMethod === "paypal" ? "PayPal" : "Bank transfer"} · {formatDate(item.createdAt)}
                    </span>
                    {item.status === "rejected" && item.rejectionReason && (
                      <em>Reason: {item.rejectionReason}</em>
                    )}
                  </div>
                  <span className={`status-pill ${item.status}`}>{item.status}</span>
                </div>
              ))}
            </div>
          </StateMessage>
        </section>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [captchaPassed, setCaptchaPassed] = useState(
    () => sessionStorage.getItem("veloop_captcha") === "1",
  );
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    // Restore bearer token (fallback for browsers that block third-party cookies)
    const savedToken = localStorage.getItem("veloop_token");
    if (savedToken) {
      api.defaults.headers.common.Authorization = `Bearer ${savedToken}`;
    }
    authApi
      .getCurrentUser()
      .then((response) => setUser(response.data.data))
      .catch(() => {
        localStorage.removeItem("veloop_token");
        delete api.defaults.headers.common.Authorization;
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);
  if (loading)
    return (
      <main className="loading-screen">Loading your VELOop profile...</main>
    );
  if (!user)
    return (
      <AuthFlow
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setCaptchaPassed(false);
        }}
      />
    );
  if (!captchaPassed)
    return (
      <CaptchaPage
        onVerified={() => {
          sessionStorage.setItem("veloop_captcha", "1");
          setCaptchaPassed(true);
        }}
      />
    );
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/*"
          element={
            <DashboardLayout
              user={user}
              onUserUpdated={setUser}
              onLogout={async () => {
                await authApi.logout();
                localStorage.removeItem("veloop_token");
                delete api.defaults.headers.common.Authorization;
                setUser(null);
                setCaptchaPassed(false);
                sessionStorage.removeItem("veloop_captcha");
              }}
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
