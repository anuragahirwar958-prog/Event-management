// src/db/index.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

// Add global connection pool caching to persist across hot-reloads
declare global {
  var _postgresPool: Pool | undefined;
}

// Function to create or retrieve the connection pool.
export const createPool = () => {
  if (!global._postgresPool) {
    // ------------------------------------------------------------------------
    // 👉 pgAdmin Password: Agar aapko .env me nahi dalna, toh bas yahan apna password likh dein:
    const MY_PGADMIN_PASSWORD: string = "12345678"; // Example: "admin123" ya "root" ya jo bhi aapka pgAdmin password ho
    // ------------------------------------------------------------------------

    let customDatabaseUrl = process.env.DATABASE_URL;

    // Agar user ne upar apna password likha hai, toh local connection URL auto-generate ho jayega:
    if (MY_PGADMIN_PASSWORD && MY_PGADMIN_PASSWORD.trim() !== '') {
      customDatabaseUrl = `postgresql://postgres:${encodeURIComponent(MY_PGADMIN_PASSWORD.trim())}@localhost:5432/eventpro_db`;
    }

    const isPlaceholder = !customDatabaseUrl || customDatabaseUrl.includes('YOUR_PASSWORD');

    if (isPlaceholder && (!process.env.SQL_PASSWORD || process.env.SQL_PASSWORD === '')) {
      console.warn('⚠️ [Database Notice] Database password abhi tak set nahi kiya gaya hai!');
      console.warn('👉 Kripya .env file me "YOUR_PASSWORD" ko apne pgAdmin password se replace karein:');
      console.warn('   DATABASE_URL=postgresql://postgres:apna_password_yahan@localhost:5432/eventpro_db');
    }

    if (customDatabaseUrl && !customDatabaseUrl.includes('YOUR_PASSWORD')) {
      global._postgresPool = new Pool({
        connectionString: customDatabaseUrl,
        ssl: customDatabaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
        max: 10,
        connectionTimeoutMillis: 2500,
      });
    } else {
      global._postgresPool = new Pool({
        host: process.env.SQL_HOST || 'localhost',
        user: process.env.SQL_USER || 'postgres',
        password: process.env.SQL_PASSWORD || '',
        database: process.env.SQL_DB_NAME || 'eventpro_db',
        port: process.env.SQL_PORT ? parseInt(process.env.SQL_PORT, 10) : 5432,
        max: 10,
        connectionTimeoutMillis: 2500,
      });
    }

    // Prevent unhandled pool-level errors from crashing the application
    global._postgresPool.on('error', (err) => {
      // Idle SQL client errors shouldn't crash node
    });
  }
  return global._postgresPool;
};

// Create or retrieve the pool instance.
export const pool = createPool();

// Initialize Drizzle with the pool and schema.
export const db = drizzle(pool, { schema });

// Availability state
let cachedPostgresAvailable: boolean | null = null;

export async function isPostgresAvailable(): Promise<boolean> {
  if (cachedPostgresAvailable !== null) {
    return cachedPostgresAvailable;
  }

  try {
    const clientPromise = pool.connect();
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('PostgreSQL probe timed out')), 2000)
    );

    const client = await Promise.race([clientPromise, timeoutPromise]);
    client.release();
    cachedPostgresAvailable = true;
    console.log('✅ Connected to PostgreSQL database on port 5432.');
    return true;
  } catch (err: any) {
    cachedPostgresAvailable = false;
    console.log('ℹ️ PostgreSQL not available (ECONNREFUSED/timeout). Operating in resilient memory mode.');
    return false;
  }
}

export function setPostgresUnavailable() {
  cachedPostgresAvailable = false;
}
