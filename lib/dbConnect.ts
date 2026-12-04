import mongoose from "mongoose";

let isConnected = false;

export async function dbConnect(): Promise<typeof mongoose> {
  if (isConnected) return mongoose;

  try {
    const uri =
      process.env.MONGODB_URI ||
      `mongodb://${encodeURIComponent(process.env.DB_USERNAME || "")}:${encodeURIComponent(
        process.env.DB_PASS || ""
      )}@ac-dwrpxci-shard-00-00.o4cvr9a.mongodb.net:27017,ac-dwrpxci-shard-00-01.o4cvr9a.mongodb.net:27017,ac-dwrpxci-shard-00-02.o4cvr9a.mongodb.net:27017/${process.env.DB_NAME}?ssl=true&replicaSet=atlas-jhv7w4-shard-0&authSource=admin&retryWrites=true&w=majority&appName=Kodetritechnologies`;

    const db = await mongoose.connect(uri);

    isConnected = db.connections[0].readyState === 1;

    console.log("MongoDB Connected ✅");
  } catch (error) {
    console.error("MongoDB Connection Error ❌", error);
  }

  return mongoose;
}

export default dbConnect;
