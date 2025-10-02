import { MongoClient } from 'mongodb';

export async function connectToDatabase() {
  const client = new MongoClient(process.env.MONGODB_URI, {
    connectTimeoutMS: 5000,
    socketTimeoutMS: 30000
  });
  
  await client.connect();
  return client;
}