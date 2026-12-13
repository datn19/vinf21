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
        throw error;
      });
  }
  return connection;
}
