# Deployment Instructions

## Prerequisites
1. GitHub Account
2. Vercel Account (free - https://vercel.com/signup)
3. PostgreSQL Database (Vercel Postgres, Supabase, or your own)

## Step 1: Push to GitHub

```bash
# Add GitHub remote (replace with your repo)
git remote add origin https://github.com/YOUR_USERNAME/campus-platform.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy to Vercel (Web UI - Easiest)

1. Go to https://vercel.com
2. Click "Add New" → "Project"
3. Select "Import Git Repository"
4. Paste: `https://github.com/YOUR_USERNAME/campus-platform.git`
5. Click "Import"
6. Add Environment Variables:
   - `DATABASE_URL` = Your PostgreSQL connection string
   - `AUTH_SECRET` = Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
   - `NEXT_PUBLIC_APP_URL` = Your Vercel domain (e.g., https://campus.vercel.app)
   - `QR_SIGNING_SECRET` = Random string for QR signing
7. Click "Deploy"

## Step 3: Set Up Database

After deployment:

```bash
# In your project directory
vercel env pull  # Pulls Vercel env vars locally

npm run db:deploy  # Apply database migrations
npm run db:seed    # Optional: seed sample data
```

## Environment Variables Required for Production

- `DATABASE_URL` - PostgreSQL connection (REQUIRED)
- `AUTH_SECRET` - Long random string (REQUIRED)
- `NEXT_PUBLIC_APP_URL` - Your deployment URL (REQUIRED)
- `QR_SIGNING_SECRET` - Random secret (REQUIRED)
- `GOOGLE_CLIENT_ID` - Google OAuth (optional)
- `GOOGLE_CLIENT_SECRET` - Google OAuth (optional)
- `RESEND_API_KEY` - Email service (optional)
- `S3_*` variables - File storage (optional)
- `UPSTASH_REDIS_*` - Rate limiting (optional)

## Verify Deployment

1. Check Vercel dashboard for build status
2. Visit your deployed URL
3. Test login/register flows
4. Check Vercel logs for any errors

## Tips

- The app will work without external services (S3, Resend, Upstash) but with limited functionality
- Database is required - the app cannot run without it
- Minimum required vars: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `QR_SIGNING_SECRET`

See DEPLOYMENT.md for more details.
