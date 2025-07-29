import { Db, MongoClient } from "mongodb";
import { getEnvList } from "../utils/getEnv";

let client: MongoClient | null = null;
let database: Db | null = null;

async function connectToDatabase(): Promise<Db> {
  if (database) return database;

  if (!client) {
    const [MONGO_CONN_STRING, MONGO_DB_NAME] = getEnvList([
      "MONGO_CONN_STRING",
      "MONGO_DB_NAME",
    ]);

    client = new MongoClient(MONGO_CONN_STRING);
    await client.connect();

    database = client.db(MONGO_DB_NAME);
    console.log("Successfully connected to MongoDB.");
  }

  return database!;

  // TODO: create index https://www.mongodb.com/docs/manual/core/indexes/create-index/
}

//function createIndexes:

export { connectToDatabase };
