# HANS PREMIER LEAGUE

A responsive cricket tournament management web app with an admin area, teams, players, fixtures, live ball entry, score display, standings and JSON backup.

## Requirements
- Node.js 18 or newer
- Internet connection for the first `npm install` (to download Express dependencies)

## Run on Windows
1. Extract the ZIP.
2. Open the extracted `hpl_app` folder in VS Code.
3. Open Terminal in that folder.
4. Run `npm install`
5. Run `npm start`
6. Open http://localhost:3000

## Admin login
- Username: `admin`
- Password: `hpl-admin-123`

Change the default password before putting the app online. You can set environment variables `ADMIN_USER`, `ADMIN_PASS`, and `SESSION_SECRET` before starting the server. For example in PowerShell:

```powershell
$env:ADMIN_USER="youradmin"
$env:ADMIN_PASS="your-strong-password"
$env:SESSION_SECRET="a-long-random-secret"
npm start
```

## Data and backup
Data is stored in `data.json`, created automatically on first run. Use **Download Backup** in the admin dashboard to export a JSON backup. Keep backups in a safe place.

## Important scoring notes
This is a functional first release. Ball entry supports runs 0–6, wickets, wide, no-ball, bye and leg-bye. It records the innings totals and legal balls. The league table awards 2 points for a win and 1 for a tie/no winner; the winning team is identified from the result text entered by the admin. For correct standings, enter both innings and include the winning team name in the result text. Advanced scorecard features such as strike rotation, over-by-over commentary, player dismissal types, bowling figures and automatic DLS are not included in this release.

## Online deployment
This package is ready to run locally. Public internet deployment requires a Node.js hosting provider, persistent storage for `data.json` (or a managed database), HTTPS, and strong environment secrets. Do not expose the default admin password online.
