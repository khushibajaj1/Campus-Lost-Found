# Put it on GitHub and get a live link

I could not push to your GitHub or deploy for you (that needs your accounts). Every step below is something you do once, in about 30 minutes. All services have free tiers.

## Part 1: Run it locally first (10 min)

1. Install Node.js 20 LTS (nodejs.org) and Git (git-scm.com). Check in a terminal: `node -v` and `git --version`.
2. Create a free MongoDB Atlas cluster (Part 3, steps 1-4) and copy the connection string.
3. In a terminal at the project root:
   ```bash
   npm run install:all
   cd backend && cp .env.example .env     # Windows: copy .env.example .env
   ```
4. Open `backend/.env` and set `MONGODB_URI` (your Atlas string) and `JWT_SECRET` (any long random text).
5. Seed demo data, then start both servers in two terminals:
   ```bash
   cd backend && npm run seed && npm run dev      # terminal 1
   cd frontend && npm run dev                     # terminal 2
   ```
6. Open http://localhost:5173 and log in with `aarav@campus.edu` / `Student@123`.

## Part 2: Upload to GitHub (5 min)

1. On github.com click **New repository**. Name it `campus-lost-found`. Leave "Add README" **unchecked**. Create it.
2. In a terminal at the project root:
   ```bash
   git init
   git add .
   git status            # confirm .env and node_modules are NOT listed
   git commit -m "Initial commit: Campus Lost & Found"
   git branch -M main
   git remote add origin https://github.com/<your-username>/campus-lost-found.git
   git push -u origin main
   ```
   If git asks for a password, use a Personal Access Token (GitHub, Settings, Developer settings, Tokens), or install GitHub Desktop.
3. The CI workflow in `.github/workflows/ci.yml` now runs your tests on every push. The green check on your repo is a nice thing to show.

**Never commit `.env`.** It is already in `.gitignore`. If you ever do, rotate the secrets.

## Part 3: Create the services (10 min)

**MongoDB Atlas (database)**
1. Sign up at mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access**: add a user with a password (note both).
3. **Network Access**: add IP `0.0.0.0/0` (needed because Render's IPs change).
4. **Connect > Drivers**: copy the string, replace `<password>`, and add the database name: `mongodb+srv://user:pass@cluster.mongodb.net/campus-lost-found?retryWrites=true&w=majority`

**Cloudinary (images)**: create a free account and copy Cloud name, API key, API secret from the dashboard.

**Fill the live database with demo data (once, from your computer):**
```bash
cd backend
MONGODB_URI="<your atlas string>" npm run seed       # Windows PowerShell: $env:MONGODB_URI="..."; npm run seed
```

## Part 4: Deploy on Render, one URL for everything (10 min)

1. Sign up at render.com with your GitHub account.
2. **New > Blueprint**, pick your repo. Render reads `render.yaml`.
3. Fill in the prompted variables:
   - `MONGODB_URI`: your Atlas string
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `CLIENT_URL`: leave a placeholder for now
4. Click **Apply**. The first build takes a few minutes.
5. When it is live, copy the URL (like `https://campus-lost-found.onrender.com`). Open **Environment**, set `CLIENT_URL` to exactly that URL, and save (it redeploys).
6. Visit the URL. Check `<url>/api/health` shows `"db":"connected"`, and `<url>/api/docs` shows Swagger.
7. Put the link at the top of your README and on your resume.

**Free tier note:** Render's free service sleeps after 15 minutes idle, so the first visit can take 30-60 seconds. Open the link yourself shortly before showing it to someone. The Render dashboard also has a manual-deploy button if you ever need to redeploy.

### Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Build fails with "vite: not found" | Use the provided `render.yaml` (it installs dev dependencies for the frontend build). |
| `/api/health` shows `db: disconnected` | Wrong `MONGODB_URI`, wrong password, or Atlas Network Access missing `0.0.0.0/0`. |
| Login works but you are logged out on refresh | `COOKIE_SAMESITE` must be `lax` for the single-service deploy, and the site must be on https (Render is). |
| Uploaded images vanish | Cloudinary variables missing, so files went to Render's temporary disk. |
| "Missing required request header" | You called the API from a tool without `X-Requested-With: XMLHttpRequest`. The browser app sends it automatically. |
| Blank page on a deep link like `/browse` | `SERVE_FRONTEND` must be `true` (the blueprint sets it). |

## Optional: split deploy (Vercel + Render)

Deploy the repo's `frontend` folder to Vercel with `VITE_API_URL=https://<render-url>/api`. On Render set `SERVE_FRONTEND=false`, `CLIENT_URL=https://<your-vercel-url>` and `COOKIE_SAMESITE=none`. Cross-site cookies are more fragile (some browsers block third-party cookies), which is why the single-URL deploy is the recommended one.
