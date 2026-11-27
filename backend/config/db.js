import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { seedIfEmpty } from "../services/seed.js";


export async function connectDb() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("[db] MongoDB connected successfully");
  } catch (error) {
    console.error("[db] MongoDB connection failed:", error.message);
    process.exit(1);
  }
}