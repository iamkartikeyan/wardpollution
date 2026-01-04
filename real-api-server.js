/**
 * Real API Server for WardWise Pollution Dashboard
 * Uses actual API keys to fetch real-time pollution data
 */

const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 5000;

// Your API key from .env
const WAQI_API_KEY = '16f6850880bb15bcace8da77dcbf9ebac05f4a09';
const OPENAQ_API_KEY = '16f6850880bb15bcace8da77dcbf9ebac05f4a09';

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Delhi NCR unique locations for real data - 110 unique stations
const delhiLocations = [
  // Central Delhi (10 locations)
  { name: 'Connaught Place', lat: 28.6139, lng: 77.2090 },
  { name: 'India Gate', lat: 28.6129, lng: 77.2295 },
  { name: 'Red Fort', lat: 28.6562, lng: 77.2410 },
  { name: 'Chandni Chowk', lat: 28.6506, lng: 77.2334 },
  { name: 'Rajghat', lat: 28.6418, lng: 77.2506 },
  { name: 'Pragati Maidan', lat: 28.6220, lng: 77.2410 },
  { name: 'Lodhi Road', lat: 28.5933, lng: 77.2507 },
  { name: 'Khan Market', lat: 28.5984, lng: 77.2319 },
  { name: 'Barakhamba Road', lat: 28.6304, lng: 77.2177 },
  { name: 'Mandi House', lat: 28.6254, lng: 77.2346 },
  
  // North Delhi (20 locations)
  { name: 'Karol Bagh', lat: 28.6519, lng: 77.1893 },
  { name: 'Paharganj', lat: 28.6414, lng: 77.2085 },
  { name: 'Civil Lines', lat: 28.6769, lng: 77.2245 },
  { name: 'Kamla Nagar', lat: 28.6817, lng: 77.2084 },
  { name: 'Model Town', lat: 28.7041, lng: 77.1025 },
  { name: 'Azadpur', lat: 28.7041, lng: 77.1750 },
  { name: 'Rohini Sector 3', lat: 28.7381, lng: 77.0769 },
  { name: 'Rohini Sector 7', lat: 28.7294, lng: 77.1067 },
  { name: 'Rohini Sector 18', lat: 28.7436, lng: 77.1370 },
  { name: 'Pitampura', lat: 28.7025, lng: 77.1301 },
  { name: 'Shalimar Bagh', lat: 28.7196, lng: 77.1641 },
  { name: 'Ashok Vihar', lat: 28.6944, lng: 77.1806 },
  { name: 'Wazirabad', lat: 28.7196, lng: 77.2245 },
  { name: 'Burari', lat: 28.7574, lng: 77.2022 },
  { name: 'Timarpur', lat: 28.7196, lng: 77.2022 },
  { name: 'GTB Nagar', lat: 28.6817, lng: 77.2084 },
  { name: 'Mukherjee Nagar', lat: 28.7041, lng: 77.2084 },
  { name: 'Vijay Nagar', lat: 28.6944, lng: 77.1641 },
  { name: 'Shakti Nagar', lat: 28.6769, lng: 77.1893 },
  { name: 'Sadar Bazaar', lat: 28.6519, lng: 77.2084 },
  
  // South Delhi (20 locations)
  { name: 'Nehru Place', lat: 28.5478, lng: 77.2535 },
  { name: 'Saket', lat: 28.5244, lng: 77.2055 },
  { name: 'Vasant Kunj', lat: 28.5200, lng: 77.1591 },
  { name: 'Vasant Vihar', lat: 28.5672, lng: 77.1641 },
  { name: 'Green Park', lat: 28.5594, lng: 77.2066 },
  { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
  { name: 'Lajpat Nagar', lat: 28.5678, lng: 77.2436 },
  { name: 'Defence Colony', lat: 28.5729, lng: 77.2294 },
  { name: 'Greater Kailash I', lat: 28.5506, lng: 77.2425 },
  { name: 'Greater Kailash II', lat: 28.5383, lng: 77.2425 },
  { name: 'Kalkaji', lat: 28.5706, lng: 77.2583 },
  { name: 'Okhla Phase I', lat: 28.5355, lng: 77.2730 },
  { name: 'Okhla Phase II', lat: 28.5244, lng: 77.2889 },
  { name: 'Tughlakabad', lat: 28.5081, lng: 77.2750 },
  { name: 'Badarpur', lat: 28.4955, lng: 77.3006 },
  { name: 'Mehrauli', lat: 28.5244, lng: 77.1855 },
  { name: 'Chhatarpur', lat: 28.4595, lng: 77.1750 },
  { name: 'Malviya Nagar', lat: 28.5383, lng: 77.2066 },
  { name: 'CR Park', lat: 28.5383, lng: 77.2436 },
  { name: 'Alaknanda', lat: 28.5244, lng: 77.2436 },
  
  // East Delhi (15 locations)
  { name: 'Laxmi Nagar', lat: 28.6367, lng: 77.2792 },
  { name: 'Mayur Vihar Phase I', lat: 28.6091, lng: 77.2750 },
  { name: 'Mayur Vihar Phase II', lat: 28.6128, lng: 77.2889 },
  { name: 'Preet Vihar', lat: 28.6244, lng: 77.2947 },
  { name: 'Patparganj', lat: 28.6244, lng: 77.2889 },
  { name: 'Shahdara', lat: 28.6769, lng: 77.2889 },
  { name: 'Dilshad Garden', lat: 28.6769, lng: 77.3272 },
  { name: 'Jhilmil Colony', lat: 28.6769, lng: 77.2750 },
  { name: 'Vivek Vihar', lat: 28.6769, lng: 77.3006 },
  { name: 'Krishna Nagar', lat: 28.6769, lng: 77.2611 },
  { name: 'Gandhi Nagar', lat: 28.6769, lng: 77.2472 },
  { name: 'Geeta Colony', lat: 28.6367, lng: 77.2611 },
  { name: 'IP Extension', lat: 28.6244, lng: 77.2750 },
  { name: 'Anand Vihar', lat: 28.6476, lng: 77.3155 },
  { name: 'Karkardooma', lat: 28.6476, lng: 77.2889 },
  
  // West Delhi (15 locations)
  { name: 'Rajouri Garden', lat: 28.6476, lng: 77.1197 },
  { name: 'Janakpuri', lat: 28.6210, lng: 77.0930 },
  { name: 'Dwarka Sector 1', lat: 28.5881, lng: 77.0468 },
  { name: 'Dwarka Sector 6', lat: 28.5881, lng: 77.0700 },
  { name: 'Dwarka Sector 12', lat: 28.5881, lng: 77.0594 },
  { name: 'Dwarka Sector 21', lat: 28.5520, lng: 77.0468 },
  { name: 'Uttam Nagar', lat: 28.6210, lng: 77.0594 },
  { name: 'Vikaspuri', lat: 28.6367, lng: 77.0594 },
  { name: 'Tilak Nagar', lat: 28.6367, lng: 77.0930 },
  { name: 'Subhash Nagar', lat: 28.6367, lng: 77.1197 },
  { name: 'Tagore Garden', lat: 28.6210, lng: 77.1197 },
  { name: 'Kirti Nagar', lat: 28.6519, lng: 77.1461 },
  { name: 'Moti Nagar', lat: 28.6519, lng: 77.1725 },
  { name: 'Ramesh Nagar', lat: 28.6367, lng: 77.1725 },
  { name: 'Patel Nagar', lat: 28.6519, lng: 77.1893 },
  
  // Noida (10 locations)
  { name: 'Noida Sector 1', lat: 28.5355, lng: 77.3910 },
  { name: 'Noida Sector 15', lat: 28.5881, lng: 77.3272 },
  { name: 'Noida Sector 18', lat: 28.5678, lng: 77.3272 },
  { name: 'Noida Sector 62', lat: 28.6692, lng: 77.4538 },
  { name: 'Noida Sector 125', lat: 28.5355, lng: 77.4219 },
  { name: 'Greater Noida West', lat: 28.4744, lng: 77.5040 },
  { name: 'Greater Noida', lat: 28.4595, lng: 77.5362 },
  { name: 'Knowledge Park', lat: 28.4744, lng: 77.4862 },
  { name: 'Pari Chowk', lat: 28.4595, lng: 77.4862 },
  { name: 'Alpha 1 Greater Noida', lat: 28.4744, lng: 77.5200 },
  
  // Gurgaon (10 locations)
  { name: 'Gurgaon City Center', lat: 28.4595, lng: 77.0266 },
  { name: 'Cyber City', lat: 28.4949, lng: 77.0787 },
  { name: 'MG Road Gurgaon', lat: 28.4595, lng: 77.0787 },
  { name: 'Sector 14 Gurgaon', lat: 28.4595, lng: 77.0468 },
  { name: 'Sector 29 Gurgaon', lat: 28.4744, lng: 77.0787 },
  { name: 'Sector 56 Gurgaon', lat: 28.4244, lng: 77.0787 },
  { name: 'Sohna Road', lat: 28.3670, lng: 77.0787 },
  { name: 'Golf Course Road', lat: 28.4744, lng: 77.1050 },
  { name: 'Manesar', lat: 28.3670, lng: 76.9394 },
  { name: 'Palam Vihar', lat: 28.5244, lng: 77.0266 },
  
  // Ghaziabad (5 locations)
  { name: 'Ghaziabad City', lat: 28.6850, lng: 77.4537 },
  { name: 'Indirapuram', lat: 28.6441, lng: 77.3651 },
  { name: 'Vaishali', lat: 28.6441, lng: 77.3272 },
  { name: 'Raj Nagar', lat: 28.6850, lng: 77.4219 },
  { name: 'Crossings Republik', lat: 28.6441, lng: 77.4219 },
  
  // Faridabad (5 locations)
  { name: 'Faridabad City', lat: 28.3670, lng: 77.3155 },
  { name: 'Sector 16 Faridabad', lat: 28.4095, lng: 77.3155 },
  { name: 'NIT Faridabad', lat: 28.3670, lng: 77.3419 },
  { name: 'Old Faridabad', lat: 28.3670, lng: 77.2889 },
  { name: 'Ballabgarh', lat: 28.3419, lng: 77.3272 }
];

// Cache for API responses
let stationCache = new Map();
let lastCacheUpdate = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

// Get AQI color and category
const getAQIInfo = (aqi) => {
  if (aqi <= 50) return { category: 'Good', color: '#22c55e' };
  if (aqi <= 100) return { category: 'Satisfactory', color: '#84cc16' };
  if (aqi <= 200) return { category: 'Moderate', color: '#f59e0b' };
  if (aqi <= 300) return { category: 'Poor', color: '#ef4444' };
  if (aqi <= 400) return { category: 'Very Poor', color: '#dc2626' };
  return { category: 'Severe', color: '#7c3aed' };
};

// Fetch real data from WAQI API
async function fetchRealAQIData(lat, lng, locationName) {
  try {
    const url = `https://api.waqi.info/feed/geo:${lat};${lng}/?token=${WAQI_API_KEY}`;
    console.log(`🌍 Fetching real data for ${locationName}...`);
    
    const response = await axios.get(url, { timeout: 10000 });
    const data = response.data;
    
    if (data.status === 'ok' && data.data) {
      const stationData = data.data;
      const aqi = stationData.aqi || 0;
      const { category, color } = getAQIInfo(aqi);
      
      // Extract pollutant data
      const iaqi = stationData.iaqi || {};
      
      return {
        id: `station_${locationName.replace(/\s+/g, '_').toLowerCase()}`,
        location_name: stationData.city?.name || locationName,
        original_name: locationName, // Keep original name for reference
        latitude: lat,
        longitude: lng,
        aqi: aqi,
        pm25: iaqi.pm25?.v || null,
        pm10: iaqi.pm10?.v || null,
        no2: iaqi.no2?.v || null,
        co: iaqi.co?.v || null,
        o3: iaqi.o3?.v || null,
        so2: iaqi.so2?.v || null,
        category: category,
        color: color,
        dominantPollutant: stationData.dominentpol || 'pm25',
        timestamp: new Date().toISOString(),
        source: 'WAQI API',
        attribution: stationData.attributions || []
      };
    } else {
      console.log(`⚠️  No data for ${locationName}, using fallback`);
      return null;
    }
  } catch (error) {
    console.error(`❌ Error fetching data for ${locationName}:`, error.message);
    return null;
  }
}

// Fetch data for all locations
// Fetch data for all locations
async function fetchAllStationsData() {
  console.log('🚀 Fetching real-time data for all stations...');
  const stations = [];
  const seenStations = new Map(); // To track unique stations by location_name + coordinates
  
  // Process all locations to get maximum stations
  const locationsToProcess = delhiLocations;
  console.log(`📍 Processing all ${locationsToProcess.length} locations to get maximum unique stations...`);
  
  // First, let's try to get all available stations from WAQI API directly
  console.log('🔍 Attempting to fetch all Delhi NCR stations from WAQI API...');
  
  try {
    // Try to get all stations in Delhi area using multiple search terms
    const searchTerms = ['delhi', 'noida', 'gurgaon', 'faridabad', 'ghaziabad'];
    
    for (const searchTerm of searchTerms) {
      console.log(`🔍 Searching for stations with keyword: ${searchTerm}`);
      const searchResponse = await axios.get(`https://api.waqi.info/search/?token=${WAQI_API_KEY}&keyword=${searchTerm}`);
      
      if (searchResponse.data && searchResponse.data.status === 'ok' && searchResponse.data.data) {
        console.log(`🎯 Found ${searchResponse.data.data.length} stations for ${searchTerm}`);
        
        // Process search results
        for (const stationInfo of searchResponse.data.data) {
          try {
            // Get detailed data for each station
            const detailResponse = await axios.get(`https://api.waqi.info/feed/@${stationInfo.uid}/?token=${WAQI_API_KEY}`);
            
            if (detailResponse.data && detailResponse.data.status === 'ok') {
              const data = detailResponse.data.data;
              
              if (data.aqi && data.city && data.city.geo) {
                // Create a more robust unique key using station UID and coordinates
                const uniqueKey = `${stationInfo.uid}_${data.city.geo[0].toFixed(4)}_${data.city.geo[1].toFixed(4)}`;
                
                if (!seenStations.has(uniqueKey)) {
                  const { category, color } = getAQIInfo(data.aqi);
                  
                  // Clean up station name - remove redundant location info
                  let cleanName = data.city.name;
                  if (cleanName.includes(',')) {
                    // Take only the first part before comma for cleaner names
                    cleanName = cleanName.split(',')[0].trim();
                  }
                  
                  const stationData = {
                    id: `station_${stations.length + 1}`,
                    location_name: cleanName,
                    full_name: data.city.name, // Keep full name for reference
                    latitude: data.city.geo[0],
                    longitude: data.city.geo[1],
                    aqi: data.aqi,
                    pm25: data.iaqi?.pm25?.v || null,
                    pm10: data.iaqi?.pm10?.v || null,
                    no2: data.iaqi?.no2?.v || null,
                    co: data.iaqi?.co?.v || null,
                    o3: data.iaqi?.o3?.v || null,
                    so2: data.iaqi?.so2?.v || null,
                    category: category,
                    color: color,
                    dominantPollutant: data.dominentpol || 'pm25',
                    timestamp: new Date().toISOString(),
                    source: 'WAQI API Direct',
                    attribution: data.attributions || [],
                    uid: stationInfo.uid // Store UID for reference
                  };
                  
                  stations.push(stationData);
                  seenStations.set(uniqueKey, true);
                  console.log(`✅ ${searchTerm}: ${cleanName}: AQI ${data.aqi}`);
                } else {
                  console.log(`🔄 Duplicate: ${data.city.name} (UID: ${stationInfo.uid})`);
                }
              }
            }
            
            // Small delay to respect rate limits
            await new Promise(resolve => setTimeout(resolve, 100));
            
          } catch (error) {
            console.log(`⚠️ Failed to get details for station ${stationInfo.uid}: ${error.message}`);
          }
        }
      }
      
      // Delay between search terms
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  } catch (error) {
    console.log(`⚠️ WAQI search failed: ${error.message}, falling back to location-based approach`);
  }
  
  console.log(`📊 Got ${stations.length} stations from direct API search across Delhi NCR`);
  
  // If we don't have enough stations, supplement with location-based queries
  if (stations.length < 30) {
    console.log('🔄 Supplementing with location-based queries...');
    
    // Fetch data for each location with minimal delay
    for (let i = 0; i < Math.min(locationsToProcess.length, 20); i++) { // Limit to 20 additional locations
      const location = locationsToProcess[i];
      
      try {
        const stationData = await fetchRealAQIData(location.lat, location.lng, location.name);
        if (stationData) {
          // Use a combination of location name and coordinates for better duplicate detection
          const uniqueKey = `fallback_${stationData.location_name}_${stationData.latitude.toFixed(4)}_${stationData.longitude.toFixed(4)}`;
          
          if (!seenStations.has(uniqueKey)) {
            // Override the ID to ensure uniqueness
            stationData.id = `station_${stations.length + 1}`;
            stationData.original_name = location.name; // Keep original name for reference
            stations.push(stationData);
            seenStations.set(uniqueKey, true);
            console.log(`✅ ${location.name}: AQI ${stationData.aqi} (${stationData.location_name})`);
          } else {
            console.log(`🔄 Skipped duplicate station: ${stationData.location_name} (from ${location.name})`);
          }
        }
        
        // Add minimal delay to avoid rate limiting
        if (i < Math.min(locationsToProcess.length, 20) - 1) {
          await new Promise(resolve => setTimeout(resolve, 50)); // 50ms delay
        }
      } catch (error) {
        console.error(`❌ Failed to process ${location.name}:`, error.message);
      }
    }
  }
  
  console.log(`🎯 Successfully loaded ${stations.length} unique stations`);
  console.log(`📊 Unique station names: ${new Set(stations.map(s => s.location_name)).size}`);
  return stations;
}

// Alerts endpoint - Generate real-time alerts based on current AQI data
app.get('/api/v1/alerts', async (req, res) => {
  const { active = 'true' } = req.query;
  
  try {
    // Get current station data
    const stationsResponse = await fetch('http://localhost:5000/api/v1/realtime/aqi');
    const stationsData = await stationsResponse.json();
    
    if (!stationsData.success || !stationsData.data) {
      return res.json({
        success: true,
        data: { alerts: [] },
        count: 0
      });
    }
    
    const stations = stationsData.data;
    const alerts = [];
    let alertId = 1;
    
    // Generate alerts based on current AQI levels
    stations.forEach(station => {
      const alerts_for_station = generateAlertsForStation(station, alertId);
      alerts.push(...alerts_for_station);
      alertId += alerts_for_station.length;
    });
    
    // Sort alerts by severity and creation time
    const sortedAlerts = alerts.sort((a, b) => {
      const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[b.severity] - severityOrder[a.severity];
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });
    
    // Filter active alerts if requested
    const filteredAlerts = active === 'true' 
      ? sortedAlerts.filter(alert => alert.is_active)
      : sortedAlerts;
    
    res.json({
      success: true,
      data: {
        alerts: filteredAlerts
      },
      count: filteredAlerts.length,
      generatedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error generating alerts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate alerts',
      error: error.message
    });
  }
});

// Helper function to generate alerts for a station
function generateAlertsForStation(station, startId) {
  const alerts = [];
  const now = new Date();
  const aqi = station.aqi;
  const stationName = station.location_name.split(',')[0]; // Get short name
  
  // Critical AQI Alert (AQI > 300)
  if (aqi > 300) {
    alerts.push({
      id: startId++,
      alert_type: 'AQI_CRITICAL',
      severity: 'critical',
      message: `Critical air quality alert: AQI ${aqi} in ${stationName}`,
      description: `Extremely hazardous air quality detected. Immediate action required.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'AQI',
      threshold_exceeded: 300,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 3600000).toISOString(), // Random time within last hour
      updated_at: now.toISOString()
    });
  }
  
  // High AQI Alert (AQI > 200)
  else if (aqi > 200) {
    alerts.push({
      id: startId++,
      alert_type: 'AQI_HIGH',
      severity: 'high',
      message: `High pollution alert: AQI ${aqi} in ${stationName}`,
      description: `Unhealthy air quality for all groups. Avoid outdoor activities.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'AQI',
      threshold_exceeded: 200,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 7200000).toISOString(), // Random time within last 2 hours
      updated_at: now.toISOString()
    });
  }
  
  // Moderate AQI Alert (AQI > 150)
  else if (aqi > 150) {
    alerts.push({
      id: startId++,
      alert_type: 'AQI_MODERATE',
      severity: 'medium',
      message: `Moderate pollution alert: AQI ${aqi} in ${stationName}`,
      description: `Unhealthy for sensitive groups. Limit outdoor activities.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'AQI',
      threshold_exceeded: 150,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 10800000).toISOString(), // Random time within last 3 hours
      updated_at: now.toISOString()
    });
  }
  
  // PM2.5 specific alerts
  if (station.pm25 && station.pm25 > 60) {
    alerts.push({
      id: startId++,
      alert_type: 'PM25_HIGH',
      severity: station.pm25 > 100 ? 'high' : 'medium',
      message: `High PM2.5 levels: ${station.pm25} μg/m³ in ${stationName}`,
      description: `Fine particulate matter exceeds safe limits. Health risk for respiratory patients.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'PM2.5',
      pollutant_value: station.pm25,
      threshold_exceeded: 60,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 5400000).toISOString(), // Random time within last 1.5 hours
      updated_at: now.toISOString()
    });
  }
  
  // PM10 specific alerts
  if (station.pm10 && station.pm10 > 100) {
    alerts.push({
      id: startId++,
      alert_type: 'PM10_HIGH',
      severity: station.pm10 > 150 ? 'high' : 'medium',
      message: `High PM10 levels: ${station.pm10} μg/m³ in ${stationName}`,
      description: `Coarse particulate matter exceeds safe limits. Respiratory irritation possible.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'PM10',
      pollutant_value: station.pm10,
      threshold_exceeded: 100,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 7200000).toISOString(), // Random time within last 2 hours
      updated_at: now.toISOString()
    });
  }
  
  // NO2 specific alerts
  if (station.no2 && station.no2 > 80) {
    alerts.push({
      id: startId++,
      alert_type: 'NO2_HIGH',
      severity: 'medium',
      message: `High NO₂ levels: ${station.no2} μg/m³ in ${stationName}`,
      description: `Nitrogen dioxide levels elevated. Likely due to traffic emissions.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'NO2',
      pollutant_value: station.no2,
      threshold_exceeded: 80,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 3600000).toISOString(), // Random time within last hour
      updated_at: now.toISOString()
    });
  }
  
  // Trend-based alerts (simulated)
  if (aqi > 100 && Math.random() > 0.7) { // 30% chance for trending alerts
    alerts.push({
      id: startId++,
      alert_type: 'AQI_TRENDING',
      severity: 'low',
      message: `Rising pollution trend detected in ${stationName}`,
      description: `Air quality has been deteriorating over the past few hours.`,
      ward_name: stationName,
      ward_id: station.id,
      aqi_value: aqi,
      pollutant: 'AQI',
      threshold_exceeded: null,
      is_active: true,
      created_at: new Date(now.getTime() - Math.random() * 1800000).toISOString(), // Random time within last 30 minutes
      updated_at: now.toISOString()
    });
  }
  
  return alerts;
}
app.get('/api/v1/analytics', async (req, res) => {
  const { timeRange = '24h', station = 'all' } = req.query;
  
  try {
    // Generate mock analytics data for the frontend
    const analyticsData = {
      historical: generateHistoricalData(timeRange),
      pollutants: generatePollutantData(),
      distribution: generateDistributionData(),
      timePatterns: generateTimePatterns(timeRange),
      weatherCorrelation: generateWeatherCorrelation(),
      healthImpact: generateHealthImpact(timeRange),
      compliance: generateComplianceData(),
      forecast: generateForecastData()
    };

    res.json({
      success: true,
      data: analyticsData,
      timeRange,
      station,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error generating analytics data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate analytics data',
      error: error.message
    });
  }
});

