import mongoose from "mongoose";
import { getMongoUri } from "@/lib/env";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  uri: string | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__mongooseCache ?? {
  conn: null,
  promise: null,
  uri: null,
};

globalThis.__mongooseCache = cached;

export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = getMongoUri();

  if (cached.conn && cached.uri === uri) {
    return cached.conn;
  }

  if (cached.conn && cached.uri !== uri) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
    cached.uri = null;
  }

  if (!cached.promise) {
    cached.uri = uri;
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    cached.uri = null;
    throw error;
  }

  return cached.conn;
}
