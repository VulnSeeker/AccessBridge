# Contributing to AccessBridge

First off, thanks for taking the time to contribute! It's contributions like yours that make open-source tools like AccessBridge possible.

## Development Workflow

1. **Fork** the repository and clone it locally.
2. Create a new branch for your feature or bug fix: `git checkout -b feat/your-feature-name` or `git checkout -b fix/your-bug-fix`.
3. Follow the "Quick Start" guide in the main `README.md` to get your local environment running.
4. Make your changes. Ensure you test both the **Online** and **Offline** scenarios in Chrome DevTools.
5. Run the build and linter: `npm run build` and `npm run lint`.
6. Commit your changes using [Conventional Commits](https://www.conventionalcommits.org/) (e.g., `feat: add photo compression to sync queue`).
7. Push to your fork and open a Pull Request against the `main` branch.

## Code Standards
* **TypeScript Strict Mode:** Do not use `any`. Define interfaces for all data structures.
* **Database Changes:** If modifying the Drizzle schema in `packages/db`, you must run `npm run db:generate` and commit the generated migration files.
* **Sync Engine:** Any changes to the HLC or IndexedDB logic must be heavily tested, as this is the core of the application.