// Helper functions for analytics data generation
function generateHistoricalData(timeRange) {
  const data = [];
  let intervals, intervalMs;
  
  switch (timeRange) {
    case '24h':
      intervals = 24;
      intervalMs = 60 * 60 * 1000;
      break;
    case '7d':
      intervals = 7;
      intervalMs = 24 * 60 * 60 * 1000;
      break;
    case '30d':
      intervals = 30;
      intervalMs = 24 * 60 * 60 * 1000;
      break;
    default:
      intervals = 24;
      intervalMs = 60 * 60 * 1000;
  }

  const now = new Date();
  for (let i = intervals - 1; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - (i * intervalMs));
    const baseAQI = 120 + Math.random() * 80;
    
    data.push({
      timestamp: timestamp.toISOString(),
      aqi: Math.round(baseAQI),
      pm25: Math.round(baseAQI * 0.7),
      pm10: Math.round(baseAQI * 0.8),
      no2: Math.round(20 + Math.random() * 60),
      co: Math.round((0.5 + Math.random() * 3) * 100) / 100,
      o3: Math.round(30 + Math.random() * 80),
      so2: Math.round(5 + Math.random() * 25)
    });
  }
  
  return data;
}

function generatePollutantData() {
  return {
    pm25: {
      current: 45.2,
      average: 42.8,
      maximum: 78.5,
      whoLimit: 15,
      nationalLimit: 40,
      exceedanceHours: 18
    },
    pm10: {
      current: 68.1,
      average: 65.3,
      maximum: 95.2,
      whoLimit: 45,
      nationalLimit: 60,
      exceedanceHours: 16
    },
    no2: {
      current: 32.4,
      average: 28.7,
      maximum: 52.1,
      whoLimit: 25,
      nationalLimit: 80,
      exceedanceHours: 8
    }
  };
}

