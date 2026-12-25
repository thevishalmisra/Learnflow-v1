# LearnFlow

LearnFlow is an interactive programming-learning workspace built with Next.js. It combines YouTube lessons, a Monaco-powered editor, code execution, guided practice, study notes, and Gemini-powered programming help in one interface.

## Features

- Watch YouTube lessons alongside the code editor.
- Write and run JavaScript, TypeScript, Python, Java, C, C++, PHP, Go, and Rust.
- Build HTML, CSS, and JavaScript with a live web preview.
- Pass standard input to supported Judge0 programs and inspect their output.
- Ask a Gemini programming mentor questions with the current language, code, and lesson URL as context.
- Request AI-assisted explanations for execution errors using a Supabase vector knowledge base.
- Create timestamped lesson notes, generate AI summaries, and export notes as PDF.
- Work through browser-based JavaScript practice challenges with saved progress.
- Download source files or export web projects as ZIP archives.
- Switch between responsive light and dark themes.
- Collect newsletter subscriptions through Supabase.

## Tech stack

- [Next.js 16](https://nextjs.org/) and the App Router
- [React 19](https://react.dev/) and TypeScript
- [Tailwind CSS 3](https://tailwindcss.com/)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- [Judge0](https://judge0.com/) for server-side code execution
- [Google Gemini](https://ai.google.dev/) for mentoring, summaries, embeddings, and error explanations
- [Supabase](https://supabase.com/) with pgvector for persistence and retrieval

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- npm
- API credentials for the optional integrations you want to use

### Install and run

```bash
git clone https://github.com/thevishalmisra/Learnflow-v1.git
cd Learnflow-v1
npm install
```

Create `.env.local` in the project root. The integration variables are documented below; features whose required variables are absent will report that they are unavailable.

```dotenv
# Judge0 code execution
JUDGE0_API_KEY=
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com

# Gemini mentor, note summaries, and error explanations
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_EMBEDDING_MODEL=gemini-embedding-001

# Supabase newsletter storage and error-knowledge retrieval
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Optional canonical URL used by site metadata
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Keep `JUDGE0_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` server-side. Do not prefix them with `NEXT_PUBLIC_` or commit `.env.local`.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase and RAG setup

Supabase is required for newsletter subscriptions and AI error explanations. Apply the SQL migrations in `supabase/migrations` to a Supabase project. They create:

- `error_knowledge`, its vector index, and the `match_error_knowledge` function
- `newsletter_subscribers`

After setting the Supabase and Gemini environment variables, ingest the bundled programming-error guides:

```bash
npm run rag:ingest
```

The ingestion command reads `rag/knowledge/error-guides.json`, creates Gemini embeddings, and upserts the resulting records into Supabase. Re-run it after changing the knowledge file.

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Product landing page |
| `/app-page` | Video, editor, AI mentor, and smart-notes workspace |
| `/practice` | JavaScript practice challenges |
| `/courses/[language]` | Language-specific course overview |
| `/docs` | In-app user documentation |
| `/about` | Project overview |
| `/contact` | Contact and support information |
| `/privacy` | Privacy policy |
| `/terms` | Terms of service |

## Supported languages

| Language | Execution mode |
| --- | --- |
| JavaScript | Runs in the browser |
| TypeScript | Judge0 API |
| Python | Judge0 API |
| Java | Judge0 API |
| C | Judge0 API |
| C++ | Judge0 API |
| PHP | Judge0 API |
| Go | Judge0 API |
| Rust | Judge0 API |
| Web (HTML/CSS/JS) | Live browser preview |

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint with zero warnings allowed |
| `npm run rag:ingest` | Ingest the bundled error knowledge into Supabase |

## Project structure

```text
Learnflow-v1/
|-- public/                  # Static assets and the practice web worker
|-- rag/
|   |-- knowledge/           # Error-explanation source documents
|   `-- scripts/             # RAG ingestion scripts
|-- src/
|   |-- app/                 # App Router pages and API route handlers
|   |-- backend/             # Shared server-only utilities
|   `-- frontend/
|       |-- components/      # React UI components
|       |-- constants/       # Languages, examples, and practice data
|       |-- services/        # Code-execution services
|       |-- styles/          # Editor-specific styles
|       `-- utils/           # Browser utilities and export helpers
|-- supabase/migrations/     # Database and pgvector migrations
`-- package.json             # Scripts and dependencies
```

## Development notes

To add a language, update:

1. `src/frontend/constants/languages.ts`
2. `src/frontend/constants/exampleCode.ts`
3. `src/frontend/services/CodeExecutionService.ts`

API routes live under `src/app/api`. Reusable server-only logic belongs in `src/backend`; reusable browser code belongs in `src/frontend`.

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

## Deployment

Deploy the app to a Node.js-capable Next.js host such as Vercel. Add the same environment variables to the deployment platform and apply the Supabase migrations before enabling newsletter or RAG-backed features.

For production, set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin and keep all service credentials in the host's server-side secret store.

## Contributing

1. Fork the repository and create a focused branch.
2. Make the change and update documentation or tests where appropriate.
3. Run `npm run lint` and `npm run build`.
4. Open a pull request describing the behavior and verification steps.

## Support

Open a GitHub issue or email `ramanvishal29@gmail.com`.
