import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is missing. Add it to server/.env');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