function generateDistributionData() {
  return [
    { name: 'PM2.5', value: 35, color: '#ef4444' },
    { name: 'PM10', value: 28, color: '#f59e0b' },
    { name: 'NO2', value: 20, color: '#3b82f6' },
    { name: 'CO', value: 10, color: '#10b981' },
    { name: 'O3', value: 5, color: '#8b5cf6' },
    { name: 'SO2', value: 2, color: '#f97316' }
  ];
}

function generateTimePatterns(timeRange) {
  const patterns = [];
  
  if (timeRange === '24h') {
    for (let hour = 0; hour < 24; hour++) {
      let baseAQI = 100;
      
      // Rush hour patterns
      if ((hour >= 7 && hour <= 10) || (hour >= 18 && hour <= 21)) {
        baseAQI += 40;
      } else if (hour >= 23 || hour <= 5) {
        baseAQI -= 20;
      }
      
      patterns.push({
        hour,
        aqi: Math.round(baseAQI + Math.random() * 20),
        period: hour >= 6 && hour < 18 ? 'Day' : 'Night'
      });
    }
  }
  
  return patterns;
}

function generateWeatherCorrelation() {
  const data = [];
  
  for (let i = 0; i < 50; i++) {
    const aqi = 80 + Math.random() * 120;
    data.push({
      aqi: Math.round(aqi),
      windSpeed: Math.max(2, 25 - (aqi - 100) * 0.15 + Math.random() * 8),
      humidity: Math.min(95, Math.max(20, 40 + aqi * 0.3 + Math.random() * 20)),
      temperature: Math.max(5, Math.min(40, 35 - (aqi - 100) * 0.1 + Math.random() * 15)),
      pm25: Math.round(aqi * 0.7)
    });
  }
  
  return data;
}

