# ClipForge Web 🎬

AI-powered clip editor — runs in any browser, deployable to Vercel in 5 minutes.

---

## Run locally first (test it on your machine)

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Install dependencies
Open Terminal in this folder:
```
npm install
```

### Step 3 — Run it
```
npm run dev
```

Open your browser to http://localhost:3000 — ClipForge is running!

---

## Deploy to Vercel (make it live for everyone)

### Step 1 — Create a GitHub account
Go to https://github.com and sign up (free).

### Step 2 — Upload your code to GitHub
1. Go to https://github.com/new
2. Create a new repository called `clipforge`
3. Make it **Public**
4. Follow the instructions to push your code:
```bash
git init
git add .
git commit -m "ClipForge v1"
git branch -M main
git remote add origin https://github.com/YOURUSERNAME/clipforge.git
git push -u origin main
```

### Step 3 — Deploy on Vercel
1. Go to https://vercel.com and sign up with your GitHub account
2. Click **"Add New Project"**
3. Select your `clipforge` repository
4. Click **"Deploy"** — that's it!

Vercel gives you a free URL like `clipforge.vercel.app` in about 60 seconds.

### Step 4 — Get a custom domain (optional, ~$12/yr)
1. Buy `clipforge.com` (or similar) at namecheap.com or godaddy.com
2. In Vercel → your project → Settings → Domains
3. Add your domain and follow the DNS instructions

---

## How it works

- Users visit your URL in any browser
- They drop in a video file
- Your API route (`/api/analyze`) processes it with Whisper
- Users paste their own OpenAI API key in Settings (they pay their own Whisper costs)
- Clips are ranked, displayed, and ready to export

## What's free vs paid

| Thing | Cost |
|---|---|
| Vercel hosting | Free (up to 100GB bandwidth/month) |
| Your domain | ~$12/yr (optional) |
| Whisper transcription | Users pay their own OpenAI key |
| Your subscription revenue | Yours to keep |

## Next steps after going live

- Add Stripe for subscription payments
- Add user accounts (Clerk.dev is easy and has a free tier)
- Add real video clip downloading
- Add meme sound playback
