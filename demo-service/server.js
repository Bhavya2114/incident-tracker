import express from 'express';

// A pretend service. It has no real cache or database, only this state in memory,
// so breaking and fixing it is safe. Restarting it makes it healthy again.
const HEALTHY = { cacheFull: false, cacheStuck: false, databaseDown: false };
let state = { ...HEALTHY };

const BREAK_ACTIONS = {
  cache_full: { cacheFull: true },
  // The cache is full and clearing it does not help, so the automatic fix must fail.
  cache_stuck: { cacheFull: true, cacheStuck: true },
  database_down: { databaseDown: true },
};

// Several parts can be broken at the same time.
function findProblems() {
  const problems = [];
  if (state.databaseDown) problems.push('database_down');
  if (state.cacheFull) problems.push('cache_full');
  return problems;
}

const app = express();
app.use(express.json());

// The website depends on the other two parts, so it is affected when one of them breaks.
function describeParts() {
  let website = 'ok';
  if (state.databaseDown) website = 'down';
  else if (state.cacheFull) website = 'slow';

  return {
    website: { status: website },
    cache: state.cacheFull
      ? { status: 'full', usedPercent: 100 }
      : { status: 'ok', usedPercent: 40 },
    database: { status: state.databaseDown ? 'down' : 'ok' },
  };
}

app.get('/health', (req, res) => {
  const problems = findProblems();
  const healthy = problems.length === 0;
  res.status(healthy ? 200 : 503).json({ healthy, problems, parts: describeParts() });
});

app.post('/break', (req, res) => {
  const problem = req.body?.problem;
  if (!Object.hasOwn(BREAK_ACTIONS, problem ?? '')) {
    return res.status(400).json({ error: { message: 'Unknown problem' } });
  }
  // Keep what is already broken: breaking one part must not repair another.
  state = { ...state, ...BREAK_ACTIONS[problem] };
  res.status(204).end();
});

app.post('/clear-cache', (req, res) => {
  if (!state.cacheStuck) state.cacheFull = false;
  res.status(204).end();
});

app.post('/restart-cache', (req, res) => {
  state = { ...state, cacheFull: false, cacheStuck: false };
  res.status(204).end();
});

app.post('/reconnect-database', (req, res) => {
  state = { ...state, databaseDown: false };
  res.status(204).end();
});

// Stands in for a person repairing the service by hand.
app.post('/repair', (req, res) => {
  state = { ...HEALTHY };
  res.status(204).end();
});

const port = Number(process.env.PORT) || 5001;

app.listen(port, (error) => {
  if (error) {
    console.error(`Could not start the demo service: ${error.message}`);
    process.exit(1);
  }
  console.log(`Demo service running on http://localhost:${port}`);
});
