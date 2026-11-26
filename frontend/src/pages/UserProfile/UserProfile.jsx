import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  Camera,
  Check,
  Clapperboard,
  Coins,
  Copy,
  Crown,
  Flame,
  Gem,
  Gift,
  Landmark,
  Lock,
  Medal,
  Pencil,
  Repeat2,
  Rocket,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import {
  authApi,
  profileApi,
  referralsApi,
  rewardsApi,
  withdrawalsApi,
} from "../../services/api";
import { getErrorMessage } from "../../utils";
import heroArt from "../../assets/hero.png";

/* ---------------- config ---------------- */

const WALLET = [
  ["ve", "VE", "Energy", Gem, "violet"],
  ["sve", "SVE", "Super VE", Star, "blue"],
  ["gems", "Gems", "Premium", Sparkles, "pink"],
  ["tokens", "Tokens", "Payout", Coins, "gold"],
  ["xp", "XP", "Level up", Zap, "green"],
];

const ACTIONS = [
  ["Watch Ads", "Earn VEs", Clapperboard, null, "violet"],
  ["Daily Streak", "Keep it alive", Flame, null, "gold"],
  ["Exchange", "Swap assets", Repeat2, "/rewards", "blue"],
  ["Payout", "Cash out", Landmark, "/withdrawals", "green"],
];

const LEVEL_TIERS = [
  { at: 1, name: "Rookie", Icon: Rocket },
  { at: 3, name: "Riser", Icon: Medal },
  { at: 6, name: "Pro", Icon: Target },
  { at: 10, name: "Elite", Icon: Crown },
];

/* ---------------- helpers ---------------- */

function tierOf(level) {
  return (
    [...LEVEL_TIERS].reverse().find((t) => level >= t.at) || LEVEL_TIERS[0]
  );
}

function rewardBadge(type) {
  const map = {
    ve: ["VE", "violet"],
    sve: ["SVE", "blue"],
    gems: ["Gem", "pink"],
    tokens: ["Tok", "gold"],
    xp: ["XP", "green"],
  };
  return map[type] || ["+", "green"];
}

function resolveAvatar(url) {
  if (!url) return "";
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  // Files uploaded from the device live on the API server; resolve relative
  // /uploads/... paths against the API origin, not the frontend origin.
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
  const origin = new URL(base, window.location.origin).origin;
  return url.startsWith("/") ? `${origin}${url}` : `${origin}/${url}`;
}

function AvatarPicker({ avatarUrl, onUploaded, onRemoved }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(() => resolveAvatar(avatarUrl));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const latestUrl = useRef(avatarUrl);
  useEffect(() => {
    latestUrl.current = avatarUrl;
    setPreview(resolveAvatar(avatarUrl));
  }, [avatarUrl]);
  async function choose(file) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG, WEBP or GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image is too large — max 5 MB.");
      return;
    }
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const response = await authApi.uploadAvatar(file);
      const next = resolveAvatar(response.data.data.avatarUrl);
      setPreview(next);
      latestUrl.current = next;
      onUploaded?.(response.data.data);
    } catch (uploadError) {
      setPreview(resolveAvatar(latestUrl.current));
      setError(getErrorMessage(uploadError));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setError("");
    setBusy(true);
    try {
      const response = await authApi.removeAvatar();
      setPreview("");
      latestUrl.current = "";
      onRemoved?.(response.data.data);
    } catch (removeError) {
      setPreview(resolveAvatar(latestUrl.current));
      setError(getErrorMessage(removeError));
    } finally {
      setBusy(false);
    }
  }
  const isUploaded = !!(avatarUrl || "").startsWith("/uploads/avatars/");
  return (
    <div className="vp-avatar-pick">
      <div className={`vp-pick-frame ${busy ? "busy" : ""}`}>
        {preview ? (
          <img src={preview} alt="Avatar preview" />
        ) : (
          <UserRound size={34} />
        )}
        <button
          type="button"
          className="vp-pick-btn"
          title="Upload picture from your device"
          aria-label="Upload picture from your device"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Camera size={14} />
        </button>
      </div>
      <div className="vp-pick-meta">
        <strong>Profile picture</strong>
        <small>
          JPG, PNG, WEBP or GIF · max 5 MB · stored securely in your MongoDB
          account — the image file itself never leaves your own server.
        </small>
        <div className="vp-pick-actions">
          <button
            type="button"
            className="vp-pick-cta"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            <Camera size={14} /> {preview ? "Change picture" : "Add from device"}
          </button>
          {preview && (
            <button
              type="button"
              className="vp-pick-delete"
              onClick={remove}
              disabled={busy}
              title="Delete profile picture"
            >
              <Trash2 size={14} /> Delete picture
            </button>
          )}
        </div>
        {isUploaded && (
          <small className="vp-pick-hint">
            Uploaded picture — saved on the API server and linked to your
            account in MongoDB.
          </small>
        )}
        {error && <em className="vp-pick-error">{error}</em>}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}

