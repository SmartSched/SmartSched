# Contributing to SmartSched

Thanks for helping improve SmartSched. Contributions can include bug fixes, accessibility improvements, documentation, tests, frontend features, API changes, scheduler improvements, and preference-learning work.

## Get started

1. Check existing issues and pull requests for related work. For substantial changes, open an issue first with the problem and proposed approach.
2. Fork the repository, clone your fork, and create a descriptive branch.
3. Follow the [local setup instructions](../README.md#local-setup). Use your own Supabase development project or local instance with test data.
4. Make a focused change. Add or update tests when they help verify behavior, and update documentation when setup, functionality, or architecture changes.

## Before opening a pull request

Run the relevant checks from the repository root:

```sh
npm test
npm run format:check
npm run build

npm test --prefix server
npm run format:check --prefix server
```

If formatting is needed:

```sh
npm run format
npm run format --prefix server
```

Review formatting changes before committing them.

For UI changes, test the affected screens and include screenshots in the pull request when useful. For scheduler or preference-learning changes, verify that scheduling still works when the hosted model is unavailable and that survey/rule-based fallback preferences still work.

For database changes:

- Add a new migration under `supabase/migrations/`.
- Do not edit a migration that may already be applied elsewhere.
- Add or update Row Level Security policies when introducing user-owned data.
- Explain how to apply and verify the migration in the pull request.

## Opening a pull request

Open a pull request against the repository’s default branch. Include:

- the problem being solved
- a summary of the change
- how you tested it
- screenshots for relevant UI changes
- required environment-variable, migration, or deployment steps
- any related issue

Keep pull requests focused and be open to review feedback.

## Reporting a problem

Open an issue with:

- expected behavior
- actual behavior
- steps to reproduce
- relevant browser, operating-system, or environment details
- screenshots or logs, if helpful

Remove personal information, calendar data, access tokens, API keys, and other secrets before sharing screenshots or logs.

## Security and data handling

Never commit:

- `.env` files
- private keys or API tokens
- Supabase service-role credentials
- encryption keys
- Hugging Face credentials
- real user, calendar, task, reflection, or behavior-learning data

Only public frontend configuration, such as the Supabase URL and anon key, belongs in Vite environment variables. Server credentials, encryption keys, scheduler keys, and model credentials must remain server-side.
