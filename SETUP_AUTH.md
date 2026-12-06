# Phase 2 Authentication Setup — Complete These Steps Locally

The Phase 2 database and authentication code are complete, but `.env.local` is missing required secrets for sign-in to work. **Complete these steps on your machine before testing the login page.**

## Required Variables

1. **APP_PASSWORD** — your single-user access password (any strong password you choose)
2. **SESSION_SECRET** — high-entropy random secret (≥32 characters)
3. **APP_URL** — `http://localhost:3000` for local development

## How to Set Them

### Option 1: Manual Edit (Recommended)

Open `.env.local` in a text editor and fill in:

```env
APP_PASSWORD=your-strong-password-here
SESSION_SECRET=generate-a-secret-below
APP_URL=http://localhost:3000
```

### Option 2: Generate SESSION_SECRET

Run this command to generate a 48-character random secret, then paste the output into `.env.local`:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Example output: `x7Kp9mR3...` (48 characters)

### Option 3: PowerShell One-Liner (Windows)

```powershell
$secret = node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
Add-Content .env.local "SESSION_SECRET=$secret"
```

Then manually add `APP_PASSWORD` and `APP_URL` lines.

## After Setting the Variables

1. Restart the dev server: `npm run dev`
2. Navigate to `http://localhost:3000/login`
3. Sign in with the password you set in `APP_PASSWORD`

## Security Notes

- **Never commit `.env.local`** — it is already in `.gitignore`
- **SESSION_SECRET must be ≥32 characters** — shorter values will fail Zod validation
- **APP_PASSWORD is not stored in the database** — it is validated in memory using constant-time comparison
- **Sessions expire after 24 hours** — users must re-authenticate daily
- The code already implements all Phase 2 security requirements (CSRF/origin checks, rate limiting, secure cookies); it is simply waiting for these secrets to be configured.

---

**Once you have set these variables, Phase 2 is fully operational.** All tests pass, the build succeeds, and the migration has been applied to Neon. The login page and protected dashboard are ready for use.