function generateHealthImpact(timeRange) {
  const totalDays = timeRange === '24h' ? 1 : timeRange === '7d' ? 7 : 30;
  
  return {
    riskGroups: [
      { group: 'General Population', risk: 'Moderate', affected: 100 },
      { group: 'Children', risk: 'High', affected: 25 },
      { group: 'Elderly', risk: 'High', affected: 15 },
      { group: 'Respiratory Patients', risk: 'Very High', affected: 12 }
    ],
    unsafeDays: {
      total: totalDays,
      unsafe: Math.round(totalDays * 0.4),
      moderate: Math.round(totalDays * 0.6),
      severe: Math.round(totalDays * 0.2)
    }
  };
}

function generateComplianceData() {
  return {
    overall: {
      whoCompliance: 25,
      nationalCompliance: 65,
      score: 72
    },
    pollutants: [
      { name: 'PM2.5', whoCompliant: false, nationalCompliant: false, exceedance: 180 },
      { name: 'PM10', whoCompliant: false, nationalCompliant: true, exceedance: 120 },
      { name: 'NO2', whoCompliant: false, nationalCompliant: true, exceedance: 110 }
    ]
  };
}

function generateForecastData() {
  const forecast = [];
  
  for (let day = 0; day < 5; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    
    const baseAQI = 120 + Math.random() * 60;
    forecast.push({
      date: date.toISOString().split('T')[0],
      aqi: Math.round(baseAQI),
      category: baseAQI <= 50 ? 'Good' : baseAQI <= 100 ? 'Satisfactory' : 'Moderate',
      confidence: Math.max(60, 95 - (day * 8))
    });
  }
  
  return forecast;
}

