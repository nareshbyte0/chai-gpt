This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Coding workspace

- Open **Code tools** for the JavaScript and TypeScript playground, line diff viewer, and interactive quiz.
- Use **Run**, **Compare**, or **Review** on a supported code block to open the corresponding tool or prepare a review prompt.
- Open **Projects & models** to create projects and add project context. Assign a chat from its header and filter the sidebar by project.
- Pin chats with the pin button in the sidebar. Export a chat from its header as Markdown.
- Use the microphone button for voice input when your browser supports speech recognition. Your browser may use an external speech service.
- Select Review or Learn in the task menu for guided chat responses.

Projects, pins, model choices, and snippets are stored in the current browser. Assigned project context is sent with chat requests. TypeScript playground code is compiled by the app and executed in a browser worker. The playground supports standalone examples without package imports.

To offer additional models, set `OPENAI_MODELS` to a comma-separated list of model IDs available to your account. `OPENAI_MODEL` sets the default. Restart the app after changing these values.

Run the workspace tests with `bun test tests/workspace-features.test.ts`.

## Developer studio

Open **Developer studio** in the sidebar for project generation, public GitHub imports, a highlighted file editor, version history, reusable prompts, tutor and interview sessions, documentation, flowcharts, and usage analytics.

Studio files and progress are saved in the current browser. Imported files are loaded on demand through GitHub’s public API. Export loaded files as a ZIP from the editor. AI generation sends the entered description or code to the configured model.

Run the new tests with `bun test tests/developer-studio.test.ts`.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
