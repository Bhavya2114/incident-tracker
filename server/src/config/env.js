import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  // Optional. Replaces the database name in MONGO_URI, so the online app has its own data.
  dbName: process.env.DB_NAME,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // Any service with an OpenAI-style chat API works. "openrouter/free" picks a free model.
  aiApiUrl: process.env.AI_API_URL || 'https://openrouter.ai/api/v1',
  aiApiKey: process.env.AI_API_KEY,
  aiModel: process.env.AI_MODEL || 'openrouter/free',
  aiRequestsPerHour: 20,
  // How long to wait after a fix before checking if it worked.
  fixWaitMs: 3000,
  demoServiceUrl: process.env.DEMO_SERVICE_URL || 'http://localhost:5001',
};
