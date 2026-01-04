/**
 * Database Migration Script
 * Initializes database schema and seeds sample data
 */

require('dotenv').config();

const { Pool } = require('pg');
const { initializeSchema, seedSampleData, testConnection } = require('../config/database');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'pollution_dashboard',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres'
});

const runMigration = async () => {
  console.log('🚀 Starting database migration...\n');
  
  try {
    // Test connection
    const connected = await testConnection(pool);
    if (!connected) {
      throw new Error('Database connection failed');
    }

    // Initialize schema
    console.log('📊 Creating database schema...');
    await initializeSchema(pool);

    // Seed sample data
    console.log('🌱 Seeding sample data...');
    await seedSampleData(pool);

    console.log('\n✅ Migration completed successfully!');
    console.log('📝 Database is ready for use.\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
};

runMigration();

