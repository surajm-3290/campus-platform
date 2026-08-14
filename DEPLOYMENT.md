# Campus Platform - Deployment Guide

## Prerequisites

1. **GitHub Account** - Repository hosting
2. **Vercel Account** - Free deployment platform (https://vercel.com)
3. **PostgreSQL Database** - For production data
4. **Environment Variables** - See `.env.example`

## Step 1: Push to GitHub

```bash
# Create a new repository on GitHub (don't initialize with README)
git remote add origin https://github.com/YOUR_USERNAME/campus-platform.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy to Vercel

### Option A: Web Dashboard (Easiest)
1. Go to https://vercel.com
2. Sign in or create account
3. Click "Add New" → "Project"
4. Select your GitHub repository
5. Click "Import"
6. Fill in environment variables:
   - `DATABASE_URL` - PostgreSQL connection string
   - `AUTH_SECRET` - Generate with: `openssl rand -base64 33`
   - `NEXT_PUBLIC_APP_URL` - Your Vercel domain (e.g., https://campus.vercel.app)
   - `GOOGLE_CLIENT_ID` - OAuth credentials (optional)
   - `GOOGLE_CLIENT_SECRET` - OAuth credentials (optional)
   - `RESEND_API_KEY` - Email service (optional)
   - Other S3/Redis vars as needed
7. Click "Deploy"

### Option B: Vercel CLI
```bash
# Install Vercel CLI globally (once)
npm install -g vercel

# Deploy from project directory
vercel --prod

# Follow prompts to link project and set env vars
```

## Step 3: Set Up Database

### Using Vercel Postgres (Recommended for simplicity)
1. In Vercel Dashboard → Project Settings → Storage
2. Add "Postgres" database
3. Copy connection string to `DATABASE_URL`
4. Run migrations:
   ```bash
   npx prisma migrate deploy
   ```

### Using External PostgreSQL
Ensure your `DATABASE_URL` is set correctly and run:
```bash
npx prisma migrate deploy
```

## Step 4: Seed Initial Data (Optional)

```bash
npx prisma db seed
```

Creates an admin account with credentials from:
- Email: `admin@campus.edu`
- Password: `ChangeMe123!`

## Required Environment Variables

```env
# Database (REQUIRED)
DATABASE_URL="postgresql://..."

# Auth (REQUIRED)
AUTH_SECRET="<generate-with-openssl>" 
NEXT_PUBLIC_APP_URL="https://your-domain.vercel.app"

# Google OAuth (Optional but recommended)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# Email (Optional - Resend)
RESEND_API_KEY=""
EMAIL_FROM="campus@example.com"

# File Storage (Optional - S3/R2)
S3_REGION="auto"
S3_ENDPOINT=""
S3_BUCKET="campus-uploads"
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
S3_PUBLIC_URL=""

# Rate Limiting (Optional - Upstash Redis)
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""

# QR Signing (REQUIRED for events)
QR_SIGNING_SECRET="<random-string>"

# Seed Data
SEED_ADMIN_EMAIL="admin@campus.edu"
SEED_ADMIN_PASSWORD="ChangeMe123!"
```

## Production Checklist

- [ ] Database is PostgreSQL (not SQLite)
- [ ] AUTH_SECRET is a long random string (not placeholder)
- [ ] NEXT_PUBLIC_APP_URL is set to your actual domain
- [ ] Database migrations have run successfully
- [ ] Error logs in Vercel dashboard show no critical issues
- [ ] Test authentication (login/register)
- [ ] Test file uploads (if using S3)
- [ ] Test email functionality (if using Resend)

## Middleware Warning

The app uses the deprecated Next.js `middleware` convention. This works in production but consider migrating to the new `proxy` approach in the future.

## Scaling & Performance

- Vercel auto-scales with serverless functions
- Database connection pooling via Prisma
- CDN for static assets included
- Recommend PostgreSQL connection pooling service (PgBouncer/Neon)

## Troubleshooting

### Database Connection Errors
- Verify `DATABASE_URL` is correct
- Check if IP whitelist allows Vercel deployment servers
- Test connection locally: `psql $DATABASE_URL`

### Auth Errors
- Ensure `AUTH_SECRET` is set (long random string)
- Check `NEXT_PUBLIC_APP_URL` matches actual domain
- Clear browser cookies if having login issues

### Build Failures
- Check Vercel build logs for specific errors
- Ensure all required environment variables are set
- Run `npm run build` locally to reproduce

## Support

For issues, check:
- Vercel Docs: https://vercel.com/docs
- Next.js Docs: https://nextjs.org/docs
- NextAuth.js: https://next-auth.js.org
