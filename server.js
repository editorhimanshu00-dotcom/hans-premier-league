const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, 'data.json');
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'hpl-admin-123';

const blank = {
  tournament: { name: 'HANS PREMIER LEAGUE', season: '2026', overs: 20 },
  teams: [],
  players: [],
  matches: []
};

function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    return {
      tournament: parsed.tournament || structuredClone(blank.tournament),
      teams: Array.isArray(parsed.teams) ? parsed.teams.map(t => ({ logo: '', ...t })) : [],
      players: Array.isArray(parsed.players) ? parsed.players : [],
      matches: Array.isArray(parsed.matches) ? parsed.matches : []
    };
  } catch {
    fs.writeFileSync(DATA, JSON.stringify(blank, null, 2));
    return structuredClone(blank);
  }
}

let db = load();

function save() {
  fs.writeFileSync(DATA, JSON.stringify(db, null, 2));
}

app.use(express.json({ limit: '5mb' }));
app.set('trust proxy', 1);
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-hpl-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: 'auto',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use(express.static(__dirname));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

const admin = (req, res, next) => req.session.admin
  ? next()
  : res.status(401).json({ error: 'Admin login required' });

app.get('/api/state', (req, res) => res.json({
  tournament: db.tournament,
  teams: db.teams,
  players: db.players,
  matches: db.matches,
  admin: !!req.session.admin
}));

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.admin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'Invalid username or password' });
});

app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

app.put('/api/tournament', admin, (req, res) => {
  db.tournament = { ...db.tournament, ...req.body };
  save();
  res.json(db.tournament);
});

app.post('/api/teams', admin, (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Team name is required' });
  const t = {
    id: Date.now().toString(),
    name,
    short: String(req.body.short || name.slice(0, 3)).toUpperCase(),
    city: req.body.city || '',
    color: req.body.color || '#d5a84b',
    logo: typeof req.body.logo === 'string' ? req.body.logo : ''
  };
  db.teams.push(t);
  save();
  res.json(t);
});

app.put('/api/teams/:id', admin, (req, res) => {
  const team = db.teams.find(x => x.id === req.params.id);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  if (req.body.name !== undefined) {
    const cleanName = String(req.body.name).trim();
    if (!cleanName) return res.status(400).json({ error: 'Team name is required' });
    team.name = cleanName;
  }
  if (req.body.short !== undefined) team.short = String(req.body.short).toUpperCase();
  if (req.body.city !== undefined) team.city = String(req.body.city);
  if (req.body.color !== undefined) team.color = String(req.body.color);
  if (req.body.logo !== undefined) team.logo = typeof req.body.logo === 'string' ? req.body.logo : '';
  save();
  res.json(team);
});

app.delete('/api/teams/:id', admin, (req, res) => {
  db.teams = db.teams.filter(x => x.id !== req.params.id);
  db.players = db.players.filter(x => x.teamId !== req.params.id);
  save();
  res.json({ ok: true });
});

app.post('/api/players', admin, (req, res) => {
  const { name, teamId } = req.body || {};
  if (!name || !db.teams.some(t => t.id === teamId)) {
    return res.status(400).json({ error: 'Player name and valid team are required' });
  }
  const p = {
    id: Date.now().toString(),
    name: String(name).trim(),
    teamId,
    role: req.body.role || 'Player',
    jersey: req.body.jersey || ''
  };
  db.players.push(p);
  save();
  res.json(p);
});

app.delete('/api/players/:id', admin, (req, res) => {
  db.players = db.players.filter(x => x.id !== req.params.id);
  save();
  res.json({ ok: true });
});

app.post('/api/matches', admin, (req, res) => {
  const { teamA, teamB, date, venue } = req.body || {};
  if (!db.teams.some(t => t.id === teamA) || !db.teams.some(t => t.id === teamB) || teamA === teamB) {
    return res.status(400).json({ error: 'Select two different valid teams' });
  }
  const m = {
    id: Date.now().toString(),
    teamA,
    teamB,
    date: date || '',
    venue: venue || '',
    status: 'Upcoming',
    innings: [],
    result: '',
    mom: '',
    events: []
  };
  db.matches.push(m);
  save();
  res.json(m);
});

app.delete('/api/matches/:id', admin, (req, res) => {
  db.matches = db.matches.filter(x => x.id !== req.params.id);
  save();
  res.json({ ok: true });
});

app.post('/api/matches/:id/ball', admin, (req, res) => {
  const m = db.matches.find(x => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Match not found' });
  const { runs = 0, extra = 'none', wicket = false, batter = '', bowler = '' } = req.body || {};
  if (!['none', 'wide', 'no-ball', 'bye', 'leg-bye'].includes(extra)) {
    return res.status(400).json({ error: 'Invalid extra' });
  }
  const n = Number(runs);
  if (!Number.isInteger(n) || n < 0 || n > 6) {
    return res.status(400).json({ error: 'Runs must be from 0 to 6' });
  }
  const legal = !['wide', 'no-ball'].includes(extra);
  const total = n + (['wide', 'no-ball'].includes(extra) ? 1 : 0);
  let inn = m.innings[m.innings.length - 1];
  if (!inn || inn.closed) {
    inn = { teamId: m.innings.length === 0 ? m.teamA : m.teamB, runs: 0, wickets: 0, balls: 0, closed: false };
    m.innings.push(inn);
  }
  inn.runs += total;
  if (wicket) inn.wickets++;
  if (legal) inn.balls++;
  if (inn.wickets >= 10 || inn.balls >= Number(db.tournament.overs || 20) * 6) inn.closed = true;
  m.events.push({ runs: n, extra, wicket: !!wicket, batter, bowler, at: new Date().toISOString() });
  m.status = 'Live';
  save();
  res.json(m);
});

app.post('/api/matches/:id/finish', admin, (req, res) => {
  const m = db.matches.find(x => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Match not found' });
  m.status = 'Completed';
  m.result = String(req.body.result || 'Match completed');
  m.mom = String(req.body.mom || '');
  if (m.innings.length) m.innings[m.innings.length - 1].closed = true;
  save();
  res.json(m);
});

app.get('/api/export', (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="hpl-backup.json"');
  res.json(db);
});

app.post('/api/import', admin, (req, res) => {
  const d = req.body;
  if (!d || !Array.isArray(d.teams) || !Array.isArray(d.matches) || !Array.isArray(d.players)) {
    return res.status(400).json({ error: 'Invalid backup file' });
  }
  db = d;
  save();
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`HANS PREMIER LEAGUE running at http://localhost:${PORT}`));
