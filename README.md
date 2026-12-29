# ⚡ DevTinder — Where Developers Connect & Collaborate

<div align="center">

[![React](https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-5.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-State-764ABC?style=for-the-badge&logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/Render-Backend_Live-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://render.com/)

<br />

**A full-stack networking platform engineered specifically for software engineers, designers, and tech creators to find coding partners, co-founders, and collaborate on projects.**

[🚀 **Live Frontend (Vercel)**](https://dev-tinder-ykawiq6xe-gsrcode01s-projects.vercel.app/) • [⚙️ **Live Backend API (Render)**](https://devtinder-backend-k3hj.onrender.com/) • [💻 **GitHub Repository**](https://github.com/gsrcode01/devTinder)

</div>

---

## 🌟 Highlights & Features

- 🃏 **3D Interactive Swipe Deck**: Swipe right to connect (`interested`) or swipe left to pass (`ignored`) with smooth CSS 3D stack transforms and keyboard shortcuts (`←` and `→`).
- ⚡ **Scalable Matchmaking Feed**: Paginated high-throughput candidate streaming with real-time exclude filters for past interactions.
- 🔍 **Click-to-Inspect Developer Modal**: Click any candidate card (or press `↑` / `Enter`) to open an in-depth profile modal featuring verified badges, full bio, portfolio links, and complete tech stack breakdown.
- 🎯 **Multi-Criteria Skill & Role Filtering**: Filter developers dynamically by specialized roles (*Frontend*, *Backend*, *Fullstack*, *DevOps*, *Mobile*, *AI/ML*) or specific tech skills (*React*, *Go*, *Rust*, *Python*, *Kubernetes*, etc.).
- **Cookie sessions**. The browser uses a first-party HttpOnly cookie and the API checks a revocable session on every protected request.
- ⚡ **Redux API Optimization**: Smart store caching prevents redundant network calls, making navigation instant.
- 🎨 **Modern Dark Aesthetics**: 100% pure Tailwind CSS, ambient glows, rotating laser borders, and Caveat handwritten developer notes.

---

## 🏗️ System Architecture

```
devTinder/
├── Backend/                 # Express.js REST API & Database Models
│   ├── src/
│   │   ├── config/          # MongoDB Atlas Mongoose connection
│   │   ├── middlewares/     # JWT & Cookie Auth verification
│   │   ├── models/          # User & ConnectionRequest Mongoose schemas
│   │   ├── routes/          # Auth, Profile, User Feed, Connection APIs
│   │   ├── utils/           # Validation & data sanitizer helpers
│   │   └── app.js           # Server entry point & CORS configuration
│   └── package.json
│
├── frontend/devTinderUI/    # Vite + React 19 Frontend
│   ├── src/
│   │   ├── components/      # UI components (Feed, SwipeDeck, Sidebar, Header, Modal)
│   │   ├── pages/           # Feed, Login, Profile, Messages, Connections, Requests, Settings
│   │   ├── utils/           # Redux Store, Slices, Axios API Client
│   │   ├── App.jsx          # Route definitions & protected route guards
│   │   └── index.css        # Tailwind CSS & Marquee animation keyframes
│   ├── vercel.json          # SPA routing fallback configuration
│   └── package.json
└── README.md
```

---

## 📡 REST API Documentation

| Endpoint | Method | Protection | Description |
| :--- | :---: | :---: | :--- |
| `/login` | `POST` | Public | Authenticates user, sets cookie & returns `{ token, data }` |
| `/signup` | `POST` | Public | Registers a developer and starts a cookie session |
| `/logout` | `POST` | Public | Revokes the current session and clears its cookie |
| `/profile/view` | `GET` | `Session cookie` | Returns currently logged-in user profile details |
| `/profile/edit` | `PATCH` | `Session cookie` | Updates user details (avatar, skills, bio, age, etc.) |
| `/profile/password` | `PATCH` | `Session cookie` | Validates old password and updates hashed password |
| `/feed` | `GET` | `Session cookie` | Paginated feed of unexplored developers (`?limit=30&cursor=…`) |
| `/request/send/:status/:toUserId` | `POST` | `Session cookie` | Sends connection action (`interested` or `ignored`) |
| `/user/requests/received` | `GET` | `Session cookie` | Fetches all pending received connection requests |
| `/request/review/:status/:requestId` | `POST` | `Session cookie` | Reviews request (`accepted` or `rejected`) |
| `/user/connections` | `GET` | `Session cookie` | Returns list of all mutual connections |

---

## 🛠️ Local Development Setup

### 1. Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB Atlas** account (or local MongoDB)
- **Git**

### 2. Clone the Repository
```bash
git clone https://github.com/gsrcode01/devTinder.git
cd devTinder
```

### 3. Backend Setup
```bash
cd Backend
npm install

# Set MONGODB_URI to your database connection string and JWT_SECRET to a
# randomly generated secret of at least 32 bytes in your shell or deployment.
# Set CLIENT_URL to the frontend origin for cross-origin deployments.
# Start development server
npm run dev
# Server will run on http://localhost:3000
```

### 4. Frontend Setup
```bash
cd ../frontend/devTinderUI
npm install

# Start Vite development server
npm run dev
# App will open at http://localhost:5173
```

---

## 🌍 Live Deployments

- **Frontend Client**: [https://dev-tinder-ykawiq6xe-gsrcode01s-projects.vercel.app/](https://dev-tinder-ykawiq6xe-gsrcode01s-projects.vercel.app/)
- **Backend API**: [https://devtinder-backend-k3hj.onrender.com/](https://devtinder-backend-k3hj.onrender.com/)

---

## 📄 License
This project is licensed under the [ISC License](LICENSE).  
Built with ❤️ for developers worldwide to connect, build, and ship great software.

## Live GitHub discovery

The default discovery source shows public profiles from GitHub user search for India. The backend retrieves profiles and up to 30 recently pushed public repositories per developer, excludes forks, and uses the repositories’ primary languages for skill labels. Set optional `GITHUB_TOKEN` in the backend environment for authenticated GitHub requests. Cached pages refresh after 15 minutes. Select **DevTinder members** to send connection requests. The members feed excludes rows matching the legacy seed email pattern.

## Session and database rollout

See the [deployed session rollout and verification record](docs/milestone-1-sessions.md) for the current status and browser checks.

Set **MONGODB_URI** and a fresh random **JWT_SECRET** (at least 32 bytes) in the backend environment. Set **CLIENT_URL** to the exact HTTPS frontend origin in production. Vercel routes browser requests through **/api** to Render so the HttpOnly, Secure, SameSite=Lax cookie stays first-party. If the Render service address changes, update the API rewrite in **frontend/devTinderUI/vercel.json**. **VITE_BASE_URL** only overrides the API address in local development.

For local development, set these variables in the backend terminal or in an ignored **Backend/.env** and run **node --env-file=.env src/app.js** from **Backend**. The API defaults to port 3000 and the Vite dev server defaults to 5173. A different local frontend origin requires **CLIENT_URL**. **GITHUB_TOKEN** is optional and belongs in the backend environment.

Rotate MongoDB access in Atlas, update Render with the new connection string and JWT secret, and revoke the old Atlas database user as part of the cutover. Previously issued bearer tokens and cookies cannot authenticate with the new session implementation. Remove credential files from shared locations and rotate any credential committed to history.

Before rolling out to an existing database, stop writes from the old API, take a backup, and run **npm run migrate:relationships -- --apply** from **Backend** with **MONGODB_URI** set. The migration retains accepted records first, followed by declined, pending and ignored records. For ties it retains the earliest ObjectId. It archives superseded records before removing them from discovery and request processing, then creates the unique pair index.

Set **MONGODB_TEST_URI** in the backend terminal to a test MongoDB server and run **npm test** from **Backend**. The suite creates and then drops a randomly named test database. It requires permission to create databases and indexes.\n
Messaging uses MongoDB transactions to serialize sending with blocking. Use a replica set for local development and integration tests. A single-node replica set is sufficient. Reports are stored for review. Pilot release still requires a designated reviewer and a restricted review process.\n\n\n