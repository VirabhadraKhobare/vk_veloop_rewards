import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Lightbulb,
  RefreshCw,
  Shield,
  ShieldAlert,
  Timer,
} from "lucide-react";
import "./CaptchaPage.css";

/* ── Challenge generators (interactive, selectable — no typing) ── */

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

const CATS = {
  animals: ["🐶", "🐱", "🦊", "🐼", "🦁", "🐸", "🐵", "🐰", "🐻", "🐯"],
  fruits: ["🍎", "🍌", "🍇", "🍓", "🍑", "🍍", "🥝", "🍉", "🍒", "🥑"],
  vehicles: ["🚗", "🚕", "🚌", "🏎️", "🚓", "🚑", "🚒", "🚚", "🏍️", "✈️"],
  nature: ["🌳", "🌻", "🌵", "🌴", "🍁", "🌸", "🌊", "⛰️", "🌈", "🍀"],
};
const CAT_LABEL = {
  animals: "animals",
  fruits: "fruits",
  vehicles: "vehicles",
  nature: "plants & nature",
};

function makeTileChallenge() {
  const target = pick(Object.keys(CATS));
  const pool = Object.keys(CATS).filter((c) => c !== target);
  const decoys = CATS[pick(pool)];
  const answers = shuffle(CATS[target]).slice(0, 3);
  const total = shuffle([...answers, ...shuffle(decoys).slice(0, 6)]);
  return {
    kind: "tiles",
    emoji: "🎯",
    prompt: `Select all ${CAT_LABEL[target]}`,
    tiles: total,
    isAnswer: (tile) => CATS[target].includes(tile),
  };
}

function makeOddChallenge() {
  const emoji = pick(Object.values(CATS).flat());
  let other = pick(Object.values(CATS).flat());
  while (other === emoji) other = pick(Object.values(CATS).flat());
  const tiles = Array.from({ length: 9 }, () => emoji);
  tiles[rand(9)] = other;
  return {
    kind: "tiles",
    emoji: "🔍",
    prompt: "Pick the one that is different",
    tiles,
    isAnswer: (tile) => tile === other,
  };
}

function makeCountChallenge() {
  const emoji = pick(CATS.fruits.concat(CATS.animals));
  const count = 2 + rand(4);
  const others = shuffle(
    Object.values(CATS)
      .flat()
      .filter((e) => e !== emoji),
  ).slice(0, 6);
  const tiles = shuffle([
    emoji,
    emoji,
    ...Array(count - 2).fill(emoji),
    ...others,
  ]);
  return {
    kind: "tiles",
    emoji: "🧮",
    prompt: `Select every ${emoji}`,
    tiles,
    isAnswer: (tile) => tile === emoji,
  };
}

const GENERATORS = [
  makeTileChallenge,
  makeTileChallenge,
  makeOddChallenge,
  makeCountChallenge,
];
const TOTAL_STEPS = 3;
const STEP_SECONDS = 30;

function generateStep() {
  return pick(GENERATORS)();
}

/* ── Component ── */

