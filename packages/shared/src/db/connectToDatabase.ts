import { Db, MongoClient } from "mongodb";

let client: MongoClient | null = null;
let database: Db | null = null;

//TODO: see why the hell its returning earlier in API, undefined
async function connectToDatabase(): Promise<Db> {
  if (database) return database;

  if (!client) {
    const { MONGO_CONN_STRING, MONGO_DB_NAME } = process.env;
    console.log(MONGO_CONN_STRING);
    if (!MONGO_CONN_STRING || !MONGO_DB_NAME)
      throw new Error(
        "Missing MONGO_CONN_STRING or MONGO_DB_NAME environment variables.",
      );

    client = new MongoClient(MONGO_CONN_STRING);
    await client.connect();

    database = client.db();
    console.log("Successfully connected to MongoDB.");
  }

  return database!;

  // TODO: create index https://www.mongodb.com/docs/manual/core/indexes/create-index/
}

//function createIndexes:

export { connectToDatabase };
