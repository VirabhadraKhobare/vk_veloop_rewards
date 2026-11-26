/**
 * vloop — brand wordmark.
 * Lowercase "vloop" with a gradient "v" (Virabhadra) and a glowing
 * loop-dot (the rewards loop). Same mark everywhere: sidebar, drawer,
 * login card, captcha.
 */
export default function Wordmark({ size = "md" }) {
  return (
    <span className={`wordmark wordmark-${size}`}>
      <span className="wordmark-v">v</span>
      <span className="wordmark-rest">loop</span>
      <span className="wordmark-dot" aria-hidden="true" />
    </span>
  );
}
