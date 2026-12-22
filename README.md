# ChaiGPT

ChaiGPT is a coding-focused AI workspace built with Next.js. It brings streaming conversations, code tools, and a browser-based Developer Studio into one responsive interface.

## Features

| Area | What you can do |
| --- | --- |
| Chat | Ask coding questions, stream replies, regenerate responses, and export chats as Markdown. |
| Workspace | Search, rename, pin, and organize conversations by project. |
| Code tools | Run standalone JavaScript and TypeScript examples, compare code, and practice with quizzes. |
| Developer Studio | Generate starter projects, import public GitHub repositories, edit files, compare revisions, and export loaded files as ZIP. |
| Writing tools | Generate code documentation and flowcharts, or reuse saved snippets and prompts. |
| Preferences | Choose a task mode, response length, language, model, and light or dark theme. |

Conversation history is stored in PostgreSQL. Studio projects, snippets, project assignments, and workspace preferences are stored in the current browser.

## Getting started

### Requirements

- [Bun](https://bun.sh/) 1.4.4
- PostgreSQL
- A [Clerk](https://clerk.com/) application for sign-in
- An OpenAI API key and a model available to your account

### Local setup

1. Clone the repository and install dependencies.

   ```bash
   git clone https://github.com/nareshbyte0/chai-gpt.git
   cd chai-gpt
   bun install --frozen-lockfile
   ```

2. Create a local `.env` file with your own values.

   ```dotenv
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
   DIRECT_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   CLERK_SECRET_KEY=your_clerk_secret_key
   OPENAI_API_KEY=your_openai_api_key
   OPENAI_MODEL=your_available_model_id
   ```

   Use a direct database connection for `DIRECT_URL`. Keep real environment values out of Git.

3. Generate the Prisma client and apply migrations to your local database.

   ```bash
   bunx prisma generate --config prisma7.config.ts
   bunx prisma migrate deploy --config prisma7.config.ts
   ```

4. Start the app.

   ```bash
   bun run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Using the workspace

- Start a chat from the overview or sidebar. Select a task mode to guide the response.
- Open **Code tools** to run examples, compare two versions, or answer practice questions.
- Open **Developer Studio** for projects, file history, reusable prompts, documentation, and flowcharts.
- Use **Projects & models** to set project context and choose from configured models.
- Use the theme control to switch between light, dark, and system appearance.

AI chat and generation send the submitted content to the configured provider. Public GitHub imports load files on demand. The playground supports standalone code without package imports.

## Configuration

| Variable | Purpose |
| --- | --- |
| `OPENAI_MODEL` | Default model ID. The app has a fallback when unset. |
| `OPENAI_MODELS` | Optional comma-separated list of additional model IDs. |
| `DB_POOL_MAX` | Maximum database connections per process. Defaults to 5. |
| `AI_MAX_CONCURRENT` | Active AI requests per process. Defaults to 24. |
| `AI_MAX_WAITING` | Maximum queued AI requests per process. Defaults to 48. |

Restart the app after changing environment variables.

## Development checks

```bash
bun run typecheck
bun run lint
bun test
bun run build
```

The test suite covers workspace utilities, Studio exports, streaming, concurrency, and theme contrast.

## Production

Set the environment variables on your hosting platform, generate the Prisma client, and apply migrations to the intended database before starting the production build.

```bash
bunx prisma generate --config prisma7.config.ts
bunx prisma migrate deploy --config prisma7.config.ts
bun run build
bun run start
```

Capacity limits apply per process. See [production operations](docs/production-performance.md) for deployment and load-testing notes. The [design system](DESIGN.md) documents the visual tokens and links to the Stitch project.

## Stack

Next.js, React, TypeScript, Tailwind CSS, Clerk, Prisma, PostgreSQL, and the AI SDK.
