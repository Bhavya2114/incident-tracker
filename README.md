# Incident Tracker

A MERN stack app that finds problems in a service, fixes small ones automatically, and helps engineers fix the bigger ones with AI.

**Live app:** https://incident-tracker-rust.vercel.app (the first visit can take about a minute, because the free servers sleep)

![Service health page while the demo database is down](docs/screenshots/service-health.png)

| AI help, waiting for approval | AI report after the fix |
| --- | --- |
| ![AI help](docs/screenshots/ai-help.jpg) | ![AI report](docs/screenshots/ai-report.jpg) |
| **Dashboard** | **Incident list** |
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Incident list](docs/screenshots/incidents.jpg) |

## Features

- Report, edit, delete, search and filter incidents, and add notes to their timeline
- Dashboard with open work, average time to fix, incidents per day and overdue critical incidents
- Health check every 30 seconds that reports problems and fixes small ones
- Live view of each step, from finding the problem to fixing it
- Message to an engineer about bigger problems
- AI that suggests the cause and a fix, gives steps to try for incidents people report, and writes a report afterwards

## How it works

To try it, open **Service health** in the live app and break the demo service. It only pretends to have a cache and a database, so no real server is repaired.

| Problem | What happens |
| --- | --- |
| Cache is full | The app clears the cache and resolves the incident |
| Cache is full and jammed | The fix fails twice, the incident becomes critical, and an engineer gets a message |
| Database is down, or no answer to 3 checks | An engineer gets a message at once |

The engineer clicks **Ask AI** to get the likely cause and one fix. Fixes come from a fixed list in the code, and nothing runs until the engineer approves it.

For an incident that a person reports, **Ask AI** gives a likely cause and steps to try. The app cannot see or change that service, so the person does the steps.

## Technologies

- **MongoDB** with Mongoose
- **Express.js** 5 on **Node.js** 22
- **React.js** 19 with React Router and Vite
- **OpenRouter** for AI
- **Vercel** and **Render** for hosting

## Architecture

```
React (Vercel)  →  Express API (Render)  →  MongoDB Atlas
                        ├→  Demo service (Render)
                        └→  OpenRouter AI
```

In `server/src`, a request goes through `routes` → `middleware` (checks the input) → `controllers` → `services` (the rules) → `models` (the data).

<details>
<summary>API routes</summary>

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/health` | Check the server and database |
| GET | `/api/dashboard` | Get the dashboard numbers |
| GET, POST | `/api/incidents` | List or create incidents |
| GET, PATCH, DELETE | `/api/incidents/:id` | Get, edit or delete an incident |
| PATCH | `/api/incidents/:id/status` | Move from open to investigating to resolved |
| POST | `/api/incidents/:id/notes` | Add a note |
| POST | `/api/incidents/:id/ai-suggestion` | Ask AI for a cause and a fix |
| POST | `/api/incidents/:id/ai-suggestion/approve` | Run the suggested fix |
| POST | `/api/incidents/:id/ai-advice` | Ask AI for steps to try on an incident a person reported |
| POST | `/api/incidents/:id/ai-report` | Write a report with AI |
| GET | `/api/demo-service` | Get the live state of the demo service |
| POST | `/api/demo-service/check`, `/break`, `/repair` | Check, break or repair it. The app has no repair button: `/repair` only resets the demo |
| GET | `/api/messages` | List messages to engineers |
| PATCH | `/api/messages/:id/read` | Mark a message as read |

</details>

## Run it locally

You need Node.js 22 and a MongoDB connection string. Copy `server/.env.example` to `server/.env` and set `MONGO_URI`. `AI_API_KEY` is needed only for the AI features.

Run `npm install` and then `npm run dev` in each of these folders, in separate terminals: `demo-service`, `server`, `client`. Then open http://localhost:5173.

Run the tests with `npm test` in `server` or `demo-service`.

If your computer uses the same database as an online copy, set `HEALTH_CHECKS=off` and the online `DEMO_SERVICE_URL` in `server/.env`, so that only one backend runs the health checks.

## AI development experience

I used two AI tools. **Claude** (Claude Code) wrote the code for all parts of the app, including the tasks in the Code0 table. The **Code0** VS Code extension helped with planning, answers and a code review.

### How I used Code0

| No. | Task | How Code0 helped | What was verified | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Plan the notes API | It read the code and planned which files to change, the input rules, the test cases and the risks ([prompt](docs/code0/task1-notes-api-prompt.png), [plan](docs/code0/task1-notes-api-plan.md)) | Automated tests for note length, wrong input and missing incidents | The notes API works and follows the plan. Claude wrote the code, because I could not get Code0 to work properly for building it |
| 2 | Incident API | I asked it for planning and answers about the models, routes, input checks and status rules | Automated API tests | Incidents can be created, edited and moved through each status. Claude wrote the final code |
| 3 | React frontend | I asked it for planning and answers about the pages and filters | Checked in a browser | The dashboard, incident list and details pages work. Claude wrote the final code |
| 4 | Automatic fixes | I asked it for planning and answers about the health checks and fix rules | Automated tests, and breaking the demo service in a browser | Small problems are fixed automatically and bigger ones go to an engineer. Claude wrote the final code |
| 5 | Code review | It found three weak points: an approved fix could stay "running" after a server restart, the Service health page disappeared after one failed refresh, and editing the severity changed the "Fixed automatically" count | Each point was checked in the code. Automated tests cover the first and third, and the second was checked in a browser | All three are fixed, with Claude's help ([commit](https://github.com/Bhavya2114/incident-tracker/commit/a53d279)) |

### How I used Claude

| Task | How Claude helped | How it was tested |
| --- | --- | --- |
| Dark design and live progress | Claude built the new look and the step-by-step view of an incident | In a browser, for a fixed, a failed and an approved fix |
| AI help and report | Claude built the messages, AI requests and approval step | Automated tests with a stand-in AI, then a real AI model |

## Known limitations

- There is no login, so any visitor can change incidents, approve a fix or use up the AI limit (20 requests an hour for everyone together).
- Messages are shown only inside the app, not sent by email or Slack.
- AI answers can be wrong, which is why an engineer must approve each fix.
- Only one backend may run the health checks. Two could report the same problem twice.
