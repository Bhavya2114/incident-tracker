# Incident Tracker

A MERN stack app for recording problems in a service (such as a website going down) and following them until they are fixed.

**Live app:** https://incident-tracker-rust.vercel.app

The first visit can take about a minute, because the free servers sleep when nobody is using them.

![Dashboard](docs/screenshots/dashboard.jpg)

## Features

- Report, edit and delete incidents
- Search incidents and filter them by severity and status
- Move each incident from open to investigating to resolved
- See every change and note in a timeline
- See open work, average time to fix, incidents per day and overdue critical incidents on a dashboard
- Watch the demo service break and recover live, including what its customers would see
- Follow each step of an incident as it happens, with a timer that stops when it is fixed
- Check a demo service every 30 seconds, report its problems and fix small ones automatically
- Message an engineer about bigger problems, and let them ask AI for the cause and a fix
- Let AI write a short report after an incident is resolved: what broke, why, and how to prevent it

| Incident list | Incident details |
| --- | --- |
| ![Incident list](docs/screenshots/incidents.jpg) | ![Incident details](docs/screenshots/incident-details.jpg) |

![Service health](docs/screenshots/service-health.jpg)

## How automatic fixes work

The `demo-service` folder holds a small service that can be broken on purpose. It only pretends to have a cache and a database, so this project does not repair real servers.

1. The backend checks the demo service every 30 seconds.
2. For each problem it finds, it creates an incident. Two parts can be broken at the same time. The same problem never gets a second incident while the first is unresolved.
3. For a small problem, it runs the fix, waits 3 seconds and checks the service again. If the problem is gone, the incident is resolved.
4. After 2 failed fixes, the incident becomes critical and an engineer is called.
5. When someone repairs the service, the next check sees that the problem is gone and resolves the incident.

| Problem | Severity | What happens |
| --- | --- | --- |
| Cache is full | Small | Fixed automatically |
| Cache is full and jammed | Small, then critical | The fix fails twice, then an engineer is called |
| Database is down | Critical | An engineer is called at once |
| No answer to 3 checks in a row | Critical | An engineer is called at once |

Fixes come from a fixed list in `server/src/constants/healthCheck.js`. Users cannot send commands for the server to run.

## How an engineer fixes a problem with AI

