/**
 * Seed Script
 * Seeds sample pollution data for testing
 */

require('dotenv').config();

const { Pool } = require('pg');
const { testConnection } = require('../config/database');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'pollution_dashboard',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres'
});

const generateRandomReading = (stationId, baseValues) => {
  const now = new Date();
  const timestamp = new Date(now.getTime() - Math.random() * 24 * 60 * 60 * 1000); // Random time in last 24h
  
  return {
    station_id: stationId,
    pollutant: Object.keys(baseValues)[Math.floor(Math.random() * Object.keys(baseValues).length)],
    value: Object.values(baseValues)[Math.floor(Math.random() * Object.values(baseValues).length)] * (0.5 + Math.random()),
    unit: 'μg/m³',
    timestamp
  };
};

const generateHistoricalData = (wardId, days = 7) => {
  const data = [];
  const now = new Date();
  
  for (let d = 0; d < days; d++) {
    const date = new Date(now);
    date.setDate(date.getDate() - d);
    
    // Simulate daily variation (worse in morning/evening)
    const baseAqi = 100 + Math.random() * 150;
    const hour = date.getHours();
    const variation = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 20) ? 50 : 0;
    
    data.push({
      ward_id: wardId,
      avg_pm25: 30 + Math.random() * 80,
      avg_pm10: 50 + Math.random() * 120,
      avg_aqi: baseAqi + variation,
      dominant_pollutant: ['pm25', 'pm10', 'no2'][Math.floor(Math.random() * 3)],
      aqi_category: baseAqi < 100 ? 'Moderate' : baseAqi < 200 ? 'Poor' : 'Very Poor',
      aqi_color: baseAqi < 100 ? '#ffff00' : baseAqi < 200 ? '#ff7e00' : '#ff0000',
      temperature: 20 + Math.random() * 15,
      humidity: 40 + Math.random() * 40,
      wind_speed: 2 + Math.random() * 10,
      timestamp: date
    });
  }
  
  return data;
};

const seedData = async () => {
  console.log('🌱 Seeding pollution data...\n');
  
  try {
    const connected = await testConnection(pool);
    if (!connected) {
      throw new Error('Database connection failed');
    }

    // Get all wards
    const wardsResult = await pool.query('SELECT ward_id FROM wards');
    const wards = wardsResult.rows;
    
    if (wards.length === 0) {
      throw new Error('No wards found. Please run migration first.');
    }

    console.log(`Found ${wards.length} wards. Seeding data...`);

    // Generate and insert historical pollution summary data
    for (const ward of wards) {
      const historicalData = generateHistoricalData(ward.ward_id, 7);
      
      for (const record of historicalData) {
        await pool.query(`
          INSERT INTO ward_pollution_summary 
          (ward_id, avg_pm25, avg_pm10, avg_aqi, dominant_pollutant, aqi_category, aqi_color, 
           temperature, humidity, wind_speed, timestamp)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        `, [
          record.ward_id,
          Math.round(record.avg_pm25 * 100) / 100,
          Math.round(record.avg_pm10 * 100) / 100,
          Math.round(record.avg_aqi),
          record.dominant_pollutant,
          record.aqi_category,
          record.aqi_color,
          Math.round(record.temperature * 100) / 100,
          Math.round(record.humidity * 100) / 100,
          Math.round(record.wind_speed * 100) / 100,
          record.timestamp
        ]);
      }
      
      console.log(`  ✓ Seeded data for ${ward.ward_id}`);
    }

    // Get pollution stations
    const stationsResult = await pool.query('SELECT station_id FROM pollution_stations');
    
    // Generate some pollution readings
    for (const station of stationsResult.rows) {
      const pollutants = {
        pm25: 25,
        pm10: 50,
        no2: 40,
        co: 1.5,
        o3: 50,
        so2: 20
      };
      
      // Generate 24 readings (hourly)
      for (let h = 0; h < 24; h++) {
        const reading = generateRandomReading(station.station_id, pollutants);
        reading.timestamp = new Date(Date.now() - h * 60 * 60 * 1000);
        
        await pool.query(`
          INSERT INTO pollution_readings (station_id, pollutant, value, unit, timestamp)
          VALUES ($1, $2, $3, $4, $5)
        `, [reading.station_id, reading.pollutant, Math.round(reading.value * 100) / 100, reading.unit, reading.timestamp]);
      }
    }

    // Create some sample alerts
    const alertTypes = [
      { type: 'High AQI', severity: 'high', message: 'AQI exceeds 300 threshold' },
      { type: 'PM2.5 Alert', severity: 'medium', message: 'PM2.5 levels above 100 μg/m³' },
      { type: 'Health Advisory', severity: 'low', message: 'Sensitive groups should take precautions' }
    ];

    for (const ward of wards.slice(0, 3)) {
      const alert = alertTypes[Math.floor(Math.random() * alertTypes.length)];
      await pool.query(`
        INSERT INTO alerts (ward_id, alert_type, severity, message)
        VALUES ($1, $2, $3, $4)
      `, [ward.ward_id, alert.type, alert.severity, `${alert.message} in ${ward.ward_id}`]);
    }

    console.log('\n✅ Seed data completed successfully!');
    console.log(`📊 Created ${historicalData.length * wards.length} historical records`);
    console.log(`📊 Created ${24 * stationsResult.rows.length} pollution readings`);
    console.log(`🚨 Created ${3} sample alerts\n`);
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seeding failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
};

seedData();