export default function CaptchaPage({ onVerified }) {
  const [step, setStep] = useState(0);
  const [challenge, setChallenge] = useState(() => generateStep());
  const [selected, setSelected] = useState([]);
  const [status, setStatus] = useState("playing"); // playing | success | locked
  const [shakeTile, setShakeTile] = useState(null);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(STEP_SECONDS);
  const [hints, setHints] = useState(1);
  const [hintTile, setHintTile] = useState(null);
  const timerRef = useRef(null);

  const regenerate = useCallback(() => {
    setChallenge(generateStep());
    setSelected([]);
    setHintTile(null);
    setError("");
    setSeconds(STEP_SECONDS);
  }, []);

  /* countdown per step */
  useEffect(() => {
    if (status !== "playing") return undefined;
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          setStatus("locked");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerRef.current);
  }, [status, step]);

  const answers = useMemo(
    () =>
      challenge.tiles.reduce(
        (acc, tile, index) =>
          challenge.isAnswer(tile) ? [...acc, index] : acc,
        [],
      ),
    [challenge],
  );

  function toggleTile(index) {
    if (status !== "playing") return;
    setError("");
    setHintTile(null);
    setSelected((cur) =>
      cur.includes(index) ? cur.filter((i) => i !== index) : [...cur, index],
    );
  }

  function useHint() {
    if (hints <= 0) return;
    const remaining = answers.filter((i) => !selected.includes(i));
    if (!remaining.length) return;
    setHints((h) => h - 1);
    setHintTile(pick(remaining));
    window.setTimeout(() => setHintTile(null), 2000);
  }

  function submit() {
    if (!selected.length) {
      setError("Select at least one tile to continue.");
      return;
    }
    const correct =
      answers.every((i) => selected.includes(i)) &&
      selected.every((i) => answers.includes(i));
    if (correct) {
      if (step + 1 >= TOTAL_STEPS) {
        setStatus("success");
      } else {
        setShakeTile(null);
        setStep((s) => s + 1);
        setChallenge(generateStep());
        setSelected([]);
        setSeconds(STEP_SECONDS);
      }
    } else {
      setError("Not quite right — try again!");
      setShakeTile(pick(selected));
      window.setTimeout(() => setShakeTile(null), 500);
      setSelected([]);
    }
  }

  /* confetti pieces for success */
  const confetti = useMemo(
    () =>
      ["🎉", "✨", "💎", "⭐", "🎊", "💫"].map((e, i) => (
        <span
          key={i}
          className="cap-confetti"
          style={{ left: `${30 + i * 8}%`, animationDelay: `${i * 0.12}s` }}
        >
          {e}
        </span>
      )),
    [],
  );

  return (
    <main className="cap-shell">
      <div className="cap-bg" aria-hidden="true">
        <span className="cap-orb o1" />
        <span className="cap-orb o2" />
        <span className="cap-orb o3" />
      </div>

      <section className="cap-card" aria-live="polite">
        {status === "playing" && (
          <>
            <header className="cap-head">
              <div className="cap-shield" aria-hidden="true">
                <Shield size={30} />
              </div>
              <p className="cap-brand">
                VELO<b>op</b> · Security check
              </p>
              <h1>Prove you&apos;re human</h1>
              <p>Quick interactive check — no typing required.</p>
            </header>

            <div className="cap-meta">
              <div
                className="cap-steps"
                aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}
              >
                {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                  <span
                    key={i}
                    className={`cap-step ${i < step ? "done" : ""} ${i === step ? "current" : ""}`}
                  />
                ))}
              </div>
              <span className={`cap-timer ${seconds <= 10 ? "low" : ""}`}>
                <Timer size={14} /> {seconds}s
              </span>
            </div>

            {error && (
              <div className="cap-error" role="alert">
                <ShieldAlert size={16} /> {error}
              </div>
            )}

            <div className="cap-challenge">
              <p className="cap-prompt">
                <span className="cap-emoji" aria-hidden="true">
                  {challenge.emoji}
                </span>
                {challenge.prompt}
              </p>
              <div
                className={`cap-grid ${challenge.tiles.length <= 4 ? "four" : ""}`}
                role="group"
                aria-label={challenge.prompt}
              >
                {challenge.tiles.map((tile, i) => (
                  <button
                    key={`${step}-${i}-${tile}`}
                    type="button"
                    className={[
                      "cap-tile",
                      selected.includes(i) ? "selected" : "",
                      shakeTile === i ? "wrong" : "",
                      hintTile === i ? "hit" : "",
                    ].join(" ")}
                    style={{
                      animation:
                        i < 9 ? `cap-rise .35s ${i * 0.04}s both` : undefined,
                    }}
                    onClick={() => toggleTile(i)}
                    aria-pressed={selected.includes(i)}
                    aria-label={`Option ${i + 1}: ${tile}`}
                  >
                    {tile}
                  </button>
                ))}
              </div>
            </div>

            <footer className="cap-foot">
              <span className="cap-hint">
                <Lightbulb size={14} /> {hints} hint{hints === 1 ? "" : "s"}{" "}
                left
              </span>
              <div className="cap-actions">
                <button
                  className="cap-btn"
                  type="button"
                  onClick={regenerate}
                  title="New challenge"
                >
                  <RefreshCw size={15} /> New
                </button>
                <button
                  className="cap-btn"
                  type="button"
                  onClick={useHint}
                  disabled={hints <= 0}
                >
                  <Lightbulb size={15} /> Hint
                </button>
                <button
                  className="cap-btn primary"
                  type="button"
                  onClick={submit}
                >
                  <Check size={16} /> Verify
                </button>
              </div>
            </footer>
          </>
        )}

        {status === "success" && (
          <div className="cap-success">
            {confetti}
            <div className="cap-check" aria-hidden="true">
              <Check size={44} strokeWidth={3} />
            </div>
            <h2>Verification complete!</h2>
            <p>You&apos;re confirmed human. Taking you to your rewards…</p>
            <button
              className="cap-btn primary"
              type="button"
              onClick={onVerified}
            >
              Enter VELOop
            </button>
          </div>
        )}

        {status === "locked" && (
          <div className="cap-lock">
            <div className="cap-shield" aria-hidden="true">
              <ShieldAlert size={30} />
            </div>
            <h2>Time&apos;s up</h2>
            <p>The challenge expired. Give it another go.</p>
            <button
              className="cap-btn primary"
              type="button"
              onClick={() => {
                setStep(0);
                setHints(1);
                setStatus("playing");
                regenerate();
              }}
            >
              <RefreshCw size={15} /> Try again
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
