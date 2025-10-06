// create-db.js
import { Client } from "pg";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

const POSTGRES_URL = process.env.POSTGRES_URL || "postgresql://dev:dev123@localhost:5432/postgres";
const DB_NAME = "nervos";

async function createDatabase() {
  const client = new Client({
    connectionString: POSTGRES_URL,
  });

  try {
    await client.connect();

    // Check if the database already exists
    const res = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [DB_NAME]
    );

    if (res.rowCount === 0) {
      console.log(`Database "${DB_NAME}" does not exist. Creating...`);
      await client.query(`CREATE DATABASE ${DB_NAME}`);
      console.log(`Database "${DB_NAME}" created successfully.`);
    } else {
      console.log(`Database "${DB_NAME}" already exists.`);
    }
  } catch (err) {
    console.error("Error creating database:", err);
  } finally {
    await client.end();
  }
}

createDatabase();