# Behavior Learning

SmartSched uses behavior data to improve how it ranks schedule suggestions over time.

The constraint solver remains responsible for hard scheduling rules, including classes, availability, deadlines, travel time, and overlapping events. The AI only updates soft preferences, such as preferred study times, session length, and estimate adjustments.

## Behavior events

SmartSched records structured learning events for each user in `user_learning_events`. Task titles and descriptions are not included in these events.

| Event                   | What it captures                                                    |
| ----------------------- | ------------------------------------------------------------------- |
| `task_created`          | Task type, priority, estimated time, and due date                   |
| `task_edited`           | Changes to task type, priority, estimate, or due date               |
| `task_completed`        | Estimated time, actual time spent, task type, and completion timing |
| `schedule_accepted`     | The selected schedule option and its planned study blocks           |
| `study_block_moved`     | The original and updated block date/time                            |
| `study_block_deleted`   | A planned study block that was removed                              |
| `study_block_skipped`   | A planned study block that was not completed                        |
| `study_block_completed` | A planned task session was checked off, with its planned time       |

Users can only access their own learning events through Supabase Row Level Security.

Checking off a session records `study_block_completed`. When every planned session for an unfinished task is
checked off, SmartSched also marks that task complete and records `task_completed`; checking off a task directly
remains possible from the task list.

## How preferences improve

SmartSched combines the onboarding survey with recent behavior patterns. It summarizes data from the last 90 days, including:

- preferred study hours and days
- average study-session length
- estimated versus actual time by task type
- how often study blocks are moved, skipped, or deleted
- how early tasks are completed before their due dates

After 10 new behavior events, when preferences are missing or older than a week, or after a survey update,
SmartSched refreshes the user’s saved scheduling preferences. The rule-based refresh runs before scheduling;
the model refresh runs separately in the background and can improve a later schedule request.

## AI preference updates

The backend sends the user’s survey, a 21-day history bundle, and summarized behavior patterns to the Hugging
Face preference model. The history bundle may include task titles and activity labels because the current model
uses that context. The structured behavior-event summary contains aggregate counts and timings only, not task text.

The model returns preference JSON that may include:

- preferred activity windows, such as evening study time
- ideal session length
- preferred spacing between sessions
- protected time periods
- deadline buffers
- task-type estimate multipliers

The model does not receive raw `user_learning_events`, task descriptions, or the full event history.

## Safe fallback behavior

SmartSched continues to generate schedules if the AI model is unavailable, slow, or returns invalid data.

In that case, it uses the user’s existing valid preferences, rule-based preferences, or survey defaults. The CSP scheduler always enforces hard constraints regardless of which preferences are available.

## Local development

For normal local development, install the CSP dependencies with `python -m pip install -r ml/csp/requirements.txt`
and run it with `python3 -m uvicorn api:app --app-dir ml/csp --port 8000`. Leave `MODEL_URL` unset; the optional
hosted preference model is not required to run the app locally.
