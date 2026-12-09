# Architecture

SmartSched has four main parts:

- **React frontend** for the student-facing app
- **Express API** for authentication, data, and scheduling requests
- **Supabase** for user accounts and app data
- **Python CSP scheduler**, hosted on Render, for generating valid study plans

The Hugging Face preference model improves schedule preferences over time. It helps rank valid plans but cannot override classes, deadlines, availability, or overlap rules.

```mermaid
flowchart LR
    Frontend[React frontend] -->|"Authenticated API requests"| API[Express API]
    Frontend -->|"Sign in / session"| Auth[Supabase Auth]
    API -->|"User data, tasks, schedules, and preferences"| DB[(Supabase)]
    API -->|"Schedule input and rule-history requests"| CSP[Python CSP scheduler]
    API -.->|"Survey + aggregate behavior summary"| AI[Hugging Face preference model]
    AI -.->|"Validated preference JSON"| API
```

The frontend uses Supabase Auth directly for sign-in and calls the Express API for application data and scheduling. Scheduler and AI credentials stay on the server.

## Project structure

| Path                   | Purpose                                                                   |
| ---------------------- | ------------------------------------------------------------------------- |
| `src/`                 | React frontend, pages, components, and API helpers                        |
| `server/`              | Express API, validation, scheduling input, behavior learning, and tests   |
| `supabase/migrations/` | Database schema and security policies                                     |
| `ml/csp/`              | Constraint-satisfaction scheduler and its Python requirements             |
| `ml/prefs/`            | Preference rules, schema, and scoring                                     |
| `ml/eval/`             | Scheduler and model evaluation tools                                      |
| `ml/serve/`            | Hugging Face preference-model service and its Space-specific requirements |
| `docs/`                | Project documentation                                                     |

## How it works

### User data

Users sign in through Supabase Auth. The Express API validates their token before reading or writing data.

Supabase stores tasks, fixed commitments, schedule blocks, survey responses, reflections, preferences, and behavior-learning events. Row Level Security ensures users can only access their own data.

### Schedule suggestions

When a user clicks **Suggest a plan**:

1. The frontend sends the current time and week to the API.
2. The API loads the user’s tasks, classes, survey, and saved preferences.
3. The CSP scheduler creates valid schedule options around fixed commitments and deadlines.
4. The API returns the best options to the frontend.
5. When the user chooses one, its study blocks are saved to the planner.

The CSP enforces hard rules such as no conflicts, availability, deadlines, and fixed blocks.

### Behavior learning

SmartSched records structured actions such as task completion, accepted schedules, and moved or deleted study blocks.

Over time, it summarizes patterns such as preferred study times, session length, estimate accuracy, and rescheduling habits. When configured, the Hugging Face model receives the survey, a recent history bundle, and the learning-event summary to update soft scheduling preferences. The history bundle can include task titles and activity labels; the learning-event summary never includes task text.

If the AI model is unavailable, SmartSched continues using saved, rule-based, or survey preferences.

See [Behavior Learning](./behavior-learning.md) for more details.

## Development

The frontend runs with Vite. The Express API defaults to port `3001` and connects to the scheduler using `SCHEDULER_URL` and `SERVICE_API_KEY`. For a local scheduler, install `ml/csp/requirements.txt` and run `python3 -m uvicorn api:app --app-dir ml/csp --port 8000`.

Database changes are stored as Supabase migrations.

See the [README](../README.md#local-setup) for setup and [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution guidelines.
