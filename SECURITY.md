# Security

## Application security

- Passwords are hashed with bcrypt and never returned.
- JWTs are stored in an HTTP-only cookie and protected by `SameSite`/`Secure` settings in production.
- Helmet, CORS, JSON size limits, and authentication rate limiting are enabled.
- Feature APIs derive the user from verified authentication and scope every query to that user.
- Admin routes require both authentication and the `admin` role.
- Reward adjustments and withdrawal status changes create audit records with reason and before/after status.
- Balances and minimum withdrawal validation are enforced on the backend.

Set a long random `JWT_SECRET`, use a protected production MongoDB connection, and never commit `.env` files.

## Repository security

### 1. Secret hygiene (enforced)

- Real `.env` files, key files (`*.pem`, `*.key`, `*.crt`, `*.p12`, `*.pfx`), `secrets.json`,
  `credentials.json` and QA scripts that contain live credentials are gitignored.
- A local `pre-commit` hook (`.git/hooks/pre-commit`) **rejects any commit that stages a secret file**.
- Only sanitised `.env.example` templates are allowed in the repo.
- Real configuration values belong in local `.env` files or your hosting platform's secret settings
  (Vercel / Render / Atlas), never in git.

### 2. Past leak remediation

Secrets (`backend/.env`, `frontend/.env` with the MongoDB URI, JWT secret and admin seed password)
were once committed. They have been removed from the **entire git history** with
`git filter-repo --invert-paths --path backend/.env --path frontend/.env`.

**After any history rewrite, the leaked values must be treated as compromised and rotated:**

- MongoDB Atlas user password (Atlas → Database Access → Edit user → Edit Password).
- `JWT_SECRET` (generate with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`).
- Admin seed / admin account password.
- Any hosting-platform secrets that were in the leaked files.

### 3. GitHub repository protection (do these once on github.com)

GitHub does not support "prevent clones" — anyone who can _see_ a repository can clone it.
Real protection = **restrict who can see the repo**:

1. **Make the repo private** (Settings → General → Danger Zone → _Change visibility_ → Private).
   This is the single most effective measure: private repos cannot be cloned by anyone
   without granted access.
2. **Restrict access to only you**: Settings → Collaborators → make sure nobody else is added,
   and Settings → Collaborators → _Outside collaborators_ is empty.
3. **Protect the branch**: Settings → Branches → Add rule for `main` →
   require pull request reviews (if you ever add collaborators), disallow force pushes and deletions.
4. **Enable 2FA** on your GitHub account (Settings → Password and authentication).
5. **Enable Secret Scanning + Push Protection** (Settings → Code security and analysis →
   Secret scanning → Enable, plus _Push protection_) — GitHub will block pushes that contain
   API keys/credentials.
6. **Remove deploy keys / fine-grained tokens** you no longer use
   (Settings → Deploy keys, Settings → Developer settings → Personal access tokens).
7. **Audit third-party OAuth app access** (Settings → Applications → Installed GitHub Apps).
8. If secrets were leaked while the repo was public: also open a ticket with
   GitHub Support to purge cached views of deleted files, and rotate the credentials as in §2.

### 4. Keep local state safe

- Never push without the pre-commit hook in place (it is part of `.git/hooks` in this clone;
  new clones should copy it or install `husky` to enforce it team-wide).
- Keep `node_modules` out of git (already ignored) — it ships third-party README/docs only.
- Do not paste real credentials into Postman collections that are committed (`postman/`
  folder must use environment variables, not literal tokens).
