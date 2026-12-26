import mongoose from 'mongoose';

export async function connectDatabase(uri, dbName) {
  if (!uri) {
    throw new Error('MONGO_URI is missing. Add it to server/.env');
  }

  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
