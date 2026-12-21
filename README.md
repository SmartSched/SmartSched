# SmartSched

[![GitHub stars](https://img.shields.io/github/stars/SmartSched/SmartSched?style=social)](https://github.com/SmartSched/SmartSched/stargazers)

SmartSched is a student-focused planning tool for balancing coursework, jobs, travel, rest, and personal commitments. It helps students create realistic study schedules around the commitments they already have.

[Try SmartSched](https://smart-sched-pi.vercel.app/) · [Watch the demo](https://www.youtube.com/watch?v=bPspeDZdhfs) · [Contributing](./docs/CONTRIBUTING.md) · [Architecture](./docs/ARCHITECTURE.md)

## Features

- Create tasks with priorities, due dates, and time estimates.
- Manage daily and weekly schedules, recurring commitments, and travel time.
- Generate study-plan suggestions around classes, deadlines, availability, and existing commitments.
- Choose and save a suggested plan to the planner.
- Import calendar feeds and complete daily reflections.
- Use survey preferences and observed scheduling behavior to improve how valid plans are ranked.
- Keep hard scheduling constraints, such as conflicts, availability, and deadlines, enforced by the constraint solver.

## Preview

[![SmartSched demo video](https://img.youtube.com/vi/bPspeDZdhfs/maxresdefault.jpg)](https://www.youtube.com/watch?v=bPspeDZdhfs)

## Tech stack

- **Frontend:** React, TypeScript, Vite, Material UI, Tailwind CSS
- **API:** Node.js and Express
- **Scheduler:** Python and FastAPI
- **Database and authentication:** Supabase
- **Preference model:** Optional Hugging Face-hosted model

## Prerequisites

You will need:

- Node.js and npm
- Python 3.10 or newer, if you will run the scheduler locally
- A Supabase project
- Access to the deployed scheduler service, or a locally running scheduler

## Local setup

Run these commands from the repository root unless otherwise noted.

### 1. Install dependencies

```sh
npm install
npm install --prefix server
```

To run the Python scheduler locally, create a virtual environment and install the scheduler's dependencies.
This is separate from the Node dependencies above:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r ml/csp/requirements.txt
```

`ml/csp/requirements.txt` belongs to the scheduler service. It is the only Python requirements file needed for normal local development.

### 2. Create and configure Supabase

Create a separate Supabase project for local development.

Link the repository to your project and apply the migrations:

```sh
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### 3. Create environment files

```sh
cp .env.example .env
cp server/.env.example server/.env
```

Configure the following values.

#### Frontend: `.env`

```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
VITE_API_URL=http://localhost:3001
```

#### Backend: `server/.env`

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>

SCHEDULER_URL=<scheduler-service-url>
SERVICE_API_KEY=<shared-scheduler-key>

ENCRYPTION_KEY=<generated-encryption-key>
```

Generate an encryption key with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep `ENCRYPTION_KEY` private and consistent for the same database. Encrypted data cannot be recovered if this key is lost.

Leave the optional `MODEL_*` values in `server/.env.example` unset for local development. SmartSched works using survey and rule-based preferences without the hosted model.

### 4. Configure Supabase Auth

In the Supabase dashboard, configure the authentication settings for local development:

- Add your local frontend URL, usually `http://localhost:5173`, as a redirect URL.
- Configure email confirmation settings as needed for development.

### 5. Start the app and scheduler

Open three terminals. The scheduler's `SERVICE_API_KEY` must be the same value used in `server/.env`.

```sh
# Terminal 1: Python CSP scheduler
source .venv/bin/activate
export SERVICE_API_KEY=<same-value-as-server/.env>
python3 -m uvicorn api:app --app-dir ml/csp --port 8000
```

```sh
# Terminal 2: Express API
cd server
npm start
```

```sh
# Terminal 3: React frontend
npm run dev
```

Open the URL printed by Vite, create an account, and complete the onboarding survey before using the planner.

If you use the deployed CSP scheduler instead, skip Terminal 1 and set `SCHEDULER_URL` to that service's URL.

## Run checks

```sh
npm test
npm run format:check
npm run build

npm test --prefix server
npm run format:check --prefix server
```

## Additional documentation

- [Contributing guide](./docs/CONTRIBUTING.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Behavior learning and preference-model flow](./docs/behavior-learning.md)
- [Third-party attributions](./docs/ATTRIBUTIONS.md)