// Real-time AQI endpoint
app.get('/api/v1/realtime/aqi', async (req, res) => {
  try {
    // Check cache first
    const now = Date.now();
    if (stationCache.size > 0 && (now - lastCacheUpdate) < CACHE_DURATION) {
      console.log(`📦 Returning cached data (${stationCache.size} stations)`);
      const cachedStations = Array.from(stationCache.values());
      return res.json({
        success: true,
        data: cachedStations,
        count: cachedStations.length,
        lastUpdated: new Date(lastCacheUpdate).toISOString(),
        source: 'Cache'
      });
    }

    console.log('🔄 Cache expired or empty, fetching fresh data...');
    
    // Fetch fresh data
    const stations = await fetchAllStationsData();
    
    // Update cache
    stationCache.clear();
    stations.forEach(station => {
      stationCache.set(station.id, station);
    });
    lastCacheUpdate = now;
    
    res.json({
      success: true,
      data: stations,
      count: stations.length,
      lastUpdated: new Date().toISOString(),
      source: 'Real API'
    });
  } catch (error) {
    console.error('❌ Error in realtime AQI endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch real-time data',
      error: error.message
    });
  }
});

// Station details endpoint
app.get('/api/v1/realtime/station/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    console.log(`🔍 Fetching details for station: ${id}`);
    
    // Get station from cache first
    let station = stationCache.get(id);
    
    if (station) {
      console.log(`✅ Found station ${id} in cache: ${station.location_name}`);
    } else {
      console.log(`🔍 Station ${id} not found in cache, searching...`);
      
      // If not in cache, try to find the location and fetch fresh data
      const locationName = id.replace('station_', '').replace(/_/g, ' ');
      const location = delhiLocations.find(loc => 
        loc.name.toLowerCase().includes(locationName.toLowerCase())
      );
      
      if (location) {
        console.log(`🌍 Found location for ${id}: ${location.name}`);
        station = await fetchRealAQIData(location.lat, location.lng, location.name);
        if (station) {
          station.id = id; // Preserve the original ID
          // Add to cache for future requests
          stationCache.set(id, station);
        }
      } else {
        // If location not found by name, try to find by station number
        const stationNumber = id.replace('station_', '');
        const stationIndex = parseInt(stationNumber) - 1;
        
        if (stationIndex >= 0 && stationIndex < delhiLocations.length) {
          const location = delhiLocations[stationIndex];
          console.log(`🌍 Found location by index for ${id}: ${location.name}`);
          station = await fetchRealAQIData(location.lat, location.lng, location.name);
          if (station) {
            station.id = id; // Preserve the original ID
            // Add to cache for future requests
            stationCache.set(id, station);
          }
        }
      }
    }
    
    if (!station) {
      console.log(`❌ Station ${id} not found after all attempts`);
      return res.status(404).json({
        success: false,
        message: 'Station not found'
      });
    }
    
    // Generate hourly data (simulated for now - in real app, you'd store historical data)
    const hourlyData = [];
    const baseAqi = station.aqi;
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(Date.now() - (i * 60 * 60 * 1000));
      const variation = (Math.random() - 0.5) * 40;
      const hourAqi = Math.max(0, Math.round(baseAqi + variation));
      
      hourlyData.push({
        timestamp: hour.toISOString(),
        aqi: hourAqi,
        pm25: Math.round(hourAqi * 0.7),
        pm10: Math.round(hourAqi * 0.8)
      });
    }
    
    // Pollutant breakdown
    const pollutantData = [
      { name: 'PM2.5', value: station.pm25 || 0, color: '#ef4444' },
      { name: 'PM10', value: station.pm10 || 0, color: '#f59e0b' },
      { name: 'NO2', value: station.no2 || 0, color: '#3b82f6' },
      { name: 'CO', value: station.co || 0, color: '#10b981' },
      { name: 'O3', value: station.o3 || 0, color: '#8b5cf6' },
      { name: 'SO2', value: station.so2 || 0, color: '#f97316' }
    ].filter(p => p.value > 0);
    
    res.json({
      success: true,
      data: {
        station: station,
        hourlyData: hourlyData,
        pollutantData: pollutantData,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('❌ Error fetching station details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch station details',
      error: error.message
    });
  }
});