1. The app assigns the incident to the engineer with the fewest unresolved incidents and sends an in-app message.
2. The engineer opens the incident and clicks **Ask AI**. The backend sends the incident, its timeline and the state of the service to an AI model through [OpenRouter](https://openrouter.ai).
3. The AI answers with the likely cause and one fix from the fixed list. The backend checks the answer and rejects anything that is not in the list.
4. Nothing runs until the engineer clicks **Approve and run the fix**. Then the app runs it, checks the service, and resolves the incident if the problem is gone.
5. After the incident is resolved, the engineer can click **Write report with AI**. The report uses the incident and its timeline.

This needs a free OpenRouter key in `AI_API_KEY` in `server/.env`. Everything else works without it. The engineers' names are in `server/src/constants/engineers.js`.

## Technologies

- **MongoDB** with Mongoose
- **Express.js** 5
- **React.js** 19 with React Router, Vite and Lucide icons
- **Node.js** 22 or newer

## Run the backend

You need Node.js and a MongoDB database (local or [MongoDB Atlas](https://www.mongodb.com/atlas)).

1. Go to the server folder and install the packages:
   ```
   cd server
   npm install
   ```
2. Copy `.env.example` to `.env` and set `MONGO_URI` to your connection string.
3. Start the server:
   ```
   npm run dev
   ```
4. Open http://localhost:5000/api/health. It should show `"status": "ok"`.

Run the backend tests with `npm test`. They use a temporary database, so your own data is not touched. The first run may download MongoDB.

## Run the demo service

Use a second terminal:

```
cd demo-service
npm install
npm run dev
```

Run its tests with `npm test`.

If it is not running, the backend reports it as not responding after 3 missed checks.

## Run the frontend

Use a third terminal:

```
cd client
npm install
npm run dev
```

Open http://localhost:5173. To use a backend at another address, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

## Share the database with the live app

The live app and the developer's computer use the same database. Only one backend may run the health checks, or the two would open and resolve each other's incidents. So on the computer, `server/.env` has:

```
HEALTH_CHECKS=off
DEMO_SERVICE_URL=https://incident-tracker-demo-service.onrender.com
```

The local app then shows the online demo service, and the online backend checks it. Changes made locally also show up in the live app. With your own database, you don't need this.

## Put it online

The live app is already set up: the frontend runs on Vercel, and the backend and the demo service run on Render, all on free plans. A push to `main` updates the frontend. After a change to `server` or `demo-service`, use **Manual Deploy** in Render.

The steps below are only for putting **your own copy** online, from your own fork and accounts. Don't use them for the live app, because they would create a second set of services.

1. In MongoDB Atlas, allow access from anywhere (`0.0.0.0/0`) under **Network Access**, because free Render services have no fixed address.
2. In Render, create a **Blueprint** from your fork. It reads `render.yaml` and asks for the secret values.
3. In Vercel, import your fork, choose `client` as the root directory, and set `VITE_API_URL` to the backend address followed by `/api`.
4. In Render, set `CLIENT_URL` to the Vercel address (no `/` at the end) and `DEMO_SERVICE_URL` to the address of the demo service.

**Slow first visit:** free Render services sleep after 15 minutes without visitors, so the first visit can take about a minute.

## Frontend structure

| Folder in `client/src` | Job |
| --- | --- |
| `pages` | One component for each screen |
| `components` | Parts shared by the pages, such as the form and table |
| `hooks` | Loading data and running actions, with their error states |
| `api` | All calls to the backend |
| `utils` | Formatting dates and durations, and working out the steps of an incident |

## Backend structure

A request passes through these folders in `server/src`, in this order:

| Folder | Job |
| --- | --- |
| `routes` | Match a URL to its checks and controller |
| `middleware` | Validate requests and handle errors |
| `controllers` | Read the request and send the response |
| `services` | Hold the rules, such as which status changes are allowed |
| `models` | Define and validate the data stored in MongoDB |

`config` holds the settings and database connection, and `constants` holds the allowed values.

## API

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/health` | Check the server and database |
| GET | `/api/dashboard` | Get the numbers and lists on the dashboard. Optional: `timeZone`, such as `Asia/Kolkata` |
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents` | List incidents. Optional: `search`, `severity`, `status`, `page`, `limit` |
| GET | `/api/incidents/:id` | Get one incident and its timeline |
| PATCH | `/api/incidents/:id` | Edit title, description, service, severity or assignee |
| PATCH | `/api/incidents/:id/status` | Change the status |
| POST | `/api/incidents/:id/notes` | Add a note to the timeline. Body: `message`, 1 to 500 characters |
| POST | `/api/incidents/:id/ai-suggestion` | Ask AI for the cause and a fix |
| POST | `/api/incidents/:id/ai-suggestion/approve` | Run the suggested fix |
| POST | `/api/incidents/:id/ai-report` | Let AI write a report about a resolved incident |
| DELETE | `/api/incidents/:id` | Delete an incident and its timeline |
| GET | `/api/demo-service` | Get the live state of the demo service, the last health check and the latest automatic incidents |
| POST | `/api/demo-service/check` | Run a health check now |
| POST | `/api/demo-service/break` | Break the demo service. Body: `problem` (`cache_full`, `cache_stuck` or `database_down`) |
| POST | `/api/demo-service/repair` | Repair the demo service |
| GET | `/api/messages` | List the messages to engineers |
| PATCH | `/api/messages/:id/read` | Mark a message as read |

**Status rule:** an incident moves from `open` to `investigating` to `resolved`. Any other change returns 409.

**Overdue:** a critical incident is overdue when it is not resolved within an hour of being created.

**Errors** always look like this. `fields` appears only when incident data is invalid.

```json
{ "error": { "message": "Validation failed", "fields": { "title": "Title is required" } } }
```

## AI development experience

This project was built with AI help, mainly from **Claude** (Claude Code).

I first tried the Code0 VS Code extension. It planned the notes API ([plan](docs/code0/task1-notes-api-plan.md), [prompt](docs/code0/task1-notes-api-prompt.png)), but I could not get it to work properly for building the code, so I switched to Claude.

| Task | How AI helped | How it was tested |
| --- | --- | --- |
| Incident API | Claude wrote the models, routes, validation and status rules | Automated API tests. Status rules were also checked on a running server, including 8 requests at the same time |
| Notes API | Code0 wrote the plan and Claude wrote the code from it | Automated tests for note length, wrong input and missing incidents |
| React frontend | Claude built the pages, form and dashboard | The full flow in a browser. This showed that the critical label was hard to see on overdue rows, which was then fixed |
| Automatic fixes | Claude built the demo service, health checks and fix rules | Automated tests, and breaking the service in each of the 3 ways in a browser |
| AI help for engineers | Claude built the messages, the AI request and the approval step | Automated tests with a stand-in AI, including wrong answers, a wrong key and two approvals at the same time. Also tried with a real AI model on a database failure and a jammed cache |
| Dark design, live progress and AI report | Claude built the new look, the step view and the report | Automated tests for the report. The steps were checked in a browser for a fixed, a failed and an approved fix, and the report with a real AI model |
| Filters | Claude added the severity and status filters | In a browser, together with search, page changes and the back button |

## Known limitations

- There is no login, so anyone who can reach the API can change incidents, approve a fix or use up the free AI limit. For the same reason, everyone sees the messages of all engineers.
- Messages are shown only inside the app. Email or Slack would be the next step.
- All visitors together can send 20 AI requests an hour. The count is kept in memory, so it starts again when the backend restarts.
- AI answers can be wrong, which is why an engineer must approve each fix.
- An incident and its timeline event are saved one after the other, not in a single transaction. If the database fails between the two, the timeline can miss an entry.
- Health checks assume that only one copy of the backend is running. Two copies could report the same problem twice.
