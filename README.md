# Incident Tracker

A MERN stack app for recording problems in a service (such as a website going down) and following them until they are fixed.

> Work in progress. The backend is ready. The frontend, automatic fixes and screenshots will be added as they are built.

## Technologies

- **MongoDB** with Mongoose
- **Express.js** 5
- **React.js** (coming next)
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

Run the tests with `npm test`. They use a temporary database, so your own data is not touched. The first run may download MongoDB.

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
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents` | List incidents. Optional: `search`, `severity`, `status`, `page`, `limit` |
| GET | `/api/incidents/:id` | Get one incident and its timeline |
| PATCH | `/api/incidents/:id` | Edit title, description, service, severity or assignee |
| PATCH | `/api/incidents/:id/status` | Change the status |
| POST | `/api/incidents/:id/notes` | Add a note to the timeline. Body: `message`, 1 to 500 characters |
| DELETE | `/api/incidents/:id` | Delete an incident and its timeline |

**Status rule:** an incident moves from `open` to `investigating` to `resolved`. Any other change returns 409.

**Errors** always look like this. `fields` appears only when incident data is invalid.

```json
{ "error": { "message": "Validation failed", "fields": { "title": "Title is required" } } }
```

## Known limitations

- There is no login, so anyone who can reach the API can change incidents.
- An incident and its timeline event are saved one after the other, not in a single transaction. If the database fails between the two, the timeline can miss an entry.
