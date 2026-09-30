import dotenv from 'dotenv';
dotenv.config();

import { seedInitialDataIfNeeded } from './queries.ts';

async function main() {
  console.log('🔄 Initializing database tables and seeding sample records...');
  try {
    await seedInitialDataIfNeeded();
    console.log('✅ Database tables verified and seed data initialized successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Database initialization error:', err);
    process.exit(1);
  }
}

main();
