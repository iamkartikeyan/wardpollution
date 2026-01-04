/**
 * Database Configuration
 * PostgreSQL connection pool with PostGIS support
 */

const { Pool } = require('pg');

/**
 * Create and configure database connection pool
 */
const createPool = () => {
  return new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'pollution_dashboard',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: parseInt(process.env.DB_POOL_SIZE) || 10,
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT) || 30000,
    connectionTimeoutMillis: 2000
  });
};

/**
 * Test database connection
 */
const testConnection = async (pool) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT 1 as test');
    client.release();
    
    // Check PostGIS extension
    const postgisCheck = await pool.query(`
      SELECT EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'postgis'
      ) as postgis_installed
    `);
    
    console.log('✅ Database connection successful');
    console.log(`📍 PostGIS installed: ${postgisCheck.rows[0].postgis_installed}`);
    
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

/**
 * Initialize database schema
 */
const initializeSchema = async (pool) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Enable PostGIS extension
    await client.query(`
      CREATE EXTENSION IF NOT EXISTS postgis;
      CREATE EXTENSION IF NOT EXISTS postgis_topology;
    `);

    // Create wards table with geometry
    await client.query(`
      CREATE TABLE IF NOT EXISTS wards (
        id SERIAL PRIMARY KEY,
        ward_id VARCHAR(50) UNIQUE NOT NULL,
        ward_name VARCHAR(100) NOT NULL,
        geometry GEOMETRY(Polygon, 4326),
        center_lat DECIMAL(10, 8),
        center_lon DECIMAL(11, 8),
        population INTEGER DEFAULT 0,
        area_km2 DECIMAL(10, 2) DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create spatial index on wards
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_wards_geometry 
      ON wards USING GIST (geometry)
    `);

    // Create pollution_stations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS pollution_stations (
        id SERIAL PRIMARY KEY,
        station_id VARCHAR(50) UNIQUE NOT NULL,
        station_name VARCHAR(200) NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        ward_id VARCHAR(50),
        is_active BOOLEAN DEFAULT true,
        last_reading TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ward_id) REFERENCES wards(ward_id)
      )
    `);

    // Create pollution_readings table (time-series)
    await client.query(`
      CREATE TABLE IF NOT EXISTS pollution_readings (
        id BIGSERIAL PRIMARY KEY,
        station_id VARCHAR(50) NOT NULL,
        pollutant VARCHAR(20) NOT NULL,
        value DECIMAL(10, 2) NOT NULL,
        unit VARCHAR(20) DEFAULT 'μg/m³',
        aqi DECIMAL(10, 2),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (station_id) REFERENCES pollution_stations(station_id)
      )
    `);

    // Create indexes for pollution_readings
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_readings_timestamp 
      ON pollution_readings(timestamp DESC)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_readings_station 
      ON pollution_readings(station_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_readings_pollutant 
      ON pollution_readings(pollutant)
    `);

    // Create ward_pollution_summary table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ward_pollution_summary (
        id BIGSERIAL PRIMARY KEY,
        ward_id VARCHAR(50) NOT NULL,
        avg_pm25 DECIMAL(10, 2),
        avg_pm10 DECIMAL(10, 2),
        avg_no2 DECIMAL(10, 2),
        avg_co DECIMAL(10, 2),
        avg_o3 DECIMAL(10, 2),
        avg_aqi DECIMAL(10, 2) NOT NULL,
        dominant_pollutant VARCHAR(20),
        aqi_category VARCHAR(20),
        aqi_color VARCHAR(20),
        health_advisory TEXT,
        temperature DECIMAL(5, 2),
        humidity DECIMAL(5, 2),
        wind_speed DECIMAL(5, 2),
        wind_direction DECIMAL(5, 2),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ward_id) REFERENCES wards(ward_id)
      )
    `);

    // Create indexes for ward_pollution_summary
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_summary_timestamp 
      ON ward_pollution_summary(timestamp DESC)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_summary_ward 
      ON ward_pollution_summary(ward_id)
    `);

    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        role VARCHAR(20) DEFAULT 'viewer',
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create alerts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id SERIAL PRIMARY KEY,
        ward_id VARCHAR(50),
        alert_type VARCHAR(50) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        message TEXT NOT NULL,
        threshold_value DECIMAL(10, 2),
        current_value DECIMAL(10, 2),
        is_active BOOLEAN DEFAULT true,
        acknowledged_at TIMESTAMP,
        acknowledged_by INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        FOREIGN KEY (ward_id) REFERENCES wards(ward_id),
        FOREIGN KEY (acknowledged_by) REFERENCES users(id)
      )
    `);

    // Create alerts index
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_alerts_active 
      ON alerts(is_active, created_at DESC)
    `);

    // Create reports table for user-submitted pollution reports
    await client.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id SERIAL PRIMARY KEY,
        report_type VARCHAR(50) NOT NULL,
        description TEXT,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        ward_id VARCHAR(50),
        severity VARCHAR(20) DEFAULT 'medium',
        status VARCHAR(20) DEFAULT 'pending',
        submitted_by INTEGER,
        images JSONB,
        location_details TEXT,
        is_verified BOOLEAN DEFAULT false,
        verified_by INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ward_id) REFERENCES wards(ward_id),
        FOREIGN KEY (submitted_by) REFERENCES users(id)
      )
    `);

    // Create reports index
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_reports_status 
      ON reports(status, created_at DESC)
    `);

    // Create ward污染源 (pollution sources) table
    await client.query(`
      CREATE TABLE IF NOT EXISTS pollution_sources (
        id SERIAL PRIMARY KEY,
        ward_id VARCHAR(50) NOT NULL,
        source_type VARCHAR(50) NOT NULL,
        contribution_percent DECIMAL(5, 2) NOT NULL,
        confidence DECIMAL(5, 2) DEFAULT 0,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ward_id) REFERENCES wards(ward_id),
        UNIQUE(ward_id, source_type)
      )
    `);

    await client.query('COMMIT');
    console.log('✅ Database schema initialized successfully');
    
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Schema initialization failed:', error.message);
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Seed sample data
 */
