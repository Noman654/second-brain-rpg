# Contributing to Second Brain RPG

First off, thank you for considering contributing to Second Brain RPG! It's people like you that make this tool great for everyone.

## 🚀 How to Get Started

1.  **Fork the repository** on GitHub.
2.  **Clone your fork** locally.
3.  **Create a branch** for your feature or fix: `git checkout -b feature/my-new-feature`.
4.  **Set up your environment**:
    *   Follow the instructions in the [README.md](README.md) to set up your Supabase project.
    *   Run `npm install` and `npm run dev`.

## 🛠️ Code Architecture

*   **`src/app`**: Next.js App Router pages.
    *   `(protected)`: Routes that require authentication.
    *   `api`: Backend routes.
*   **`src/components`**: Reusable UI components.
    *   `ui`: Basic Shadcn components.
*   **`src/lib`**:
    *   `api`: Supabase API wrappers.
    *   `store`: Zustand game state and business logic.
*   **`supabase`**: Database schema and migration files.

## 💎 Adding New Features

If you're adding a new feature (like a new quest type or social interaction):
1.  **Database**: Add any new tables/columns to a new file in `supabase/` and update `setup.sql`.
2.  **Types**: Update `src/lib/database.types.ts`.
3.  **API**: Add wrapper functions in `src/lib/api/`.
4.  **State**: Update the store in `src/lib/store.ts`.
5.  **UI**: Build the component and page.

## 📝 Commit Guidelines

*   Use clear, descriptive commit messages.
*   Keep commits focused on a single change.
*   If your change fixes an open issue, reference it: `Fixes #123`.

## 🤝 Community & Support

If you have questions or need help, feel free to open a GitHub Issue or join our discussions.

---
*Happy Coding, Ally!*
