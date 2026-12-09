import mongoose from 'mongoose';

export function connect() {
  if (!process.env.MONGO_URI) throw new Error('Configura MONGO_URI.');
  return mongoose.connect(process.env.MONGO_URI);
}
