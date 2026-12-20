const mongoose = require('mongoose');

let memoryServerInstance = null;

/**
 * Connect to MongoDB using Mongoose.
 * Uses MONGODB_URI first (Local MongoDB or MongoDB Atlas).
 * In development, if AUTO_MEMORY_DB is not 'false' and the external MongoDB
 * server is unreachable, falls back to mongodb-memory-server so the app can
 * still run smoothly out of the box for local testing and demos.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_ecommerce';
  const allowMemoryFallback =
    process.env.NODE_ENV !== 'production' && process.env.AUTO_MEMORY_DB !== 'false';

  mongoose.set('strictQuery', true);

  if (process.env.FORCE_MEMORY_DB === 'true') {
    return connectMemoryDB();
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log(`[DB] Connected to MongoDB at ${mongoose.connection.host}/${mongoose.connection.name}`);
    return { mode: 'external', uri };
  } catch (err) {
    if (!allowMemoryFallback) {
      console.error('[DB] Failed to connect to MongoDB:', err.message);
      throw err;
    }

    console.warn(`[DB] Could not reach MongoDB (${err.message}).`);
    console.warn('[DB] Attempting in-memory MongoDB fallback for local development...');
    return connectMemoryDB();
  }
}

async function connectMemoryDB() {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServerInstance = await MongoMemoryServer.create({
    instance: {
      dbName: 'codealpha_ecommerce',
      launchTimeout: 30000,
    },
  });
  const memUri = memoryServerInstance.getUri();
  await mongoose.connect(memUri);
  console.log('[DB] Connected to in-memory MongoDB (data resets when server stops).');
  return { mode: 'memory', uri: memUri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}

module.exports = { connectDB, disconnectDB };