function useCountUp(target) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / 900, 1);
      setValue(Math.round(end * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value.toLocaleString();
}

/* ---------------- pieces ---------------- */

function WalletCard({ label, sub, Icon, tone, value, index }) {
  const shown = useCountUp(value);
  return (
    <article className={`vp-wallet vp-${tone}`} style={{ "--i": index }}>
      <span className="vp-wallet-icon">
        <Icon size={20} />
      </span>
      <strong>{shown}</strong>
      <small>{label}</small>
      <em>{sub}</em>
    </article>
  );
}

function Copyable({ label, value }) {
  const [done, setDone] = useState(false);
  const timer = useRef();
  const copy = async () => {
    if (!value || !navigator.clipboard) return;
    await navigator.clipboard.writeText(value);
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1500);
  };
  return (
    <button
      type="button"
      className="vp-chip"
      onClick={copy}
      title={`Copy ${label}`}
    >
      {label} <b>{value ? String(value).slice(-8).toUpperCase() : "—"}</b>
      {done ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

function AchievementCard({ a, index }) {
  const target = Math.max(Number(a.target) || 1, 1);
  const unlocked = Boolean(a.progress?.unlockedAt);
  const p = unlocked
    ? 100
    : Math.min(
        Math.round(((Number(a.progress?.progress) || 0) / target) * 100),
        100,
      );
  const [rt, rtTone] = rewardBadge(a.rewardType);
  return (
    <article
      className={`vp-badge ${unlocked ? "on" : ""}`}
      style={{ "--i": index }}
    >
      <div className="vp-ring" style={{ "--p": p }}>
        <span>{unlocked ? <Trophy size={20} /> : <Lock size={16} />}</span>
      </div>
      <b>{a.name}</b>
      <small>{unlocked ? "Unlocked" : `${p}%`}</small>
      {!unlocked && (
        <i className="vp-badge-bar">
          <span style={{ width: `${p}%` }} />
        </i>
      )}
      <em className={`vp-${rtTone}`}>
        +{unlocked ? a.rewardXp : a.rewardXp} {rt}
      </em>
    </article>
  );
}

/* ---------------- page ---------------- */

export default function UserProfile({
  profile,
  rewards = {},
  levelProgress = {},
  achievements = {},
  referrals = {},
  activity = [],
  editing,
  form,
  setForm,
  onEdit,
  onSave,
  onAvatarUpdated,
  saving,
  message,
}) {
  const level = levelProgress.currentLevel || 1;
  const pct = Math.max(
    0,
    Math.min(Number(levelProgress.progressPercent) || 0, 100),
  );
  const xpNow = Number(levelProgress.currentXp) || 0;
  const xpNext = Number(levelProgress.nextLevelXp) || 1000;
  const tier = tierOf(level);
  const { Icon: TierIcon } = tier;
  const levels = [Math.max(level - 1, 1), level, level + 1, level + 2].filter(
    (v, i, a) => a.indexOf(v) === i,
  );
  const items = (achievements.items || []).slice(0, 8);
  const [barPct, setBarPct] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setBarPct(pct), 150);
    return () => clearTimeout(t);
  }, [pct]);

  return (
    <div className="vp">
      {/* ---------- hero ---------- */}
      <section className="vp-hero vp-rise">
        <div className="vp-glow" aria-hidden="true" />
        <img className="vp-hero-art" src={heroArt} alt="" aria-hidden="true" />
        <div className="vp-avatar">
          {profile?.avatarUrl ? (
            <img src={resolveAvatar(profile.avatarUrl)} alt="" />
          ) : (
            <UserRound size={38} />
          )}
          <i />
        </div>
        <div className="vp-id">
          <h2>
            {profile?.fullName || "Member"}{" "}
            <BadgeCheck
              className="vp-verified"
              size={20}
              aria-label="Verified"
            />
          </h2>
          <div className="vp-chips">
            <Copyable label="ID" value={profile?.userId || profile?.id} />
            <span className="vp-chip vp-mute">
              @{profile?.username || "user"}
            </span>
            <span className="vp-chip vp-level">
              <TierIcon size={13} /> Lv {level} · {tier.name}
            </span>
          </div>
        </div>
        <div className="vp-hero-side">
          <div className="vp-tier">
            <TierIcon size={26} />
            <div>
              <b>{tier.name}</b>
              <small>Level {level}</small>
            </div>
          </div>
          <button className="vp-edit" type="button" onClick={onEdit}>
            {editing ? <X size={16} /> : <Pencil size={16} />}
            <span>{editing ? "Close" : "Edit"}</span>
          </button>
        </div>
      </section>

      {message && (
        <div className="vp-toast" role="status">
          {message}
        </div>
      )}
      {editing && (
        <form className="vp-card vp-form vp-rise" onSubmit={onSave} noValidate>
          <header className="vp-form-head">
            <h3>
              <Pencil size={15} /> Edit profile
            </h3>
            <small>Update your details, then press Save.</small>
          </header>
          <div className="vp-form-avatar">
            <AvatarPicker
              avatarUrl={form.avatarUrl || profile?.avatarUrl || ""}
              onUploaded={(updatedUser) => {
                setForm({ ...form, avatarUrl: updatedUser.avatarUrl });
                onAvatarUpdated?.(updatedUser);
              }}
              onRemoved={(updatedUser) => {
                setForm({ ...form, avatarUrl: "" });
                onAvatarUpdated?.(updatedUser);
              }}
            />
            <label className="vp-form-switch">
              <small>Or use an online image URL</small>
              <input
                aria-label="Avatar URL"
                placeholder="https://example.com/photo.jpg"
                type="url"
                value={form.avatarUrl && form.avatarUrl.startsWith("/uploads") ? "" : form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                maxLength="500"
              />
            </label>
          </div>
          <div className="vp-form-fields">
            <label className="vp-field">
              <small>Full name</small>
              <input
                aria-label="Full name"
                placeholder="Full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                minLength="2"
                maxLength="100"
                required
              />
            </label>
            <label className="vp-field">
              <small>Username</small>
              <input
                aria-label="Username"
                placeholder="Username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                pattern="[a-zA-Z0-9_]{3,30}"
                required
              />
            </label>
            <div className="vp-form-actions">
              <button className="vp-btn" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ---------- wallet ---------- */}
      <section className="vp-wallets" aria-label="Wallet">
        {WALLET.map(([key, label, sub, Icon, tone], i) => (
          <WalletCard
            key={key}
            label={label}
            sub={sub}
            Icon={Icon}
            tone={tone}
            value={rewards[key]}
            index={i}
          />
        ))}
      </section>

      {/* ---------- level + actions ---------- */}
      <section className="vp-card vp-level-card vp-rise">
        <header>
          <h3>
            <Zap size={16} /> Level Progression
          </h3>
          <span>
            {xpNow.toLocaleString()} / {xpNext.toLocaleString()} XP
          </span>
        </header>
        <div
          className="vp-bar"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <span style={{ width: `${barPct}%` }} />
        </div>
        <p className="vp-bar-note">
          <span>{pct}%</span>
          <span>
            <Zap size={12} /> {Math.max(xpNext - xpNow, 0).toLocaleString()} XP
            to Level {level + 1}
          </span>
        </p>
        <div className="vp-level-row">
          <ol className="vp-levels">
            {levels.map((n) => (
              <li
                key={n}
                className={n < level ? "done" : n === level ? "now" : ""}
              >
                <span>
                  {n < level ? (
                    <Check size={14} />
                  ) : n > level ? (
                    <Lock size={12} />
                  ) : (
                    n
                  )}
                </span>
                <small>Lv {n}</small>
              </li>
            ))}
          </ol>
          <div className="vp-next-reward">
            <Gift size={16} />
            <div>
              <b>Next level</b>
              <small>+Bonus VEs & Gems</small>
            </div>
          </div>
        </div>
      </section>

      <section className="vp-actions" aria-label="Quick actions">
        {ACTIONS.map(([label, sub, Icon, to, tone], i) => {
          const body = (
            <>
              <span className="vp-action-icon">
                <Icon size={22} />
              </span>
              <b>{label}</b>
              <small>{sub}</small>
              {!to && <em>Soon</em>}
            </>
          );
          return to ? (
            <Link
              key={label}
              to={to}
              className={`vp-action vp-${tone} vp-rise`}
              style={{ "--i": i }}
            >
              {body}
            </Link>
          ) : (
            <button
              key={label}
              type="button"
              disabled
              className={`vp-action vp-${tone} vp-rise`}
              style={{ "--i": i }}
            >
              {body}
            </button>
          );
        })}
      </section>

      {/* ---------- activity ---------- */}
      <div className="vp-grid">
        <section className="vp-card vp-rise">
          <header>
            <h3>Recent Activity</h3>
            <span className="vp-count">{activity.length}</span>
          </header>
          {activity.length === 0 ? (
            <p className="vp-empty">Nothing yet</p>
          ) : (
            <ul className="vp-list">
              {activity.map((a) => {
                const pos = Number(a.amount) >= 0;
                return (
                  <li key={a.id || a._id}>
                    <span className={pos ? "in" : "out"}>
                      {pos ? (
                        <ArrowDownLeft size={15} />
                      ) : (
                        <ArrowUpRight size={15} />
                      )}
                    </span>
                    <div>
                      <b>{a.description || "Activity"}</b>
                      <small>
                        {a.createdAt
                          ? new Date(a.createdAt).toLocaleDateString()
                          : "—"}
                      </small>
                    </div>
                    <strong className={pos ? "in" : "out"}>
                      {pos ? "+" : ""}
                      {Number(a.amount || 0).toLocaleString()}{" "}
                      <small>{String(a.asset || "").toUpperCase()}</small>
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="vp-card vp-ref-card vp-rise">
          <header>
            <h3>Referral Snapshot</h3>
            <Star size={15} className="vp-star" />
          </header>
          <div className="vp-ref-grid">
            <div>
              <strong>{referrals.successful || 0}</strong>
              <small>Joined</small>
            </div>
            <div>
              <strong>{referrals.pending || 0}</strong>
              <small>Pending</small>
            </div>
            <div>
              <strong>{(referrals.rewardsEarned || 0).toLocaleString()}</strong>
              <small>VEs earned</small>
            </div>
          </div>
          <Copyable label="Code" value={referrals.code} />
        </section>
      </div>

      {/* ---------- achievements ---------- */}
      <section className="vp-card vp-rise">
        <header>
          <h3>
            <Trophy size={16} /> Achievements
          </h3>
          <span className="vp-count">
            {achievements.unlocked || 0}/{achievements.total || 0}
          </span>
        </header>
        {items.length === 0 ? (
          <p className="vp-empty">No badges yet</p>
        ) : (
          <div className="vp-badges">
            {items.map((a, i) => (
              <AchievementCard key={a._id} a={a} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
