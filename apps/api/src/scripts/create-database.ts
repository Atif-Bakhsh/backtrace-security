import { Client } from 'pg';
import { loadEnvironment } from '../config/environment';

/** Creates the database named in DATABASE_URL when it does not exist yet. */
async function createDatabase(): Promise<void> {
  const url = new URL(loadEnvironment().databaseUrl);
  const name = url.pathname.slice(1);
  url.pathname = '/postgres';

  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (rowCount === 0) await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
  } finally {
    await client.end();
  }
}

void createDatabase();
