import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { seedIfEmpty } from "../services/seed.js";

let memory;

export async function connectDb() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  let uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("[db] MONGODB_URI is not set. Starting an in-memory MongoDB for local development.");
    memory = await MongoMemoryServer.create({ instance: { dbName: "carelink" } });
    uri = memory.getUri();
  }

  await mongoose.connect(uri);
  await seedIfEmpty();
  console.info("[db] Connected");
  return mongoose.connection;
}