const seedSampleData = async (pool) => {
  try {
    // Check if data already exists
    const checkResult = await pool.query('SELECT COUNT(*) as count FROM wards');
    if (parseInt(checkResult.rows[0].count) > 0) {
      console.log('ℹ️ Sample data already exists, skipping seed');
      return;
    }

    // Sample wards for Delhi NCR region (example coordinates)
    const sampleWards = [
      {
        ward_id: 'WARD001',
        ward_name: 'Connaught Place',
        center_lat: 28.6328,
        center_lon: 77.2197,
        population: 150000,
        area_km2: 12.5
      },
      {
        ward_id: 'WARD002',
        ward_name: ' Karol Bagh',
        center_lat: 28.6519,
        center_lon: 77.1893,
        population: 200000,
        area_km2: 15.2
      },
      {
        ward_id: 'WARD003',
        ward_name: 'Nehru Place',
        center_lat: 28.5478,
        center_lon: 77.2535,
        population: 180000,
        area_km2: 14.8
      },
      {
        ward_id: 'WARD004',
        ward_name: 'Rajouri Garden',
        center_lat: 28.6476,
        center_lon: 77.1197,
        population: 220000,
        area_km2: 18.5
      },
      {
        ward_id: 'WARD005',
        ward_name: 'Dwarka Sector 12',
        center_lat: 28.5881,
        center_lon: 77.0468,
        population: 300000,
        area_km2: 25.0
      }
    ];

    for (const ward of sampleWards) {
      await pool.query(`
        INSERT INTO wards (ward_id, ward_name, center_lat, center_lon, population, area_km2)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [ward.ward_id, ward.ward_name, ward.center_lat, ward.center_lon, ward.population, ward.area_km2]);
    }

    // Sample pollution stations
    const sampleStations = [
      { station_id: 'STN001', station_name: 'CP Monitoring Station', lat: 28.6328, lon: 77.2197, ward_id: 'WARD001' },
      { station_id: 'STN002', station_name: 'Karol Bagh Station', lat: 28.6519, lon: 77.1893, ward_id: 'WARD002' },
      { station_id: 'STN003', station_name: 'Nehru Place Station', lat: 28.5478, lon: 77.2535, ward_id: 'WARD003' },
      { station_id: 'STN004', station_name: 'Rajouri Garden Station', lat: 28.6476, lon: 77.1197, ward_id: 'WARD004' },
      { station_id: 'STN005', station_name: 'Dwarka Station', lat: 28.5881, lon: 77.0468, ward_id: 'WARD005' }
    ];

    for (const station of sampleStations) {
      await pool.query(`
        INSERT INTO pollution_stations (station_id, station_name, latitude, longitude, ward_id)
        VALUES ($1, $2, $3, $4, $5)
      `, [station.station_id, station.station_name, station.lat, station.lon, station.ward_id]);
    }

    // Sample pollution sources for each ward
    const pollutionSources = [
      { ward_id: 'WARD001', sources: { traffic: 35, construction: 25, industry: 15, burning: 10, dust: 15 } },
      { ward_id: 'WARD002', sources: { traffic: 40, construction: 20, industry: 20, burning: 10, dust: 10 } },
      { ward_id: 'WARD003', sources: { traffic: 30, construction: 30, industry: 20, burning: 10, dust: 10 } },
      { ward_id: 'WARD004', sources: { traffic: 45, construction: 15, industry: 15, burning: 15, dust: 10 } },
      { ward_id: 'WARD005', sources: { traffic: 25, construction: 35, industry: 10, burning: 10, dust: 20 } }
    ];

    for (const ws of pollutionSources) {
      for (const [source_type, contribution] of Object.entries(ws.sources)) {
        await pool.query(`
          INSERT INTO pollution_sources (ward_id, source_type, contribution_percent)
          VALUES ($1, $2, $3)
        `, [ws.ward_id, source_type, contribution]);
      }
    }

    console.log('✅ Sample data seeded successfully');
  } catch (error) {
    console.error('❌ Sample data seeding failed:', error.message);
    throw error;
  }
};

module.exports = {
  createPool,
  testConnection,
  initializeSchema,
  seedSampleData
};

