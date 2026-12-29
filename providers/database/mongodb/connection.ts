import mongoose from "mongoose";

interface MongooseCache { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null; }
declare global { var zmzaiCloudMongooseCache: MongooseCache | undefined; }

const cache: MongooseCache = global.zmzaiCloudMongooseCache ?? { conn: null, promise: null };
if (process.env.NODE_ENV !== "production") global.zmzaiCloudMongooseCache = cache;

export async function connectMongo(uri: string): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  cache.promise ??= mongoose.connect(uri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 1000,
    connectTimeoutMS: 1000,
    socketTimeoutMS: 2000,
  }).catch((error) => {
    cache.promise = null;
    throw error;
  });
  cache.conn = await cache.promise;
  return cache.conn;
}

export function isSessionStoreUnavailable(error: unknown): boolean {
  const { mongo } = mongoose;
  return error instanceof mongoose.Error.MongooseServerSelectionError
    || error instanceof mongo.MongoServerSelectionError
    || error instanceof mongo.MongoNetworkError
    || error instanceof mongo.MongoOperationTimeoutError
    || error instanceof mongo.MongoNotConnectedError
    || error instanceof mongo.MongoTopologyClosedError
    || error instanceof mongo.MongoParseError
    // 数据库权限不足、认证失败、查询超时。
    || (error instanceof mongo.MongoServerError && [13, 18, 50].includes(Number(error.code)));
}
