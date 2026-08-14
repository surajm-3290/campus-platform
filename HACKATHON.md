# Campus Platform - Hackathon Submission

A complete full-stack campus management platform built with modern web technologies.

## 🚀 Quick Links

- **Deployment Guide:** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Quick Start:** [QUICKSTART.md](QUICKSTART.md)
- **Project README:** [README.md](README.md)

## 📋 Features

✅ **Authentication** - Email/password + Google OAuth with JWT sessions  
✅ **Attendance** - Faculty create sessions, students view history  
✅ **Assignments** - Upload submissions with file validation, faculty grading  
✅ **Events** - QR code check-in system with tamper-proof tokens  
✅ **Clubs** - Student clubs with membership approval workflow  
✅ **Placements** - Post job openings, manage student applications  
✅ **Notices** - Role & department-targeted announcements  
✅ **Admin Console** - Analytics, user management, audit logging  
✅ **Rate Limiting** - Protect auth and upload endpoints  
✅ **File Storage** - S3-compatible cloud storage integration  

## 🛠 Tech Stack

- **Frontend/Backend:** Next.js 16 (App Router) + TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Auth:** Auth.js (NextAuth v5)
- **Email:** Resend
- **File Storage:** S3/R2 compatible
- **Rate Limiting:** Upstash Redis
- **Deployment:** Vercel (production-ready)

## 🏃 Local Development

```bash
npm install
cp .env.example .env.local
# Fill in DATABASE_URL, AUTH_SECRET, QR_SIGNING_SECRET

npm run db:migrate
npm run db:seed
npm run dev
```

Visit `http://localhost:3000`

## 🌍 Deploy to Vercel

See [QUICKSTART.md](QUICKSTART.md) for complete deployment steps.

**TL;DR:**
1. Push to GitHub
2. Import to Vercel
3. Set environment variables
4. Deploy

## 📁 Project Structure

```
src/
├── app/              # Next.js App Router pages & API routes
├── components/       # React components
├── lib/              # Utilities (auth, DB, storage, QR, etc)
├── types/            # TypeScript type definitions
└── middleware.ts     # Auth middleware

prisma/
├── schema.prisma     # Database schema
└── seed.ts           # Sample data seeding

public/               # Static assets
```

## 🔐 Security

- ✅ Role-based access control (RBAC) with server-side session validation
- ✅ HMAC-signed QR tokens (tamper-proof)
- ✅ Server-side file type & size validation
- ✅ Rate limiting on sensitive endpoints
- ✅ Audit logging on admin operations
- ✅ SQL injection protection (Prisma)

## 📚 Documentation

- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Full deployment guide
- **[QUICKSTART.md](QUICKSTART.md)** - Quick start instructions
- **[README.md](README.md)** - Technical overview
- **[.env.example](.env.example)** - Environment variable reference

## ✨ Production Ready

- ✅ Optimized builds with Turbopack
- ✅ Database connection pooling
- ✅ Environment variable management
- ✅ Vercel configuration (`vercel.json`)
- ✅ Comprehensive `.gitignore`
- ✅ TypeScript strict mode
- ✅ ESLint configured

## 🚦 Status

This is a complete, functional implementation ready for:
- Demonstration at hackathons
- Further development & customization
- Production deployment with proper environment setup

## 📝 License

This project is open source and available for hackathon submission.

---

**Questions?** Check the documentation files or examine the code structure.
