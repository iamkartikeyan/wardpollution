/**
 * Mock Server for WardWise Pollution Dashboard
 * Provides mock API endpoints with realistic sample data
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// For Node.js versions < 18, you might need to install node-fetch
// For Node.js 18+, fetch is available globally
const fetch = globalThis.fetch || require('node-fetch');

const app = express();
const PORT = 5000;

// ==================== SAMPLE DATA ====================

const generateRandomAQI = (min = 50, max = 400) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const getAQICategory = (aqi) => {
  if (aqi <= 50) return { category: 'Good', color: '#22c55e', healthAdvisory: 'Air quality is satisfactory' };
  if (aqi <= 100) return { category: 'Satisfactory', color: '#84cc16', healthAdvisory: 'Minor discomfort to sensitive groups' };
  if (aqi <= 200) return { category: 'Moderate', color: '#eab308', healthAdvisory: 'Sensitive groups should reduce outdoor activity' };
  if (aqi <= 300) return { category: 'Poor', color: '#f97316', healthAdvisory: 'Avoid outdoor exercise' };
  if (aqi <= 400) return { category: 'Very Poor', color: '#ef4444', healthAdvisory: 'Stay indoors, use air purifiers' };
  return { category: 'Severe', color: '#7c3aed', healthAdvisory: 'Emergency conditions, avoid all outdoor activity' };
};

const getDominantPollutant = () => {
  const pollutants = ['PM2.5', 'PM10', 'NO2', 'CO', 'O3'];
  return pollutants[Math.floor(Math.random() * pollutants.length)];
};

const wards = [
  { ward_id: 'WARD001', ward_name: 'Connaught Place', center_lat: 28.6328, center_lon: 77.2197, population: 150000, area_km2: 12.5 },
  { ward_id: 'WARD002', ward_name: 'Karol Bagh', center_lat: 28.6519, center_lon: 77.1893, population: 200000, area_km2: 15.2 },
  { ward_id: 'WARD003', ward_name: 'Nehru Place', center_lat: 28.5478, center_lon: 77.2535, population: 180000, area_km2: 14.8 },
  { ward_id: 'WARD004', ward_name: 'Rajouri Garden', center_lat: 28.6476, center_lon: 77.1197, population: 220000, area_km2: 18.5 },
  { ward_id: 'WARD005', ward_name: 'Dwarka Sector 12', center_lat: 28.5881, center_lon: 77.0468, population: 300000, area_km2: 25.0 },
  { ward_id: 'WARD006', ward_name: 'Saket', center_lat: 28.5244, center_lon: 77.2055, population: 250000, area_km2: 20.0 },
  { ward_id: 'WARD007', ward_name: 'Rohini', center_lat: 28.7381, center_lon: 77.0769, population: 350000, area_km2: 30.0 },
  { ward_id: 'WARD008', ward_name: 'Laxmi Nagar', center_lat: 28.6367, center_lon: 77.2792, population: 200000, area_km2: 16.0 },
  { ward_id: 'WARD009', ward_name: 'Pitampura', center_lat: 28.7025, center_lon: 77.1301, population: 180000, area_km2: 14.0 },
  { ward_id: 'WARD010', ward_name: 'Janakpuri', center_lat: 28.6210, center_lon: 77.0930, population: 220000, area_km2: 18.5 },
  { ward_id: 'WARD011', ward_name: 'Vasant Kunj', center_lat: 28.5200, center_lon: 77.1591, population: 280000, area_km2: 22.3 },
  { ward_id: 'WARD012', ward_name: 'Mayur Vihar', center_lat: 28.6091, center_lon: 77.2750, population: 190000, area_km2: 17.8 },
  { ward_id: 'WARD013', ward_name: 'Preet Vihar', center_lat: 28.6244, center_lon: 77.2947, population: 165000, area_km2: 13.2 },
  { ward_id: 'WARD014', ward_name: 'Tilak Nagar', center_lat: 28.6414, center_lon: 77.0914, population: 210000, area_km2: 16.5 },
  { ward_id: 'WARD015', ward_name: 'Paschim Vihar', center_lat: 28.6692, center_lon: 77.1025, population: 240000, area_km2: 19.7 },
  { ward_id: 'WARD016', ward_name: 'Kalkaji', center_lat: 28.5355, center_lon: 77.2588, population: 175000, area_km2: 14.9 },
  { ward_id: 'WARD017', ward_name: 'Malviya Nagar', center_lat: 28.5355, center_lon: 77.2075, population: 195000, area_km2: 15.8 },
  { ward_id: 'WARD018', ward_name: 'Shalimar Bagh', center_lat: 28.7196, center_lon: 77.1640, population: 230000, area_km2: 18.9 },
  { ward_id: 'WARD019', ward_name: 'Uttam Nagar', center_lat: 28.6219, center_lon: 77.0597, population: 320000, area_km2: 26.4 },
  { ward_id: 'WARD020', ward_name: 'Vikaspuri', center_lat: 28.6308, center_lon: 77.0647, population: 260000, area_km2: 21.1 },
];

// Generate pollution data for each ward
const generateWardPollutionData = (ward) => {
  const aqi = generateRandomAQI(80, 350);
  const { category, color, healthAdvisory } = getAQICategory(aqi);
  return {
    ward_id: ward.ward_id,
    ward_name: ward.ward_name,
    center_lat: ward.center_lat,
    center_lon: ward.center_lon,
    population: ward.population,
    area_km2: ward.area_km2,
    avg_pm25: generateRandomAQI(30, 150),
    avg_pm10: generateRandomAQI(50, 250),
    avg_aqi: aqi,
    dominant_pollutant: getDominantPollutant(),
    aqi_category: category,
    aqi_color: color,
    health_advisory: healthAdvisory,
    temperature: Math.round((18 + Math.random() * 10) * 10) / 10,
    humidity: Math.round((30 + Math.random() * 40) * 10) / 10,
    wind_speed: Math.round((2 + Math.random() * 8) * 10) / 10,
    timestamp: new Date().toISOString()
  };
};

const pollutionData = wards.map(generateWardPollutionData);

// Generate alerts
const alerts = [
  { id: 1, ward_id: 'WARD001', alert_type: 'High AQI', severity: 'high', message: 'AQI levels have exceeded 300 in Connaught Place', is_active: true, created_at: new Date().toISOString() },
  { id: 2, ward_id: 'WARD003', alert_type: 'Rising Trend', severity: 'medium', message: 'PM2.5 levels showing increasing trend in Nehru Place', is_active: true, created_at: new Date().toISOString() },
  { id: 3, ward_id: 'WARD005', alert_type: 'Weather Alert', severity: 'low', message: 'Low wind speed may lead to pollutant accumulation in Dwarka', is_active: true, created_at: new Date().toISOString() },
  { id: 4, ward_id: 'WARD007', alert_type: 'High AQI', severity: 'high', message: 'Severe air quality conditions in Rohini', is_active: true, created_at: new Date().toISOString() },
  { id: 5, ward_id: 'WARD011', alert_type: 'Industrial Emission', severity: 'critical', message: 'Unusual spike in CO levels detected in Vasant Kunj', is_active: true, created_at: new Date().toISOString() },
  { id: 6, ward_id: 'WARD013', alert_type: 'Construction Dust', severity: 'medium', message: 'High PM10 levels due to construction activity in Preet Vihar', is_active: true, created_at: new Date().toISOString() },
  { id: 7, ward_id: 'WARD015', alert_type: 'Traffic Pollution', severity: 'high', message: 'Rush hour pollution spike in Paschim Vihar', is_active: true, created_at: new Date().toISOString() },
  { id: 8, ward_id: 'WARD018', alert_type: 'Seasonal Alert', severity: 'medium', message: 'Winter inversion effect increasing pollution in Shalimar Bagh', is_active: true, created_at: new Date().toISOString() },
  { id: 9, ward_id: 'WARD019', alert_type: 'Very Poor AQI', severity: 'high', message: 'AQI crossed 350 mark in Uttam Nagar', is_active: true, created_at: new Date().toISOString() },
  { id: 10, ward_id: 'WARD020', alert_type: 'Health Advisory', severity: 'medium', message: 'Sensitive groups advised to stay indoors in Vikaspuri', is_active: true, created_at: new Date().toISOString() },
];

// Generate reports
const reports = [
  { id: 1, report_type: 'Industrial Emission', description: 'Visible smoke from factory', latitude: 28.6328, longitude: 77.2197, ward_id: 'WARD001', severity: 'high', status: 'pending', created_at: new Date().toISOString() },
  { id: 2, report_type: 'Construction Dust', description: 'Uncovered construction site', latitude: 28.6519, longitude: 77.1893, ward_id: 'WARD002', severity: 'medium', status: 'resolved', created_at: new Date().toISOString() },
  { id: 3, report_type: 'Vehicle Emission', description: 'Heavy traffic causing pollution', latitude: 28.5478, longitude: 77.2535, ward_id: 'WARD003', severity: 'medium', status: 'investigating', created_at: new Date().toISOString() },
  { id: 4, report_type: 'Waste Burning', description: 'Open burning of garbage observed', latitude: 28.6476, longitude: 77.1197, ward_id: 'WARD004', severity: 'high', status: 'pending', created_at: new Date().toISOString() },
  { id: 5, report_type: 'Road Dust', description: 'Unpaved road causing dust pollution', latitude: 28.5881, longitude: 77.0468, ward_id: 'WARD005', severity: 'low', status: 'resolved', created_at: new Date().toISOString() },
  { id: 6, report_type: 'Industrial Emission', description: 'Chemical smell from nearby factory', latitude: 28.5200, longitude: 77.1591, ward_id: 'WARD011', severity: 'high', status: 'investigating', created_at: new Date().toISOString() },
  { id: 7, report_type: 'Construction Dust', description: 'Metro construction site without dust control', latitude: 28.6091, longitude: 77.2750, ward_id: 'WARD012', severity: 'medium', status: 'pending', created_at: new Date().toISOString() },
  { id: 8, report_type: 'Vehicle Emission', description: 'Diesel generator causing air pollution', latitude: 28.6244, longitude: 77.2947, ward_id: 'WARD013', severity: 'medium', status: 'resolved', created_at: new Date().toISOString() },
  { id: 9, report_type: 'Waste Burning', description: 'Plastic burning in residential area', latitude: 28.6414, longitude: 77.0914, ward_id: 'WARD014', severity: 'high', status: 'investigating', created_at: new Date().toISOString() },
  { id: 10, report_type: 'Air Quality', description: 'Unusual odor and poor visibility', latitude: 28.6692, longitude: 77.1025, ward_id: 'WARD015', severity: 'medium', status: 'pending', created_at: new Date().toISOString() },
];

// ==================== MIDDLEWARE ====================

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Serve static files from frontend build
app.use(express.static(path.join(__dirname, 'frontend/dist')));

// ==================== API ROUTES ====================

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: 'mock',
      uptime: process.uptime()
    }
  });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'WardWise Pollution Dashboard API (Mock)',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      wards: '/api/v1/wards',
      city: '/api/v1/city',
      alerts: '/api/v1/alerts',
      reports: '/api/v1/reports'
    }
  });
});

// ==================== AUTH ROUTES ====================

app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (email === 'admin@wardwise.com' && password === 'admin123') {
    res.json({
      success: true,
      data: {
        user: { id: 1, email: 'admin@wardwise.com', first_name: 'Admin', last_name: 'User', role: 'admin' },
        token: 'mock-jwt-token-' + Date.now()
      }
    });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

app.post('/api/v1/auth/register', (req, res) => {
  res.json({
    success: true,
    data: {
      user: { id: Date.now(), ...req.body, role: 'viewer' },
      token: 'mock-jwt-token-' + Date.now()
    }
  });
});

app.get('/api/v1/auth/profile', (req, res) => {
  res.json({
    success: true,
    data: { id: 1, email: 'admin@wardwise.com', first_name: 'Admin', last_name: 'User', role: 'admin' }
  });
});

// ==================== CITY ROUTES ====================

app.get('/api/v1/city/summary', (req, res) => {
  const avgAqi = Math.round(pollutionData.reduce((sum, w) => sum + w.avg_aqi, 0) / pollutionData.length);
  const { category, color, healthAdvisory } = getAQICategory(avgAqi);
  const maxAqi = Math.max(...pollutionData.map(w => w.avg_aqi));
  const minAqi = Math.min(...pollutionData.map(w => w.avg_aqi));
  const avgTemp = Math.round(pollutionData.reduce((sum, w) => sum + (w.temperature || 0), 0) / pollutionData.length * 10) / 10;
  const avgHum = Math.round(pollutionData.reduce((sum, w) => sum + (w.humidity || 0), 0) / pollutionData.length * 10) / 10;

  res.json({
    success: true,
    data: {
      cityAQI: avgAqi,
      cityCategory: category,
      cityColor: color,
      healthAdvisory,
      maxAQI: maxAqi,
      minAQI: minAqi,
      totalWards: wards.length,
      activeAlerts: alerts.filter(a => a.is_active).length,
      avgTemperature: avgTemp,
      avgHumidity: avgHum,
      lastUpdated: new Date().toISOString()
    }
  });
});

app.get('/api/v1/city/aqi', (req, res) => {
  const avgAqi = Math.round(pollutionData.reduce((sum, w) => sum + w.avg_aqi, 0) / pollutionData.length);
  const { category, color } = getAQICategory(avgAqi);
  res.json({ success: true, data: { aqi: avgAqi, category, color } });
});

app.get('/api/v1/city/top-polluted', (req, res) => {
  const limit = parseInt(req.query.limit) || 5;
  const sorted = [...pollutionData].sort((a, b) => b.avg_aqi - a.avg_aqi).slice(0, limit);
  res.json({
    success: true,
    data: { wards: sorted.map(w => ({ id: w.ward_id, name: w.ward_name, aqi: w.avg_aqi, category: w.aqi_category })) }
  });
});

app.get('/api/v1/city/cleanest', (req, res) => {
  const limit = parseInt(req.query.limit) || 5;
  const sorted = [...pollutionData].sort((a, b) => a.avg_aqi - b.avg_aqi).slice(0, limit);
  res.json({
    success: true,
    data: { wards: sorted.map(w => ({ id: w.ward_id, name: w.ward_name, aqi: w.avg_aqi, category: w.aqi_category })) }
  });
});

// ==================== REAL-TIME AQI ROUTES ====================

// Delhi Real-Time AQI Stations with 30 realistic locations
const delhiStations = [
  // Delhi Central & East
  { id: 'station_6001', name: 'Delhi - ITO (Indira Gandhi Transit Office)', lat: 28.6342, lng: 77.2410, pm25: 180, pm10: 280, no2: 65, co: 2.8, o3: 45, so2: 18, dominant: 'PM2.5' },
  { id: 'station_6002', name: 'Delhi - Connaught Place', lat: 28.6328, lng: 77.2197, pm25: 165, pm10: 255, no2: 58, co: 2.4, o3: 48, so2: 15, dominant: 'PM2.5' },
  { id: 'station_6003', name: 'Delhi - Karol Bagh', lat: 28.6519, lng: 77.1893, pm25: 155, pm10: 240, no2: 52, co: 2.2, o3: 50, so2: 14, dominant: 'PM2.5' },
  { id: 'station_6004', name: 'Delhi - Anand Vihar', lat: 28.6465, lng: 77.3150, pm25: 195, pm10: 310, no2: 72, co: 3.2, o3: 38, so2: 22, dominant: 'PM2.5' },
  { id: 'station_6005', name: 'Delhi - Mayur Vihar Phase 1', lat: 28.6091, lng: 77.2750, pm25: 160, pm10: 250, no2: 56, co: 2.5, o3: 45, so2: 15, dominant: 'PM2.5' },
  { id: 'station_6006', name: 'Delhi - Akshardham', lat: 28.6196, lng: 77.2777, pm25: 170, pm10: 265, no2: 60, co: 2.6, o3: 42, so2: 16, dominant: 'PM2.5' },
  { id: 'station_6007', name: 'Delhi - Geeta Colony', lat: 28.6567, lng: 77.2633, pm25: 175, pm10: 270, no2: 62, co: 2.7, o3: 44, so2: 17, dominant: 'PM2.5' },
  { id: 'station_6008', name: 'Delhi - Kalyanpuri', lat: 28.5892, lng: 77.2892, pm25: 168, pm10: 258, no2: 58, co: 2.5, o3: 46, so2: 15, dominant: 'PM2.5' },
  
  // Delhi West & North West
  { id: 'station_6009', name: 'Delhi - Rajouri Garden', lat: 28.6476, lng: 77.1197, pm25: 158, pm10: 248, no2: 54, co: 2.3, o3: 48, so2: 14, dominant: 'PM2.5' },
  { id: 'station_6010', name: 'Delhi - Punjabi Bagh', lat: 28.6922, lng: 77.1277, pm25: 155, pm10: 245, no2: 52, co: 2.3, o3: 46, so2: 14, dominant: 'PM2.5' },
  { id: 'station_6011', name: 'Delhi - Rohini Sector 7', lat: 28.7381, lng: 77.0769, pm25: 150, pm10: 235, no2: 52, co: 2.3, o3: 46, so2: 14, dominant: 'PM2.5' },
  { id: 'station_6012', name: 'Delhi - Jahangirpuri', lat: 28.7265, lng: 77.1642, pm25: 165, pm10: 260, no2: 58, co: 2.5, o3: 42, so2: 16, dominant: 'PM2.5' },
  { id: 'station_6013', name: 'Delhi - Narela', lat: 28.8533, lng: 77.0667, pm25: 135, pm10: 210, no2: 45, co: 1.9, o3: 52, so2: 12, dominant: 'PM2.5' },
  { id: 'station_6014', name: 'Delhi - Bawana', lat: 28.8167, lng: 77.0333, pm25: 140, pm10: 220, no2: 48, co: 2.0, o3: 50, so2: 13, dominant: 'PM2.5' },
  { id: 'station_6015', name: 'Delhi - Alipur', lat: 28.7833, lng: 77.1000, pm25: 130, pm10: 205, no2: 45, co: 1.9, o3: 52, so2: 12, dominant: 'PM2.5' },
  { id: 'station_6016', name: 'Delhi - Ashok Vihar', lat: 28.7055, lng: 77.1860, pm25: 145, pm10: 228, no2: 50, co: 2.2, o3: 48, so2: 13, dominant: 'PM2.5' },
  
  // Delhi South & South West
  { id: 'station_6017', name: 'Delhi - RK Puram', lat: 28.5642, lng: 77.1766, pm25: 145, pm10: 220, no2: 55, co: 2.2, o3: 52, so2: 15, dominant: 'PM2.5' },
  { id: 'station_6018', name: 'Delhi - Siri Fort', lat: 28.5555, lng: 77.2122, pm25: 125, pm10: 195, no2: 48, co: 1.9, o3: 58, so2: 12, dominant: 'PM2.5' },
  { id: 'station_6019', name: 'Delhi - Saket', lat: 28.5244, lng: 77.2055, pm25: 138, pm10: 215, no2: 50, co: 2.0, o3: 54, so2: 13, dominant: 'PM2.5' },
  { id: 'station_6020', name: 'Delhi - Hauz Khas', lat: 28.5456, lng: 77.1922, pm25: 142, pm10: 222, no2: 52, co: 2.1, o3: 52, so2: 14, dominant: 'PM2.5' },
  { id: 'station_6021', name: 'Delhi - Greater Kailash', lat: 28.5533, lng: 77.2433, pm25: 135, pm10: 208, no2: 46, co: 1.9, o3: 55, so2: 12, dominant: 'PM2.5' },
  { id: 'station_6022', name: 'Delhi - Dwarka Sector 8', lat: 28.5833, lng: 77.0500, pm25: 140, pm10: 220, no2: 48, co: 2.1, o3: 50, so2: 13, dominant: 'PM2.5' },
  { id: 'station_6023', name: 'Delhi - Dwarka Sector 22', lat: 28.5667, lng: 77.0333, pm25: 148, pm10: 230, no2: 50, co: 2.2, o3: 48, so2: 14, dominant: 'PM2.5' },
  { id: 'station_6024', name: 'Delhi - Vasant Kunj', lat: 28.5200, lng: 77.1591, pm25: 150, pm10: 235, no2: 52, co: 2.2, o3: 50, so2: 14, dominant: 'PM2.5' },
  
  // NCR Cities
  { id: 'station_6025', name: 'Gurgaon - Sector 51', lat: 28.4236, lng: 77.0469, pm25: 165, pm10: 255, no2: 60, co: 2.6, o3: 43, so2: 16, dominant: 'PM2.5' },
  { id: 'station_6026', name: 'Gurgaon - MG Road', lat: 28.4595, lng: 77.0266, pm25: 158, pm10: 245, no2: 56, co: 2.4, o3: 46, so2: 15, dominant: 'PM2.5' },
  { id: 'station_6027', name: 'Noida - Sector 1', lat: 28.5701, lng: 77.3200, pm25: 155, pm10: 240, no2: 55, co: 2.4, o3: 47, so2: 15, dominant: 'PM2.5' },
  { id: 'station_6028', name: 'Noida - Sector 62', lat: 28.6219, lng: 77.3569, pm25: 162, pm10: 252, no2: 58, co: 2.5, o3: 44, so2: 16, dominant: 'PM2.5' },
  { id: 'station_6029', name: 'Faridabad - NIT', lat: 28.4333, lng: 77.3167, pm25: 175, pm10: 270, no2: 65, co: 2.8, o3: 42, so2: 18, dominant: 'PM2.5' },
  { id: 'station_6030', name: 'Ghaziabad - Loni', lat: 28.7333, lng: 77.2833, pm25: 190, pm10: 300, no2: 70, co: 3.1, o3: 38, so2: 21, dominant: 'PM2.5' },
  { id: 'station_6031', name: 'Ghaziabad - Raj Nagar', lat: 28.6833, lng: 77.3500, pm25: 172, pm10: 268, no2: 64, co: 2.7, o3: 40, so2: 17, dominant: 'PM2.5' },
  { id: 'station_6032', name: 'Delhi - Shahzada Bagh', lat: 28.6833, lng: 77.1667, pm25: 185, pm10: 290, no2: 68, co: 3.0, o3: 40, so2: 20, dominant: 'PM2.5' },
  { id: 'station_6033', name: 'Delhi - Mandir Marg', lat: 28.6510, lng: 77.1933, pm25: 175, pm10: 275, no2: 62, co: 2.7, o3: 44, so2: 17, dominant: 'PM2.5' },
  { id: 'station_6034', name: 'Delhi - Major Dhyan Chand National Stadium', lat: 28.6078, lng: 77.2310, pm25: 135, pm10: 210, no2: 50, co: 2.0, o3: 55, so2: 13, dominant: 'PM2.5' },
  { id: 'station_6035', name: 'Delhi - Vivek Vihar', lat: 28.6715, lng: 77.2985, pm25: 145, pm10: 230, no2: 54, co: 2.4, o3: 48, so2: 15, dominant: 'PM2.5' }
];

app.get('/api/v1/realtime/aqi', async (req, res) => {
  try {
    const apiKey = process.env.WAQI_API_KEY;
    
    // If no API key is set, use simulated Delhi data
    if (!apiKey || apiKey === 'demo') {
      console.log('⚠️ No WAQI API key found - using simulated Delhi AQI data');
      
      // Add some realistic time-based variation to AQI values
      const hour = new Date().getHours();
      let timeMultiplier = 1.0;
      
      // Peak pollution hours: 6-9 AM and 6-10 PM
      if ((hour >= 6 && hour <= 9) || (hour >= 18 && hour <= 22)) {
        timeMultiplier = 1.2;
      } else if (hour >= 10 && hour <= 16) {
        timeMultiplier = 0.85; // Lower during midday
      }
      
      const stations = delhiStations.map(station => {
        // Calculate AQI from pollutant levels (simplified formula)
        const pm25Aqi = Math.round((station.pm25 / 75) * 100);
        const pm10Aqi = Math.round((station.pm10 / 150) * 100);
        const no2Aqi = Math.round((station.no2 / 80) * 100);
        const coAqi = Math.round((station.co / 4) * 100);
        const o3Aqi = Math.round((station.o3 / 180) * 100);
        
        // Take the highest value as the overall AQI
        const aqi = Math.max(pm25Aqi, pm10Aqi, no2Aqi, coAqi, o3Aqi);
        
        // Add some random variation
        const variation = Math.round((Math.random() - 0.5) * 20 * timeMultiplier);
        const finalAqi = Math.max(50, Math.min(500, aqi + variation));
        
        const { category, color, healthAdvisory } = getAQICategory(finalAqi);
        
        return {
          id: station.id,
          name: station.name,
          latitude: station.lat,
          longitude: station.lng,
          lat: station.lat,
          lng: station.lng,
          aqi: finalAqi,
          pm25: Math.round(station.pm25 * timeMultiplier + (Math.random() - 0.5) * 20),
          pm10: Math.round(station.pm10 * timeMultiplier + (Math.random() - 0.5) * 30),
          no2: Math.round(station.no2 * timeMultiplier + (Math.random() - 0.5) * 10),
          co: Math.round((station.co * timeMultiplier + (Math.random() - 0.5) * 0.5) * 10) / 10,
          o3: Math.round(station.o3 + (Math.random() - 0.5) * 10),
          so2: Math.round(station.so2 + (Math.random() - 0.5) * 5),
          updated: new Date().toISOString(),
          category,
          color,
          healthAdvisory,
          dominantPollutant: station.dominant,
          city: station.name.split(' - ')[0] || 'Delhi',
          stationId: station.id.replace('station_', '')
        };
      });
      
      console.log(`✅ Serving ${stations.length} Delhi NCR stations with simulated real-time data`);
      
      res.json({
        success: true,
        data: stations,
        lastUpdated: new Date().toISOString(),
        source: 'Simulated Delhi NCR Real-Time Data (Configure WAQI API key for live data)',
        totalStations: stations.length
      });
      return;
    }
    
    // If API key is provided, fetch real data from WAQI
    const aqiData = [];
    const delhiLat = 28.6139;
    const delhiLng = 77.2090;
    
    try {
      const geoResponse = await fetch(`https://api.waqi.info/feed/geo:${delhiLat};${delhiLng}/?token=${apiKey}`);
      const geoData = await geoResponse.json();
      
      if (geoData.status === 'ok' && geoData.data) {
        aqiData.push({
          id: `station_${geoData.data.idx}`,
          name: geoData.data.city?.name || 'Delhi Central',
          lat: geoData.data.city?.geo?.[0] || delhiLat,
          lng: geoData.data.city?.geo?.[1] || delhiLng,
          aqi: geoData.data.aqi,
          pm25: geoData.data.iaqi?.pm25?.v || 'N/A',
          pm10: geoData.data.iaqi?.pm10?.v || 'N/A',
          no2: geoData.data.iaqi?.no2?.v || 'N/A',
          co: geoData.data.iaqi?.co?.v || 'N/A',
          o3: geoData.data.iaqi?.o3?.v || 'N/A',
          so2: geoData.data.iaqi?.so2?.v || 'N/A',
          updated: geoData.data.time?.s || new Date().toISOString(),
          city: geoData.data.city?.name || 'Delhi Central',
          dominantPollutant: geoData.data.dominantpol || 'N/A',
          stationId: geoData.data.idx
        });
      }
    } catch (error) {
      console.log('⚠️ Error fetching main Delhi station:', error.message);
    }

    const searchQueries = [
      'delhi', 'new-delhi', 'gurgaon', 'noida', 'faridabad', 'ghaziabad',
      'anand-vihar', 'dwarka', 'rohini', 'saket', 'connaught-place',
      'nehru-place', 'lajpat-nagar', 'karol-bagh', 'rajouri-garden'
    ];

    for (const query of searchQueries) {
      try {
        const response = await fetch(`https://api.waqi.info/feed/${query}/?token=${apiKey}`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data && data.data.aqi) {
          const existingStation = aqiData.find(station => station.stationId === data.data.idx);
          if (!existingStation) {
            aqiData.push({
              id: `station_${data.data.idx}`,
              name: data.data.city?.name || query.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
              lat: data.data.city?.geo?.[0] || delhiLat,
              lng: data.data.city?.geo?.[1] || delhiLng,
              aqi: data.data.aqi,
              pm25: data.data.iaqi?.pm25?.v || 'N/A',
              pm10: data.data.iaqi?.pm10?.v || 'N/A',
              no2: data.data.iaqi?.no2?.v || 'N/A',
              co: data.data.iaqi?.co?.v || 'N/A',
              o3: data.data.iaqi?.o3?.v || 'N/A',
              so2: data.data.iaqi?.so2?.v || 'N/A',
              updated: data.data.time?.s || new Date().toISOString(),
              city: data.data.city?.name || query.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
              dominantPollutant: data.data.dominantpol || 'N/A',
              stationId: data.data.idx
            });
          }
        }
      } catch (error) {
        console.log(`⚠️ Error fetching ${query}:`, error.message);
      }
    }

    const enrichedData = aqiData.map(station => {
      const { category, color, healthAdvisory } = getAQICategory(station.aqi);
      return {
        ...station,
        category,
        color,
        healthAdvisory
      };
    });

    console.log(`✅ Total stations found: ${enrichedData.length}`);

    res.json({
      success: true,
      data: enrichedData,
      lastUpdated: new Date().toISOString(),
      source: 'WAQI API - Real Data',
      totalStations: enrichedData.length
    });
  } catch (error) {
    console.error('Error fetching real-time AQI:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch real-time AQI data',
      error: error.message
    });
  }
});

app.get('/api/v1/realtime/aqi/:stationId', async (req, res) => {
  try {
    const { stationId } = req.params;
    const apiKey = process.env.WAQI_API_KEY || 'demo';
    
    // Try to fetch real data
    const response = await fetch(`https://api.waqi.info/feed/@${stationId}/?token=${apiKey}`);
    const data = await response.json();
    
    if (data.status === 'ok' && data.data) {
      const { category, color, healthAdvisory } = getAQICategory(data.data.aqi);
      
      res.json({
        success: true,
        data: {
          id: stationId,
          name: data.data.city?.name || 'Unknown Station',
          lat: data.data.city?.geo?.[0] || 0,
          lng: data.data.city?.geo?.[1] || 0,
          aqi: data.data.aqi,
          pm25: data.data.iaqi?.pm25?.v || 'N/A',
          pm10: data.data.iaqi?.pm10?.v || 'N/A',
          no2: data.data.iaqi?.no2?.v || 'N/A',
          co: data.data.iaqi?.co?.v || 'N/A',
          o3: data.data.iaqi?.o3?.v || 'N/A',
          updated: data.data.time?.s || new Date().toISOString(),
          category,
          color,
          healthAdvisory,
          dominantPollutant: data.data.dominantpol || 'PM2.5'
        }
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Station not found or API error'
      });
    }
  } catch (error) {
    console.error('Error fetching station data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch station data',
      error: error.message
    });
  }
});

// ==================== WARDS ROUTES ====================

app.get('/api/v1/wards', (req, res) => {
  const { page = 1, limit = 50, sort = 'updated_at', order = 'desc', category } = req.query;
  const offset = (page - 1) * limit;
  
  let filtered = pollutionData;
  if (category) {
    filtered = pollutionData.filter(w => w.aqi_category.toLowerCase() === category.toLowerCase());
  }

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'name') return order === 'asc' ? a.ward_name.localeCompare(b.ward_name) : b.ward_name.localeCompare(a.ward_name);
    if (sort === 'aqi') return order === 'asc' ? a.avg_aqi - b.avg_aqi : b.avg_aqi - a.avg_aqi;
    return order === 'asc' ? new Date(a.timestamp) - new Date(b.timestamp) : new Date(b.timestamp) - new Date(a.timestamp);
  });

  const paginated = sorted.slice(offset, offset + parseInt(limit));

  res.json({
    success: true,
    data: {
      wards: paginated.map(ward => ({
        id: ward.ward_id,
        name: ward.ward_name,
        location: { lat: ward.center_lat, lon: ward.center_lon },
        population: ward.population,
        area_km2: ward.area_km2,
        pollution: {
          pm25: ward.avg_pm25,
          pm10: ward.avg_pm10,
          aqi: ward.avg_aqi,
          dominantPollutant: ward.dominant_pollutant,
          category: ward.aqi_category,
          color: ward.aqi_color,
          healthAdvisory: ward.health_advisory
        },
        weather: {
          temperature: ward.temperature,
          humidity: ward.humidity,
          windSpeed: ward.wind_speed
        },
        lastUpdated: ward.timestamp
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filtered.length,
        pages: Math.ceil(filtered.length / limit)
      }
    }
  });
});

app.get('/api/v1/wards/:id', (req, res) => {
  const ward = pollutionData.find(w => w.ward_id === req.params.id);
  if (!ward) {
    return res.status(404).json({ success: false, message: 'Ward not found' });
  }

  const sources = [
    { type: 'traffic', contribution: generateRandomAQI(20, 50) },
    { type: 'construction', contribution: generateRandomAQI(10, 35) },
    { type: 'industry', contribution: generateRandomAQI(5, 25) },
    { type: 'burning', contribution: generateRandomAQI(5, 20) },
    { type: 'dust', contribution: generateRandomAQI(5, 15) },
  ];

  res.json({
    success: true,
    data: {
      id: ward.ward_id,
      name: ward.ward_name,
      location: { lat: ward.center_lat, lon: ward.center_lon },
      population: ward.population,
      area_km2: ward.area_km2,
      pollution: {
        pm25: ward.avg_pm25,
        pm10: ward.avg_pm10,
        no2: generateRandomAQI(20, 80),
        co: generateRandomAQI(1, 10),
        o3: generateRandomAQI(30, 100),
        aqi: ward.avg_aqi,
        dominantPollutant: ward.dominant_pollutant,
        category: ward.aqi_category,
        color: ward.aqi_color,
        healthAdvisory: ward.health_advisory
      },
      weather: {
        temperature: ward.temperature,
        humidity: ward.humidity,
        windSpeed: ward.wind_speed,
        windDirection: Math.round(Math.random() * 360)
      },
      pollutionSources: sources,
      lastUpdated: ward.timestamp
    }
  });
});

app.get('/api/v1/wards/:id/history', (req, res) => {
  const ward = pollutionData.find(w => w.ward_id === req.params.id);
  if (!ward) {
    return res.status(404).json({ success: false, message: 'Ward not found' });
  }

  const days = parseInt(req.query.days) || 7;
  const history = [];
  const now = new Date();
  
  for (let i = 0; i < days * 24; i++) {
    const aqi = Math.max(50, ward.avg_aqi + (Math.random() - 0.5) * 100);
    const { category, color } = getAQICategory(aqi);
    history.push({
      timestamp: new Date(now - i * 3600000).toISOString(),
      pm25: Math.max(10, ward.avg_pm25 + (Math.random() - 0.5) * 50),
      pm10: Math.max(20, ward.avg_pm10 + (Math.random() - 0.5) * 80),
      aqi: Math.round(aqi),
      dominantPollutant: ward.dominant_pollutant,
      category,
      color,
      temperature: ward.temperature + (Math.random() - 0.5) * 5,
      humidity: ward.humidity + (Math.random() - 0.5) * 10,
      windSpeed: ward.wind_speed + (Math.random() - 0.5) * 3
    });
  }

  res.json({
    success: true,
    data: {
      wardId: ward.ward_id,
      wardName: ward.ward_name,
      period: `${days} days`,
      interval: 'hour',
      history: history.reverse()
    }
  });
});

app.get('/api/v1/wards/:id/pollution', (req, res) => {
  const ward = pollutionData.find(w => w.ward_id === req.params.id);
  if (!ward) {
    return res.status(404).json({ success: false, message: 'Ward not found' });
  }

  res.json({
    success: true,
    data: {
      wardId: ward.ward_id,
      wardName: ward.ward_name,
      location: { lat: ward.center_lat, lon: ward.center_lon },
      currentPollution: {
        pm25: { value: ward.avg_pm25, unit: 'μg/m³' },
        pm10: { value: ward.avg_pm10, unit: 'μg/m³' },
        no2: { value: generateRandomAQI(20, 80), unit: 'μg/m³' },
        co: { value: generateRandomAQI(1, 10), unit: 'mg/m³' },
        o3: { value: generateRandomAQI(30, 100), unit: 'μg/m³' }
      },
      aqi: {
        value: ward.avg_aqi,
        category: ward.aqi_category,
        dominantPollutant: ward.dominant_pollutant,
        color: ward.aqi_color
      }
    }
  });
});

// ==================== ALERTS ROUTES ====================

app.get('/api/v1/alerts', (req, res) => {
  const { page = 1, limit = 50, severity } = req.query;
  const offset = (page - 1) * limit;
  
  let filtered = alerts;
  if (severity) {
    filtered = alerts.filter(a => a.severity === severity);
  }

  res.json({
    success: true,
    data: {
      alerts: filtered.slice(offset, offset + parseInt(limit)).map(a => ({
        ...a,
        ward_name: wards.find(w => w.ward_id === a.ward_id)?.ward_name
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filtered.length,
        pages: Math.ceil(filtered.length / limit)
      }
    }
  });
});

app.get('/api/v1/alerts/summary', (req, res) => {
  res.json({
    success: true,
    data: {
      total: alerts.length,
      active: alerts.filter(a => a.is_active).length,
      high: alerts.filter(a => a.severity === 'high' && a.is_active).length,
      medium: alerts.filter(a => a.severity === 'medium' && a.is_active).length,
      low: alerts.filter(a => a.severity === 'low' && a.is_active).length
    }
  });
});

app.post('/api/v1/alerts', (req, res) => {
  const newAlert = { id: alerts.length + 1, ...req.body, is_active: true, created_at: new Date().toISOString() };
  alerts.push(newAlert);
  res.json({ success: true, data: newAlert });
});

app.put('/api/v1/alerts/:id', (req, res) => {
  const idx = alerts.findIndex(a => a.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Alert not found' });
  alerts[idx] = { ...alerts[idx], ...req.body };
  res.json({ success: true, data: alerts[idx] });
});

app.delete('/api/v1/alerts/:id', (req, res) => {
  const idx = alerts.findIndex(a => a.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ success: false, message: 'Alert not found' });
  alerts.splice(idx, 1);
  res.json({ success: true, message: 'Alert deleted' });
});

// ==================== REPORTS ROUTES ====================

app.get('/api/v1/reports', (req, res) => {
  res.json({
    success: true,
    data: {
      reports: reports.map(report => ({
        ...report,
        ward_name: wards.find(w => w.ward_id === report.ward_id)?.ward_name
      })),
      pagination: { page: 1, limit: 50, total: reports.length, pages: 1 }
    }
  });
});

app.get('/api/v1/reports/:id', (req, res) => {
  const report = reports.find(r => r.id === parseInt(req.params.id));
  if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
  res.json({ success: true, data: report });
});

app.post('/api/v1/reports', (req, res) => {
  const newReport = { id: reports.length + 1, ...req.body, status: 'pending', created_at: new Date().toISOString() };
  reports.push(newReport);
  res.json({ success: true, data: newReport });
});

app.get('/api/v1/reports/statistics/summary', (req, res) => {
  res.json({
    success: true,
    data: {
      total: reports.length,
      pending: reports.filter(r => r.status === 'pending').length,
      resolved: reports.filter(r => r.status === 'resolved').length,
      high: reports.filter(r => r.severity === 'high').length,
      medium: reports.filter(r => r.severity === 'medium').length,
      low: reports.filter(r => r.severity === 'low').length
    }
  });
});

// ==================== SPA FALLBACK ====================

// Only serve SPA for non-API routes
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/dist/index.html'));
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🏭 WardWise Pollution Dashboard - Mock Server           ║
║                                                            ║
║   Server running at: http://localhost:${PORT}                ║
║   API Base URL: http://localhost:${PORT}/api/v1              ║
║                                                            ║
║   Default Login:                                           ║
║   Email: admin@wardwise.com                                ║
║   Password: admin123                                       ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
