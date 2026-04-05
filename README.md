# TeamSync — AI Powered Student Team Formation Platform

A full-featured React + Supabase web app that uses AI (cosine similarity) to match students with the right project teammates based on their real skills.

## 📦 Installation Steps

### Step 1 — Clone / Extract the project

If you downloaded the zip, extract it to your preferred location.

```bash
cd teamsync
```

### Step 2 — Install dependencies

```bash
npm install
```

This installs all packages: React, Vite, Tailwind, Supabase client, React Router, react-hot-toast, recharts.

### Step 3 — Configure environment variables

Create a `.env` file in the root of the project:

```bash
cp .env.example .env
```

Then open `.env` and fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
```

**Where to find these:**
1. Go to [supabase.com](https://supabase.com) → Your Project
2. Click **Settings** (gear icon) → **API**
3. Copy **Project URL** → paste as `VITE_SUPABASE_URL`
4. Copy **anon / public** key → paste as `VITE_SUPABASE_ANON_KEY`

### Step 4 — Start the development server

```bash
npm run dev
```

The app will open at: **http://localhost:5173**

---

## 📁 Project Structure

```
teamsync/
├── public/
├── src/
│   ├── lib/
│   │   └── supabase.js          # Supabase client
│   ├── contexts/
│   │   └── AuthContext.jsx      # Auth state + profile
│   ├── components/
│   │   ├── index.jsx            # Shared UI components
│   │   ├── AppLayout.jsx        # Sidebar + top bar layout
│   │   ├── ProtectedRoute.jsx   # Auth guard
│   │   ├── SendRequestModal.jsx # Team request modal
│   │   └── SkillSelector.jsx    # Skill chip grid
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── SetupProfilePage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── FindTeammatesPage.jsx
│   │   ├── StudentProfilePage.jsx
│   │   ├── BrowseProjectsPage.jsx
│   │   ├── PostProjectPage.jsx
│   │   ├── MyProjectsPage.jsx
│   │   ├── RequestsPage.jsx
│   │   ├── NotificationsPage.jsx
│   │   ├── MyProfilePage.jsx
│   │   └── FacultyPage.jsx
│   ├── utils/
│   │   └── helpers.js           # calculateMatch, timeAgo, skills data
│   ├── App.jsx                  # Router
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── .env.example
```

---

## 🌐 Pages & Routes

| Route | Page | Auth Required |
|-------|------|--------------|
| `/` | Landing Page | No |
| `/register` | Register | No |
| `/login` | Login | No |
| `/projects` | Browse Projects | No |
| `/faculty` | Faculty Dashboard | No |
| `/setup-profile` | Profile Wizard | Yes |
| `/dashboard` | Dashboard | Yes + Profile |
| `/find-teammates` | Find Teammates (AI Match) | Yes + Profile |
| `/profile/:id` | Student Profile | Yes + Profile |
| `/post-project` | Post Project | Yes + Profile |
| `/my-projects` | My Projects | Yes + Profile |
| `/requests` | Team Requests | Yes + Profile |
| `/notifications` | Notifications | Yes + Profile |
| `/my-profile` | Edit My Profile | Yes + Profile |

---

## 🔑 Key Features

- **AI Matching** — Cosine similarity algorithm ranks teammates by skill overlap
- **Real-time** — Notification badges and request counts update instantly via Supabase Realtime
- **Skill Selection** — 60+ skills across 6 categories with chip-based UI
- **Profile Photos** — Upload to Supabase Storage with initials fallback
- **Faculty View** — Public dashboard with recharts bar chart of top skills
- **Mobile Responsive** — Slide-in sidebar drawer on mobile, all touch targets ≥ 44px
- **Skeleton Loading** — No blank screens, always shows loading state

---

## 🛠️ Build for Production

```bash
npm run build
```

Output goes to the `dist/` folder. Deploy to Vercel, Netlify, or any static host.

**For Vercel:**
1. Push to GitHub
2. Import repo in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `VITE_SUPABASE_URL` not defined | Make sure `.env` file exists (not just `.env.example`) |
| "relation does not exist" error | Run the SQL setup script in Supabase SQL editor |
| Can't upload profile photo | Create the `avatars` bucket in Supabase Storage and make it public |
| Realtime not working | Enable replication for tables in Supabase Dashboard → Database → Replication |
| Login redirects to setup-profile | The profiles table insert during register may have failed — check Supabase logs |
| RLS blocking queries | Check that all RLS policies were created correctly in the SQL editor |

---

## 📞 Support

If you encounter issues, check:
1. Browser console for errors
2. Supabase Dashboard → Logs for database errors
3. Make sure your `.env` file has the correct keys and no trailing spaces