// Alerts endpoint - Generate real-time alerts based on current AQI data
app.get('/api/v1/alerts', async (req, res) => {
  const { active = 'true' } = req.query;
  
  try {
    // Get current station data
    let stations = [];
    
    // Check if we have cached station data
    if (stationCache.size > 0) {
      stations = Array.from(stationCache.values());
      console.log(`📦 Using cached station data for alerts (${stations.length} stations)`);
    } else {
      // Fetch fresh station data if cache is empty
      console.log('🔄 Fetching fresh station data for alerts...');
      stations = await fetchAllStationsData();
    }
    
    if (!stations || stations.length === 0) {
      return res.json({
        success: true,
        data: { alerts: [] },
        count: 0
      });
    }
    
    const alerts = [];
    let alertId = 1;
    
    // Generate alerts based on current AQI levels
    stations.forEach(station => {
      const alerts_for_station = generateAlertsForStation(station, alertId);
      alerts.push(...alerts_for_station);
      alertId += alerts_for_station.length;
    });
    
    // Sort alerts by severity and creation time
    const sortedAlerts = alerts.sort((a, b) => {
      const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[b.severity] - severityOrder[a.severity];
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });
    
    // Filter active alerts if requested
    const filteredAlerts = active === 'true' 
      ? sortedAlerts.filter(alert => alert.is_active)
      : sortedAlerts;
    
    console.log(`🚨 Generated ${filteredAlerts.length} alerts (${active === 'true' ? 'active only' : 'all'})`);
    
    res.json({
      success: true,
      data: {
        alerts: filteredAlerts
      },
      count: filteredAlerts.length,
      generatedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error generating alerts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate alerts',
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🌍 WardWise Real API Server                             ║
║                                                            ║
║   Server: http://localhost:${PORT}                          ║
║   API: http://localhost:${PORT}/api/v1                       ║
║                                                            ║
║   🔑 WAQI API Key: ${WAQI_API_KEY ? '✅ Configured' : '❌ Missing'}                    ║
║   📍 Locations: ${delhiLocations.length} Delhi NCR spots                    ║
║                                                            ║
║   Real-time AQI: /api/v1/realtime/aqi                     ║
║   Station Details: /api/v1/realtime/station/:id           ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
  
  // Fetch initial data
  fetchAllStationsData().then(() => {
    console.log('🎯 Initial data fetch completed!');
  });
});

module.exports = app;