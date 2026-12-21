# Relay • Incident desk

When an outage is reported in chat, ownership and the final fix can get lost across messages. Relay keeps the affected service, severity, owner and resolution together in one searchable place.

![Incident dashboard with six fictional incidents](docs/desk.png)

[View the incident editor on a phone](docs/mobile.png)

## Run locally

Use Node.js 24 LTS with npm. Run these commands from the folder containing package.json.

```sh
npm ci
npm run demo
```

Open http://127.0.0.1:4000 after the ready message. The first demo run downloads a MongoDB 7.0.24 executable for your platform. Allow time for the download. Demo mode starts a real local MongoDB process, stores its data under .data and adds six fictional incidents when the collection is empty. Stop with Ctrl+C. Restart the command after changing the source. Demo mode ignores MONGODB_URI.

### Use your own database

If the demo download fails, start MongoDB Community locally or use an Atlas database. Copy .env.example to .env and set MONGODB_URI to the connection string including the database name. Use a dedicated development database. Never commit .env. The default is mongodb://127.0.0.1:27017/relay.

- Run `npm run dev` to build and start without inserting samples.
- Run `npm run sample` to populate an empty collection before starting.
- Run `npm run build` to bundle the frontend and `npm start` to serve a previous build. Set PORT in .env if 4000 is busy in this mode.

## Workflow

1. Choose **New incident**. Enter the title, service, severity and symptoms. Leave the owner blank if nobody has taken the issue.
2. Select a row to assign an owner and change the status to **Investigating**.
3. Select **Resolved** and describe the fix. The API rejects missing or whitespace-only fixes. Reopen an incident if symptoms return.
4. Filter by status and severity or search by title, owner or service. The cards always show totals for the entire dataset. Saving clears filters so the latest change is visible.
5. Delete an incorrect report from its editor after confirmation. Refresh to see changes from another tab.

## Architecture

React renders the board and editor in client/main.jsx. The browser uses client/api.js to send JSON over same-origin HTTP. Express serves the Vite build and validates writes with Zod in server/app.js. server/index.js connects the MongoDB Node driver and injects the incidents collection into the app. Tests can supply an isolated collection without using development data.

| Method | Endpoint | Success |
| --- | --- | --- |
| GET | /api/incidents | 200, latest updates first |
| POST | /api/incidents | 201, saved incident with ID |
| PUT | /api/incidents/:id | 200, updated incident |
| DELETE | /api/incidents/:id | 204, empty body |

POST and PUT accept all seven editable fields. MongoDB generates the ID and the server controls timestamps.

```json
{
  "title": "Image uploads fail",
  "service": "Media",
  "severity": "High",
  "owner": "",
  "details": "Uploads above 1 MB return an error.",
  "status": "Open",
  "resolution": ""
}
```

Invalid input returns 400, missing records return 404, oversized requests return 413 and database failures return 503. Errors include an error string. The editor stays open when a write fails.

## Verification

Run `npm test`. Node's test runner starts a separate temporary MongoDB instance, which also needs the binary download or a compatible local mongod specified through MONGOMS_SYSTEM_BINARY. The tests exercise HTTP calls and check stored documents directly.

- Create, reject incomplete resolution, verify unchanged data, resolve, list, delete and repeat deletion.
- Reject blank, unexpected, oversized and incorrectly typed fields and invalid severity.
- Reject malformed JSON and invalid IDs.

Manual regression check — create a test incident, edit it, try resolving without a fix, add a valid fix, reload, search for the title, then delete it. Check a narrow viewport and verify that no horizontal scrolling is needed.

## Limitations

Designed for local assessment with fictional data. No sign-in, authorization or audit history. Keep it on localhost. All records load together, edits are last-write-wins, and deletes are permanent. Demo mode restores samples on launch if all records were removed.

## AI development experience

ChatGPT assisted with the initial implementation, tests and documentation.

### Code0 activity log

Pending hands-on use in VS Code. Replace this note and the example row with 3–5 verified activities before submission.

| Task and file | What Code0 suggested | What I checked myself | Actual outcome |
| --- | --- | --- | --- |
| Pending | Pending | Pending | Pending |
