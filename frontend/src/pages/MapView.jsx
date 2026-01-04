/**
 * MapView Component - ULTRA ROBUST VERSION
 * Always shows data - even if backend fails
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { MapIcon, RefreshCw, AlertTriangle, Clock, Wifi, WifiOff } from 'lucide-react';
import StationSidebar from '../components/StationSidebar';
import StationDetailModal from '../components/StationDetailModal';

// Delhi wards fallback data (embedded in frontend as last resort)
const FALLBACK_DELHI_WARDS = [
  { id: 'delhi_001', name: 'Karol Bagh', lat: 28.6518, lon: 77.1905 },
  { id: 'delhi_002', name: 'Connaught Place', lat: 28.6355, lon: 77.2211 },
  { id: 'delhi_003', name: 'Lajpat Nagar', lat: 28.5678, lon: 77.2434 },
  { id: 'delhi_004', name: 'Saket', lat: 28.5244, lon: 77.1855 },
  { id: 'delhi_005', name: 'Rohini', lat: 28.7401, lon: 77.0764 },
  { id: 'delhi_006', name: 'Dwarka', lat: 28.5822, lon: 77.0489 },
  { id: 'delhi_007', name: 'Pitampura', lat: 28.7011, lon: 77.1306 },
  { id: 'delhi_008', name: 'Janakpuri', lat: 28.6212, lon: 77.0912 },
  { id: 'delhi_009', name: 'Rajouri Garden', lat: 28.6423, lon: 77.1193 },
  { id: 'delhi_010', name: 'Paharganj', lat: 28.6421, lon: 77.2156 },
  { id: 'delhi_011', name: 'Chandni Chowk', lat: 28.6500, lon: 77.2300 },
  { id: 'delhi_012', name: 'Vasant Kunj', lat: 28.4735, lon: 77.1634 },
  { id: 'delhi_013', name: 'Mayur Vihar', lat: 28.6218, lon: 77.2912 },
  { id: 'delhi_014', name: 'Anand Vihar', lat: 28.6471, lon: 77.3150 },
  { id: 'delhi_015', name: 'Ashok Vihar', lat: 28.6918, lon: 77.1762 },
  { id: 'delhi_016', name: 'Model Town', lat: 28.7261, lon: 77.1908 },
  { id: 'delhi_017', name: 'Civil Lines', lat: 28.6791, lon: 77.2211 },
  { id: 'delhi_018', name: 'Narela', lat: 28.8411, lon: 77.0878 },
  { id: 'delhi_019', name: 'Saraswati Vihar', lat: 28.7067, lon: 77.1111 },
  { id: 'delhi_020', name: 'Najafgarh', lat: 28.6096, lon: 76.9756 }
];

const REFRESH_INTERVAL = 10000;
const BACKEND_URL = 'http://localhost:5000';

const MapView = () => {
  // Refs
  const mapRef = useRef(null);
  const leafletMapRef = useRef(null);
  const markersRef = useRef([]);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef(null);
  const mapReadyRef = useRef(false);
  const countdownRef = useRef(null);
  const lastRefreshTimeRef = useRef(Date.now());

  // State
  const [realTimeData, setRealTimeData] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isLoadingRealTime, setIsLoadingRealTime] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL / 1000);
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(true);
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [useFallback, setUseFallback] = useState(false);

  // Mount tracking
  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // Initialize
  useEffect(() => {
    loadFallbackData();
    initializeMap();
  }, []);

  // Setup auto-refresh and markers
  useEffect(() => {
    if (mapReady && realTimeData.length > 0) {
      requestAnimationFrame(() => addMarkers(realTimeData));
    }
  }, [mapReady, realTimeData]);

  // Countdown timer
  useEffect(() => {
    if (isAutoRefreshing) {
      countdownRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - lastRefreshTimeRef.current) / 1000);
        const remaining = Math.max(0, (REFRESH_INTERVAL / 1000) - elapsed);
        if (isMountedRef.current) setCountdown(remaining);
        
        if (remaining === 0 && !isLoadingRealTime) {
          fetchData(0);
          lastRefreshTimeRef.current = Date.now();
          setCountdown(REFRESH_INTERVAL / 1000);
        }
      }, 1000);
    }
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, [isAutoRefreshing, isLoadingRealTime]);

  // Dark mode
  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          updateMapTiles();
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [mapReady]);

  /**
   * Load fallback data immediately
   */
  const loadFallbackData = useCallback(() => {
    const stations = FALLBACK_DELHI_WARDS.map(ward => {
      const seed = Math.abs(ward.lat * ward.lon * 10000) % 1000;
      const aqi = 100 + (seed % 200);
      const category = getCategory(aqi);
      return {
        ...ward,
        aqi,
        pm25: Math.round(aqi * 0.6),
        pm10: Math.round(aqi * 0.8),
        category,
        color: getColor(category),
        dominantPollutant: 'pm25',
        healthAdvisory: getHealthAdvisory(category),
        timestamp: new Date().toISOString(),
        source: 'fallback',
        isSimulated: true
      };
    });
    
    if (isMountedRef.current) {
      setRealTimeData(stations);
      setUseFallback(true);
    }
  }, []);

  /**
   * Fetch data from backend
   */
  const fetchData = useCallback(async (retryAttempt = 0) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    abortControllerRef.current = new AbortController();
    setIsLoadingRealTime(true);
    setError(null);

    try {
      console.log(`🔄 Fetching AQI data... (attempt ${retryAttempt + 1})`);
      
      const controller = abortControllerRef.current;
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      
      const response = await fetch(`${BACKEND_URL}/api/v1/realtime/aqi`, {
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.data && Array.isArray(data.data) && data.data.length > 0) {
        console.log(`✅ Loaded ${data.data.length} stations from backend`);
        
        if (isMountedRef.current) {
          setRealTimeData(data.data);
          setIsBackendOnline(true);
          setUseFallback(false);
          setRetryCount(0);
          lastRefreshTimeRef.current = Date.now();
          setCountdown(REFRESH_INTERVAL / 1000);
        }
      } else {
        throw new Error('No data in response');
      }

      fetchAlerts();

    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Request aborted');
        return;
      }
      
      console.error('❌ Fetch error:', err.message);
      setIsBackendOnline(false);
      
      // Retry logic
      if (retryAttempt < 2) {
        const delay = Math.pow(2, retryAttempt) * 1000;
        console.log(`🔄 Retrying in ${delay}ms...`);
        setTimeout(() => {
          if (isMountedRef.current) {
            fetchData(retryAttempt + 1);
          }
        }, delay);
        return;
      }
      
      // Use fallback data after max retries
      if (realTimeData.length === 0) {
        console.log('📦 Using fallback data');
        loadFallbackData();
        setError('Backend unavailable - showing stored data');
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoadingRealTime(false);
      }
    }
  }, [realTimeData.length, loadFallbackData]);

  /**
   * Fetch alerts
   */
  const fetchAlerts = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/alerts?active=true`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data && isMountedRef.current) {
          setAlerts(data.data || []);
        }
      }
    } catch (err) {
      console.warn('Alerts fetch failed:', err.message);
    }
  }, []);

  /**
   * Initialize map
   */
  const initializeMap = useCallback(async () => {
    try {
      console.log('🗺️ Initializing map...');

      if (!document.querySelector('link[href*="leaflet"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      if (!window.L) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      await new Promise(resolve => setTimeout(resolve, 100));

      if (!isMountedRef.current || !mapRef.current || leafletMapRef.current) return;

      leafletMapRef.current = window.L.map(mapRef.current, {
        center: [28.6139, 77.2090],
        zoom: 11,
        zoomControl: true,
        preferCanvas: true
      });

      const isDarkMode = document.documentElement.classList.contains('dark');
      const tileUrl = isDarkMode 
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      
      const attribution = isDarkMode
        ? '© OpenStreetMap contributors © CARTO'
        : '© OpenStreetMap contributors';

      window.L.tileLayer(tileUrl, { attribution, maxZoom: 19 }).addTo(leafletMapRef.current);
      mapReadyRef.current = true;
      setMapReady(true);
      console.log('✅ Map initialized');

      // Fetch initial data
      fetchData(0);

    } catch (err) {
      console.error('Map init failed:', err);
      setError('Failed to initialize map');
    }
  }, [fetchData]);

  /**
   * Update tiles for dark mode
   */
  const updateMapTiles = useCallback(() => {
    if (leafletMapRef.current && window.L) {
      leafletMapRef.current.eachLayer((layer) => {
        if (layer instanceof window.L.TileLayer) {
          leafletMapRef.current.removeLayer(layer);
        }
      });

      const isDarkMode = document.documentElement.classList.contains('dark');
      const tileUrl = isDarkMode 
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      
      const attribution = isDarkMode
        ? '© OpenStreetMap contributors © CARTO'
        : '© OpenStreetMap contributors';

      window.L.tileLayer(tileUrl, { attribution }).addTo(leafletMapRef.current);
    }
  }, []);

  /**
   * Add markers
   */
  const addMarkers = useCallback((stations) => {
    if (!leafletMapRef.current || !window.L) return;

    // Clear existing
    markersRef.current.forEach(marker => {
      try {
        if (leafletMapRef.current) leafletMapRef.current.removeLayer(marker);
      } catch (err) {}
    });
    markersRef.current = [];

    const validStations = stations.filter(s => {
      const lat = s.latitude || s.lat;
      const lng = s.longitude || s.lng || s.lon;
      const aqi = s.aqi;
      return lat !== undefined && lng !== undefined && !isNaN(parseFloat(lat)) && 
             !isNaN(parseFloat(lng)) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 &&
             aqi !== undefined && !isNaN(parseFloat(aqi));
    });

    console.log(`📍 Adding ${validStations.length} markers`);

    validStations.forEach((station, index) => {
      const lat = parseFloat(station.latitude || station.lat);
      const lng = parseFloat(station.longitude || station.lng || station.lon);
      const aqi = parseInt(station.aqi);
      const name = station.location_name || station.name || `Station ${index + 1}`;
      const color = getAQIColor(aqi);
      
      const markerHtml = `
        <div style="background: ${color}; color: white; padding: 4px 8px; border-radius: 4px; 
                    font-weight: bold; font-size: 12px; text-align: center; min-width: 30px;
                    border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${aqi}</div>
      `;

      const icon = window.L.divIcon({
        html: markerHtml,
        className: 'aqi-marker',
        iconSize: [35, 25],
        iconAnchor: [17, 25]
      });

      try {
        const marker = window.L.marker([lat, lng], { icon }).addTo(leafletMapRef.current);
        
        marker.on('click', () => {
          if (isMountedRef.current) {
            setSelectedStation(station);
            setModalOpen(true);
          }
        });

        marker.bindPopup(`
          <div style="font-family: Arial, sans-serif;">
            <h3 style="margin: 0 0 8px 0;">${name}</h3>
            <div><strong>AQI:</strong> <span style="color: ${color};">${aqi}</span></div>
            <div><strong>PM2.5:</strong> ${station.pm25 || 'N/A'}</div>
            <div><strong>PM10:</strong> ${station.pm10 || 'N/A'}</div>
            <div><strong>Category:</strong> ${getAQICategory(aqi)}</div>
            <div><strong>Updated:</strong> ${new Date(station.timestamp).toLocaleTimeString()}</div>
            ${station.source === 'fallback' || station.isSimulated ? '<div><em>(Offline mode)</em></div>' : ''}
            <div style="margin-top: 8px;">
              <button onclick="window.showStationDetails('${station.id}')" 
                      style="background: #3b82f6; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">
                View Details
              </button>
            </div>
          </div>
        `, { maxWidth: 300 });

        markersRef.current.push(marker);
      } catch (err) {
        console.warn(`Error adding marker:`, err);
      }
    });

    // Fit bounds
    if (markersRef.current.length > 0 && validStations.length > 1) {
      try {
        const group = window.L.featureGroup(markersRef.current);
        leafletMapRef.current.fitBounds(group.getBounds().pad(0.1));
      } catch (err) {}
    }
  }, []);

  // Helper functions
  const getAQIColor = (aqi) => {
    if (aqi <= 50) return '#22c55e';
    if (aqi <= 100) return '#84cc16';
    if (aqi <= 200) return '#f59e0b';
    if (aqi <= 300) return '#ef4444';
    if (aqi <= 400) return '#dc2626';
    return '#7c3aed';
  };

  const getAQICategory = (aqi) => {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Satisfactory';
    if (aqi <= 200) return 'Moderate';
    if (aqi <= 300) return 'Poor';
    if (aqi <= 400) return 'Very Poor';
    return 'Severe';
  };

  const getCategory = getAQICategory;
  const getColor = (cat) => ({ 'Good': '#22c55e', 'Satisfactory': '#84cc16', 'Moderate': '#f59e0b', 'Poor': '#ef4444', 'Very Poor': '#dc2626', 'Severe': '#7c3aed' }[cat] || '#808080');
  const getHealthAdvisory = (cat) => ({ 'Good': 'Air quality is satisfactory. Enjoy outdoor activities!', 'Satisfactory': 'Air quality is acceptable.', 'Moderate': 'Sensitive groups should reduce outdoor exertion.', 'Poor': 'Avoid outdoor exercise.', 'Very Poor': 'Stay indoors with windows closed.', 'Severe': 'Emergency conditions.' }[cat] || 'No data');

  const handleRefresh = useCallback(() => {
    fetchData(0);
    lastRefreshTimeRef.current = Date.now();
  }, [fetchData]);

  const handleStationClick = useCallback((station) => {
    setSelectedStation(station);
    setModalOpen(true);
    if (leafletMapRef.current && station.latitude && station.longitude) {
      leafletMapRef.current.setView([station.latitude, station.longitude], 14);
    }
  }, []);

  const toggleAutoRefresh = useCallback(() => {
    setIsAutoRefreshing(prev => !prev);
    if (isMountedRef.current) {
      setCountdown(REFRESH_INTERVAL / 1000);
    }
  }, []);

  // Expose station details globally
  useEffect(() => {
    window.showStationDetails = (stationId) => {
      const station = realTimeData.find(s => s.id === stationId);
      if (station) handleStationClick(station);
    };
    return () => { delete window.showStationDetails; };
  }, [realTimeData, handleStationClick]);

  const stationCount = useMemo(() => realTimeData.length, [realTimeData]);
  const alertCount = useMemo(() => alerts.length, [alerts]);

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className={`bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 transition-all ${modalOpen ? 'blur-sm' : ''}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MapIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Real-Time AQI Map</h1>
            <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-sm rounded-full">
              {stationCount} stations
            </span>
            {isBackendOnline ? (
              <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-sm rounded-full flex items-center space-x-1">
                <Wifi className="w-3 h-3" />
                <span>Live</span>
              </span>
            ) : (
              <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 text-sm rounded-full flex items-center space-x-1">
                <WifiOff className="w-3 h-3" />
                <span>Offline</span>
              </span>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <div className={`flex items-center space-x-2 px-3 py-1 rounded-lg text-sm ${isAutoRefreshing ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-600'}`}>
              <Clock className="w-4 h-4" />
              <span>Refresh</span>
              <span className="font-mono font-bold">{countdown}s</span>
            </div>
            <button onClick={toggleAutoRefresh} className={`px-3 py-1 rounded-lg text-sm ${isAutoRefreshing ? 'bg-green-500 text-white' : 'bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300'}`}>
              {isAutoRefreshing ? '⏸ Pause' : '▶ Resume'}
            </button>
            <button onClick={handleRefresh} disabled={isLoadingRealTime} className={`flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg ${isLoadingRealTime ? 'opacity-50' : ''}`}>
              <RefreshCw className={`w-4 h-4 ${isLoadingRealTime ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-4">
          <div className="flex">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            <div className="ml-3">
              <p className="text-sm text-yellow-700 dark:text-yellow-300">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 relative flex">
        <div className={`flex-1 relative mr-96 ${modalOpen ? 'blur-sm' : ''}`}>
          <div ref={mapRef} className="w-full h-full bg-gray-100 dark:bg-gray-800" />
          
          {/* Loading */}
          {isLoadingRealTime && realTimeData.length === 0 && (
            <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
                <div className="flex items-center space-x-3">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
                  <span className="font-medium">Loading real-time data...</span>
                </div>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="absolute bottom-4 left-4 bg-white dark:bg-gray-800 rounded-lg shadow p-4 z-10">
            <h3 className="text-sm font-semibold mb-3">AQI Legend</h3>
            {[
              { label: 'Good', color: '#22c55e', range: '0-50' },
              { label: 'Moderate', color: '#f59e0b', range: '101-200' },
              { label: 'Poor', color: '#ef4444', range: '201-300' },
              { label: 'Severe', color: '#7c3aed', range: '401+' }
            ].map(cat => (
              <div key={cat.label} className="flex items-center space-x-2 text-xs">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: cat.color }} />
                <span>{cat.label}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="absolute top-4 left-4 bg-white dark:bg-gray-800 rounded-lg shadow p-4 z-10">
            <h3 className="text-sm font-semibold mb-2">Stats</h3>
            <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
              <div>Stations: {stationCount}</div>
              <div>Alerts: {alertCount}</div>
              <div>Backend: {isBackendOnline ? '✅' : '❌'}</div>
              <div>Mode: {useFallback ? 'Fallback' : 'Live'}</div>
              <div>Next: {countdown}s</div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className={modalOpen ? 'blur-sm' : ''}>
          <StationSidebar stations={realTimeData} onStationClick={handleStationClick} selectedStation={selectedStation} />
        </div>
      </div>

      {/* Modal */}
      <StationDetailModal station={selectedStation} isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};

export default MapView;

