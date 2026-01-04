/**
 * Mock Server for WardWise Pollution Dashboard - 86 Stations
 * Provides mock API endpoints with 86 realistic AQI stations
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Generate random AQI
const generateRandomAQI = (min = 50, max = 400) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Get AQI category
const getAQICategory = (aqi) => {
  if (aqi <= 50) return { category: 'Good', color: '#22c55e', healthAdvisory: 'Air quality is satisfactory' };
  if (aqi <= 100) return { category: 'Satisfactory', color: '#84cc16', healthAdvisory: 'Minor discomfort to sensitive groups' };
  if (aqi <= 200) return { category: 'Moderate', color: '#eab308', healthAdvisory: 'Sensitive groups should reduce outdoor activity' };
  if (aqi <= 300) return { category: 'Poor', color: '#f97316', healthAdvisory: 'Avoid outdoor exercise' };
  if (aqi <= 400) return { category: 'Very Poor', color: '#ef4444', healthAdvisory: 'Stay indoors, use air purifiers' };
  return { category: 'Severe', color: '#7c3aed', healthAdvisory: 'Emergency conditions, avoid all outdoor activity' };
};

// Get dominant pollutant
const getDominantPollutant = () => {
  const pollutants = ['PM2.5', 'PM10', 'NO2', 'CO', 'O3'];
  return pollutants[Math.floor(Math.random() * pollutants.length)];
};

// Base station locations in Delhi NCR
const baseStations = [
  { lat: 28.6139, lng: 77.2090, name: 'Connaught Place' },
  { lat: 28.6519, lng: 77.1893, name: 'Karol Bagh' },
  { lat: 28.5478, lng: 77.2535, name: 'Nehru Place' },
  { lat: 28.6476, lng: 77.1197, name: 'Rajouri Garden' },
  { lat: 28.5881, lng: 77.0468, name: 'Dwarka Sector 12' },
  { lat: 28.5244, lng: 77.2055, name: 'Saket' },
  { lat: 28.7381, lng: 77.0769, name: 'Rohini' },
  { lat: 28.6367, lng: 77.2792, name: 'Laxmi Nagar' },
  { lat: 28.7025, lng: 77.1301, name: 'Pitampura' },
  { lat: 28.6210, lng: 77.0930, name: 'Janakpuri' },
  { lat: 28.5200, lng: 77.1591, name: 'Vasant Kunj' },
  { lat: 28.6091, lng: 77.2750, name: 'Mayur Vihar' },
  { lat: 28.6244, lng: 77.2947, name: 'Preet Vihar' },
  { lat: 28.6692, lng: 77.4538, name: 'Noida Sector 62' },
  { lat: 28.5355, lng: 77.3910, name: 'Greater Noida' },
  { lat: 28.4595, lng: 77.0266, name: 'Gurgaon City Center' },
  { lat: 28.6850, lng: 77.4537, name: 'Ghaziabad' },
  { lat: 28.3670, lng: 77.3155, name: 'Faridabad' },
  { lat: 28.7041, lng: 77.1025, name: 'Model Town' },
  { lat: 28.5706, lng: 77.3272, name: 'Kalkaji' },
  { lat: 28.6328, lng: 77.2197, name: 'India Gate' },
  { lat: 28.6562, lng: 77.2410, name: 'Red Fort' },
  { lat: 28.6129, lng: 77.2295, name: 'Lodhi Road' },
  { lat: 28.5933, lng: 77.2507, name: 'AIIMS' },
  { lat: 28.6304, lng: 77.2177, name: 'Barakhamba Road' }
];

// Sample alerts data
const alerts = [
  {
    id: 1,
    ward_id: 'WARD001',
    ward_name: 'Connaught Place',
    alert_type: 'AQI_HIGH',
    severity: 'high',
    message: 'AQI levels have exceeded 300 (Very Poor category)',
    is_active: true,
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 2,
    ward_id: 'WARD007',
    ward_name: 'Rohini',
    alert_type: 'PM25_SPIKE',
    severity: 'medium',
    message: 'PM2.5 levels showing sudden increase',
    is_active: true,
    created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 3,
    ward_id: 'WARD003',
    ward_name: 'Nehru Place',
    alert_type: 'AQI_CRITICAL',
    severity: 'critical',
    message: 'AQI has reached severe levels (400+)',
    is_active: true,
    created_at: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString()
  }
];

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Mock server is healthy',
    timestamp: new Date().toISOString(),
    stations: 86
  });
});

// Real-time AQI endpoint with proper data structure
app.get('/api/v1/realtime/aqi', (req, res) => {
  try {
    const aqiData = [];
    
    // Generate stations with proper data structure
    for (let i = 0; i < 86; i++) {
      const baseStation = baseStations[i % baseStations.length];
      
      // Add variation to coordinates
      const latVariation = (Math.random() - 0.5) * 0.02;
      const lngVariation = (Math.random() - 0.5) * 0.02;
      
      const aqi = generateRandomAQI(30, 350);
      const { category, color, healthAdvisory } = getAQICategory(aqi);
      
      aqiData.push({
        id: `station_${1000 + i}`,
        location_name: `${baseStation.name}${i >= baseStations.length ? ' Station ' + Math.floor(i / baseStations.length + 1) : ''}`,
        latitude: baseStation.lat + latVariation,
        longitude: baseStation.lng + lngVariation,
        aqi: aqi,
        pm25: Math.round(aqi * 0.7 + Math.random() * 20),
        pm10: Math.round(aqi * 0.8 + Math.random() * 30),
        no2: Math.round(Math.random() * 50 + 10),
        co: Math.round(Math.random() * 20 + 5),
        o3: Math.round(Math.random() * 30 + 5),
        so2: Math.round(Math.random() * 15 + 2),
        timestamp: new Date().toISOString(),
        category: category,
        color: color,
        dominantPollutant: getDominantPollutant(),
        healthAdvisory: healthAdvisory
      });
    }

    console.log(`✅ Generated ${aqiData.length} AQI stations`);

    res.json({
      success: true,
      data: aqiData,
      count: aqiData.length,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error generating AQI data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch real-time AQI data',
      error: error.message
    });
  }
});

// Station details endpoint
app.get('/api/v1/realtime/station/:id', (req, res) => {
  const { id } = req.params;
  
  try {
    // Find base station info
    const stationIndex = parseInt(id.replace('station_', '')) - 1000;
    const baseStation = baseStations[stationIndex % baseStations.length];
    
    const aqi = generateRandomAQI(30, 350);
    const { category, color, healthAdvisory } = getAQICategory(aqi);
    
    // Generate hourly data for last 24 hours
    const hourlyData = [];
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(Date.now() - (i * 60 * 60 * 1000));
      const hourAqi = Math.max(0, aqi + (Math.random() - 0.5) * 50);
      hourlyData.push({
        timestamp: hour.toISOString(),
        aqi: Math.round(hourAqi),
        pm25: Math.round(hourAqi * 0.7),
        pm10: Math.round(hourAqi * 0.8)
      });
    }
    
    // Generate pollutant breakdown
    const pollutantData = [
      { name: 'PM2.5', value: Math.round(aqi * 0.7), color: '#ef4444' },
      { name: 'PM10', value: Math.round(aqi * 0.8), color: '#f59e0b' },
      { name: 'NO2', value: Math.round(Math.random() * 50 + 10), color: '#3b82f6' },
      { name: 'CO', value: Math.round((Math.random() * 20 + 5) * 10) / 10, color: '#10b981' },
      { name: 'O3', value: Math.round(Math.random() * 30 + 5), color: '#8b5cf6' },
      { name: 'SO2', value: Math.round(Math.random() * 15 + 2), color: '#f97316' }
    ];
    
    const stationData = {
      id: id,
      location_name: `${baseStation.name}${stationIndex >= baseStations.length ? ' Station ' + Math.floor(stationIndex / baseStations.length + 1) : ''}`,
      latitude: baseStation.lat,
      longitude: baseStation.lng,
      aqi: aqi,
      pm25: Math.round(aqi * 0.7),
      pm10: Math.round(aqi * 0.8),
      category: category,
      color: color,
      dominantPollutant: getDominantPollutant(),
      healthAdvisory: healthAdvisory,
      timestamp: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: {
        station: stationData,
        hourlyData: hourlyData,
        pollutantData: pollutantData,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('❌ Error generating station details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch station details',
      error: error.message
    });
  }
});

// Alerts endpoint
app.get('/api/v1/alerts', (req, res) => {
  const { active } = req.query;
  let filteredAlerts = alerts;
  
  if (active === 'true') {
    filteredAlerts = alerts.filter(alert => alert.is_active);
  }
  
  res.json({
    success: true,
    data: filteredAlerts,
    meta: {
      total: filteredAlerts.length,
      active: alerts.filter(a => a.is_active).length
    }
  });
});

// Wards endpoint
app.get('/api/v1/wards', (req, res) => {
  const wardsData = baseStations.slice(0, 20).map((station, index) => {
    const aqi = generateRandomAQI(50, 300);
    const { category, color } = getAQICategory(aqi);
    
    return {
      ward_id: `WARD${String(index + 1).padStart(3, '0')}`,
      ward_name: station.name,
      center_lat: station.lat,
      center_lon: station.lng,
      avg_aqi: aqi,
      category: category,
      color: color,
      population: Math.floor(Math.random() * 200000) + 100000,
      area_km2: Math.round((Math.random() * 20 + 10) * 10) / 10,
      updated_at: new Date().toISOString()
    };
  });
  
  res.json({
    success: true,
    data: wardsData,
    meta: {
      total: wardsData.length,
      page: 1,
      limit: 50
    }
  });
});

// City summary
app.get('/api/v1/city/summary', (req, res) => {
  const avgAqi = Math.round(Math.random() * 200 + 100);
  const { category, color, healthAdvisory } = getAQICategory(avgAqi);
  
  res.json({
    success: true,
    data: {
      city_name: 'Delhi',
      avg_aqi: avgAqi,
      category: category,
      color: color,
      health_advisory: healthAdvisory,
      total_wards: 20,
      active_stations: 86,
      last_updated: new Date().toISOString(),
      alerts_count: alerts.filter(a => a.is_active).length
    }
  });
});

// City averages
app.get('/api/v1/city/averages', (req, res) => {
  res.json({
    success: true,
    data: {
      averages: [
        { period: '24h', aqi: Math.round(Math.random() * 200 + 100) },
        { period: '7d', aqi: Math.round(Math.random() * 200 + 100) },
        { period: '30d', aqi: Math.round(Math.random() * 200 + 100) }
      ]
    }
  });
});

// Top polluted
app.get('/api/v1/city/top-polluted', (req, res) => {
  const limit = parseInt(req.query.limit) || 5;
  const topWards = baseStations.slice(0, limit).map((station, index) => ({
    ward_id: `WARD${String(index + 1).padStart(3, '0')}`,
    ward_name: station.name,
    avg_aqi: Math.round(Math.random() * 200 + 200),
    category: 'Poor'
  }));
  
  res.json({
    success: true,
    data: { wards: topWards }
  });
});

// Reports endpoint
app.get('/api/v1/reports', (req, res) => {
  res.json({
    success: true,
    data: {
      reports: [
        {
          id: 1,
          title: 'High AQI Alert',
          status: 'pending',
          created_at: new Date().toISOString()
        }
      ]
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🗺️  WardWise Mock Server (86 Stations)                 ║
║                                                            ║
║   Server running at: http://localhost:${PORT}                ║
║   API Base URL: http://localhost:${PORT}/api/v1              ║
║                                                            ║
║   Real-time AQI: /api/v1/realtime/aqi                     ║
║   Alerts: /api/v1/alerts                                   ║
║   Wards: /api/v1/wards                                     ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;