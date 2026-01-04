/**
 * Simple Server for Real-Time AQI Map
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 5000;

// For Node.js versions < 18, you might need to install node-fetch
const fetch = globalThis.fetch || require('node-fetch');

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Serve static files from frontend build
app.use(express.static(path.join(__dirname, 'frontend/dist')));

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString()
  });
});

// Get AQI category
const getAQICategory = (aqi) => {
  if (aqi <= 50) return { category: 'Good', color: '#22c55e', healthAdvisory: 'Air quality is satisfactory' };
  if (aqi <= 100) return { category: 'Satisfactory', color: '#84cc16', healthAdvisory: 'Minor discomfort to sensitive groups' };
  if (aqi <= 200) return { category: 'Moderate', color: '#eab308', healthAdvisory: 'Sensitive groups should reduce outdoor activity' };
  if (aqi <= 300) return { category: 'Poor', color: '#f97316', healthAdvisory: 'Avoid outdoor exercise' };
  if (aqi <= 400) return { category: 'Very Poor', color: '#ef4444', healthAdvisory: 'Stay indoors, use air purifiers' };
  return { category: 'Severe', color: '#7c3aed', healthAdvisory: 'Emergency conditions, avoid all outdoor activity' };
};

// Real-time AQI endpoint - Get MAXIMUM available stations using multiple methods
app.get('/api/v1/realtime/aqi', async (req, res) => {
  try {
    const apiKey = process.env.WAQI_API_KEY || '16f6850880bb15bcace8da77dcbf9ebac05f4a09';
    
    console.log('🔍 Fetching MAXIMUM available stations using multiple search methods...');
    
    const allStations = new Map(); // Use Map to avoid duplicates by UID
    
    // Method 1: Geographic bounds search (largest possible area)
    console.log('📍 Method 1: Geographic bounds search...');
    try {
      const boundsResponse = await fetch(`https://api.waqi.info/map/bounds/?latlng=25.0,74.0,32.0,81.0&token=${apiKey}`);
      const boundsData = await boundsResponse.json();
      
      if (boundsData.status === 'ok' && boundsData.data) {
        console.log(`📍 Geographic search found: ${boundsData.data.length} stations`);
        boundsData.data.forEach(station => {
          if (station.uid && station.aqi && station.aqi !== '-' && !isNaN(parseInt(station.aqi))) {
            allStations.set(station.uid, station);
          }
        });
      }
    } catch (error) {
      console.log(`⚠️ Geographic search failed: ${error.message}`);
    }
    
    // Method 2: Search by keywords
    console.log('🔍 Method 2: Keyword searches...');
    const keywords = ['delhi', 'new delhi', 'gurgaon', 'noida', 'ghaziabad', 'faridabad', 'greater noida'];
    
    for (const keyword of keywords) {
      try {
        const searchResponse = await fetch(`https://api.waqi.info/search/?keyword=${encodeURIComponent(keyword)}&token=${apiKey}`);
        const searchData = await searchResponse.json();
        
        if (searchData.status === 'ok' && searchData.data) {
          console.log(`🔍 Keyword "${keyword}" found: ${searchData.data.length} stations`);
          searchData.data.forEach(station => {
            if (station.uid && station.aqi && station.aqi !== '-' && !isNaN(parseInt(station.aqi))) {
              allStations.set(station.uid, station);
            }
          });
        }
        
        // Small delay between searches
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.log(`⚠️ Keyword search for "${keyword}" failed: ${error.message}`);
      }
    }
    
    // Method 3: Try specific city feeds that might have more stations
    console.log('🏙️ Method 3: City-specific feeds...');
    const cityFeeds = ['delhi', 'new-delhi', 'gurgaon', 'gurugram', 'noida', 'greater-noida', 'ghaziabad', 'faridabad'];
    
    for (const city of cityFeeds) {
      try {
        const cityResponse = await fetch(`https://api.waqi.info/feed/${city}/?token=${apiKey}`);
        const cityData = await cityResponse.json();
        
        if (cityData.status === 'ok' && cityData.data && cityData.data.aqi) {
          console.log(`🏙️ City "${city}" found station with AQI: ${cityData.data.aqi}`);
          // Create a synthetic station entry for city feeds
          const syntheticStation = {
            uid: `city_${city}`,
            aqi: cityData.data.aqi.toString(),
            lat: cityData.data.city?.geo?.[0] || 28.6139,
            lon: cityData.data.city?.geo?.[1] || 77.2090,
            station: {
              name: cityData.data.city?.name || city
            }
          };
          allStations.set(syntheticStation.uid, syntheticStation);
        }
        
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.log(`⚠️ City feed for "${city}" failed: ${error.message}`);
      }
    }
    
    console.log(`🎯 Total unique stations found: ${allStations.size}`);
    
    const aqiData = [];
    let processedCount = 0;
    const stationArray = Array.from(allStations.values());
    
    // Process each unique station with detailed data
    for (const station of stationArray) {
      try {
        processedCount++;
        
        const aqi = parseInt(station.aqi);
        
        console.log(`🔄 Processing station ${processedCount}/${stationArray.length}: ${station.station?.name || station.uid}`);
        
        let stationData = {
          id: `station_${station.uid}`,
          uid: station.uid,
          name: station.station?.name || `Station ${station.uid}`,
          lat: station.lat,
          lng: station.lon,
          aqi: aqi,
          pm25: 'N/A',
          pm10: 'N/A',
          no2: 'N/A',
          co: 'N/A',
          o3: 'N/A',
          so2: 'N/A',
          updated: new Date().toISOString(),
          city: station.station?.name || `Station ${station.uid}`,
          dominantPollutant: 'PM2.5',
          source: 'WAQI API'
        };
        
        // Get detailed data for each station (skip city feeds as they're already detailed)
        if (!station.uid.toString().startsWith('city_')) {
          try {
            const detailResponse = await fetch(`https://api.waqi.info/feed/@${station.uid}/?token=${apiKey}`);
            const detailData = await detailResponse.json();
            
            if (detailData.status === 'ok' && detailData.data) {
              stationData = {
                ...stationData,
                pm25: detailData.data.iaqi?.pm25?.v || 'N/A',
                pm10: detailData.data.iaqi?.pm10?.v || 'N/A',
                no2: detailData.data.iaqi?.no2?.v || 'N/A',
                co: detailData.data.iaqi?.co?.v || 'N/A',
                o3: detailData.data.iaqi?.o3?.v || 'N/A',
                so2: detailData.data.iaqi?.so2?.v || 'N/A',
                updated: detailData.data.time?.s || new Date().toISOString(),
                dominantPollutant: detailData.data.dominantpol || 'PM2.5',
                city: detailData.data.city?.name || stationData.name
              };
            }
          } catch (detailError) {
            console.log(`⚠️ Failed to get details for ${station.uid}: ${detailError.message}`);
          }
        }
        
        aqiData.push(stationData);
        
        console.log(`✅ Station ${aqiData.length}: ${stationData.name} - AQI ${stationData.aqi} (PM2.5: ${stationData.pm25}, PM10: ${stationData.pm10})`);
        
        // Small delay to respect API rate limits
        await new Promise(resolve => setTimeout(resolve, 30));
        
      } catch (error) {
        console.log(`⚠️ Failed to process station ${station.uid}: ${error.message}`);
      }
    }

    // Add AQI categories and colors to all stations
    const enrichedData = aqiData.map(station => {
      const { category, color, healthAdvisory } = getAQICategory(station.aqi);
      return {
        ...station,
        category,
        color,
        healthAdvisory
      };
    });

    // Sort by AQI (highest first) for better visualization
    enrichedData.sort((a, b) => b.aqi - a.aqi);

    console.log(`🎉 MAXIMUM COVERAGE ACHIEVED!`);
    console.log(`📊 Total stations processed: ${processedCount}`);
    console.log(`✅ Valid stations returned: ${enrichedData.length}`);
    console.log(`📈 AQI Range: ${Math.min(...enrichedData.map(s => s.aqi))} - ${Math.max(...enrichedData.map(s => s.aqi))}`);
    
    // Count Delhi-specific stations
    const delhiStations = enrichedData.filter(s => s.name.toLowerCase().includes('delhi')).length;
    console.log(`🏛️ Delhi-specific stations: ${delhiStations}`);

    res.json({
      success: true,
      data: {
        stations: enrichedData,
        totalProcessed: processedCount,
        validStations: enrichedData.length,
        delhiStations: delhiStations,
        lastUpdated: new Date().toISOString(),
        source: 'WAQI API - Maximum Coverage (Geographic + Keyword + City Searches)',
        coverage: 'Extended North India Region (25.0-32.0°N, 74.0-81.0°E)',
        methods: ['Geographic Bounds', 'Keyword Search', 'City Feeds']
      }
    });
  } catch (error) {
    console.error('❌ Error fetching maximum AQI coverage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch maximum AQI coverage',
      error: error.message
    });
  }
});

// SPA fallback - only for non-API routes
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/dist/index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🗺️  Real-Time AQI Map Server                           ║
║                                                            ║
║   Server running at: http://localhost:${PORT}                ║
║   API Endpoint: http://localhost:${PORT}/api/v1/realtime/aqi ║
║                                                            ║
║   Frontend: http://localhost:5173                         ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;