import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalWithMongoose = globalThis as typeof globalThis & {
  __mongooseCache?: MongooseCache;
};

const cached: MongooseCache = globalWithMongoose.__mongooseCache || {
  conn: null,
  promise: null,
};

globalWithMongoose.__mongooseCache = cached;

export async function dbConnect(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  try {
    if (!cached.promise) {
      const uri =
        process.env.MONGODB_URI ||
        `mongodb://${encodeURIComponent(process.env.DB_USERNAME || "")}:${encodeURIComponent(
          process.env.DB_PASS || ""
        )}@ac-dwrpxci-shard-00-00.o4cvr9a.mongodb.net:27017,ac-dwrpxci-shard-00-01.o4cvr9a.mongodb.net:27017,ac-dwrpxci-shard-00-02.o4cvr9a.mongodb.net:27017/${process.env.DB_NAME}?ssl=true&replicaSet=atlas-jhv7w4-shard-0&authSource=admin&retryWrites=true&w=majority&appName=Kodetritechnologies`;

      cached.promise = mongoose.connect(uri, {
        bufferCommands: false,
      });
    }

    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    console.error("MongoDB Connection Error ❌", error);
  }

  return mongoose;
}

export default dbConnect;
