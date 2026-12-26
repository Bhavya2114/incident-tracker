import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { startHealthChecks } from './services/healthCheckService.js';

try {
  await connectDatabase(env.mongoUri, env.dbName);
  console.log('Connected to MongoDB');
} catch (error) {
  console.error(`Could not connect to MongoDB: ${error.message}`);
  process.exit(1);
}

app.listen(env.port, (error) => {
  if (error) {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  }
  console.log(`Server running on http://localhost:${env.port}`);
  if (env.healthChecksOn) startHealthChecks();
  else console.log('Health checks are off (HEALTH_CHECKS=off)');
});
