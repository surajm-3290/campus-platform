# ✅ Production Deployment Checklist

## Pre-Deployment

- [x] Code cleaned of AI-generated comments
- [x] Git repository initialized with clean history
- [x] .gitignore configured properly
- [x] All sensitive files excluded from git
- [x] Environment variables documented in .env.example
- [x] Vercel configuration (vercel.json) created
- [x] README files prepared (README.md, DEPLOYMENT.md, QUICKSTART.md)

## GitHub Setup (Do This)

```bash
# Create new repository on GitHub (empty, no README)
git remote add origin https://github.com/YOUR_USERNAME/campus-platform.git
git branch -M main
git push -u origin main
```

## Vercel Deployment (Do This)

1. **Visit Vercel Dashboard:** https://vercel.com
2. **New Project:**
   - Click "Add New" → "Project"
   - Select "Import Git Repository"
   - Paste: `https://github.com/YOUR_USERNAME/campus-platform.git`
   - Click "Import"

3. **Configure Environment Variables:**
   ```
   DATABASE_URL = postgresql://user:password@host:5432/dbname
   AUTH_SECRET = (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
   NEXT_PUBLIC_APP_URL = https://your-app.vercel.app
   QR_SIGNING_SECRET = (any random string)
   ```

4. **Deploy:** Click "Deploy"

5. **Wait for build** (5-10 minutes)

6. **Test:** Visit your deployment URL

## Post-Deployment

```bash
# Set up database migrations (run once after deployment)
vercel env pull
npm run db:deploy
npm run db:seed  # Optional: Add sample data
```

## Environment Variables Reference

**Required for production:**
- `DATABASE_URL` - PostgreSQL connection string
- `AUTH_SECRET` - Long random string (32+ bytes base64)
- `NEXT_PUBLIC_APP_URL` - Your actual deployment domain
- `QR_SIGNING_SECRET` - Random string for QR code signing

**Optional but recommended:**
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` - For Google OAuth login
- `RESEND_API_KEY` - For email functionality
- `S3_*` variables - For file uploads (assignments)
- `UPSTASH_REDIS_*` - For rate limiting at scale

## Database Setup

### Recommended: Vercel Postgres
1. In Vercel dashboard → Project Settings → Storage
2. Add "Postgres" database
3. Copy connection string to DATABASE_URL

### Alternative: External Database
Use any PostgreSQL provider (Supabase, AWS RDS, etc.)
Set `DATABASE_URL` to the connection string

## Testing Checklist

After deployment:
- [ ] Homepage loads
- [ ] Login page works
- [ ] Can create new account (register)
- [ ] Admin panel accessible (after seeding)
- [ ] Navigation between modules works
- [ ] Check Vercel logs for any errors

## File Structure

```
project-root/
├── src/                    # Application code
│   ├── app/               # Next.js App Router
│   ├── components/        # React components
│   ├── lib/               # Utilities & helpers
│   └── types/             # TypeScript definitions
├── prisma/                # Database
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Seed script
├── public/                # Static files
├── .env.example           # Environment template
├── .gitignore             # Git ignore rules
├── README.md              # Main documentation
├── DEPLOYMENT.md          # Deployment guide
├── QUICKSTART.md          # Quick start guide
├── HACKATHON.md           # Hackathon info
├── vercel.json            # Vercel config
├── next.config.ts         # Next.js config
├── package.json           # Dependencies
└── tsconfig.json          # TypeScript config
```

## Troubleshooting

**Build fails?**
- Check Vercel build logs
- Ensure all required env vars are set
- Try running `npm run build` locally

**Database errors?**
- Verify DATABASE_URL is correct
- Check network access to database
- Ensure IP whitelist includes Vercel IPs

**Auth not working?**
- Verify AUTH_SECRET is set
- Check NEXT_PUBLIC_APP_URL matches domain
- Clear browser cookies

## Post-Hackathon

To make code changes:
```bash
git commit -am "Your changes"
git push origin main
# Vercel auto-deploys!
```

---

**You're ready to deploy!** Push to GitHub and import to Vercel.
