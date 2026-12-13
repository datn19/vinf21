import mongoose from 'mongoose';

let connection;

export function connectDatabase() {
  if (mongoose.connection.readyState === 0) connection = undefined;
  if (!connection) {
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.DB_NAME || 'vinf21';
    if (!uri || uri.includes('<db_password>')) {
      throw new Error(
        'Configure MONGODB_URI in backend/.env before connecting.',
      );
    }
    connection = mongoose
      .connect(uri, {
        dbName,
        autoIndex: false,
        autoCreate: false,
        maxPoolSize: 8,
        serverSelectionTimeoutMS: 8000,
        appName: 'vinf21-backend',
      })
      .catch((error) => {
        connection = undefined;
        // Never log the URI, host names or driver messages.
        const nodes = [...(error.reason?.servers?.values() || [])];
        const cause = nodes.find((node) => node.error)?.error;
        const codes = [error.code, cause?.code, cause?.cause?.code];
        const category = codes.some((code) => [18, 8000].includes(code))
          ? 'authentication'
          : codes.some((code) => ['ENOTFOUND', 'EAI_AGAIN'].includes(code))
            ? 'dns'
            : error.name === 'MongooseServerSelectionError'
              ? 'server-selection'
              : 'connection';
        console.warn('Atlas connection failed', category, 'nodes', nodes.length);
        throw error;
      });
  }
  return connection;
}
