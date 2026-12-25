import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // How long to wait after a fix before checking if it worked.
  fixWaitMs: 3000,
  demoServiceUrl: process.env.DEMO_SERVICE_URL || 'http://localhost:5001',
};
