/**
 * Pollution Data Store - Production Ready
 * Zustand store for pollution data with persistent caching and validation
 */

import { create } from 'zustand';
import { apiService } from '../services/api';
import { subHours, subDays } from 'date-fns';

// Cache configuration
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
const PERSISTENT_CACHE_KEY = 'aqi_persistent_cache';
const PERSISTENT_CACHE_TTL = 30 * 1000; // 30 seconds for real-time data

// Persistent cache in localStorage
const persistentCache = {
  // Get data from localStorage
  get(key) {
    try {
      const stored = localStorage.getItem(PERSISTENT_CACHE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const now = Date.now();
        
        if (parsed[key] && parsed[key].data && parsed[key].timestamp) {
          const age = now - parsed[key].timestamp;
          if (age < PERSISTENT_CACHE_TTL) {
            return parsed[key].data;
          }
        }
      }
    } catch (err) {
      console.warn('Cache read error:', err);
    }
    return null;
  },
  
  // Save data to localStorage
  set(key, data) {
    try {
      const stored = localStorage.getItem(PERSISTENT_CACHE_KEY);
      const parsed = stored ? JSON.parse(stored) : {};
      
      parsed[key] = {
        data,
        timestamp: Date.now()
      };
      
      // Keep only last 5 entries
      const keys = Object.keys(parsed);
      if (keys.length > 5) {
        const oldestKey = keys.reduce((a, b) => 
          parsed[a].timestamp < parsed[b].timestamp ? a : b
        );
        delete parsed[oldestKey];
      }
      
      localStorage.setItem(PERSISTENT_CACHE_KEY, JSON.stringify(parsed));
    } catch (err) {
      console.warn('Cache write error:', err);
    }
  },
  
  // Clear all cached data
  clear() {
    try {
      localStorage.removeItem(PERSISTENT_CACHE_KEY);
    } catch (err) {
      console.warn('Cache clear error:', err);
    }
  }
};

// Validate station data
const validateStation = (station) => {
  return {
    id: station.id || 'unknown',
    location_name: station.location_name || station.name || 'Unknown Location',
    latitude: parseFloat(station.latitude || station.lat) || 0,
    longitude: parseFloat(station.longitude || station.lng || station.lon) || 0,
    aqi: parseInt(station.aqi) || 0,
    pm25: station.pm25 !== null && station.pm25 !== undefined ? parseFloat(station.pm25) : null,
    pm10: station.pm10 !== null && station.pm10 !== undefined ? parseFloat(station.pm10) : null,
    category: station.category || 'Unknown',
    color: station.color || '#808080',
    dominantPollutant: station.dominantPollutant || 'pm25',
    healthAdvisory: station.healthAdvisory || 'No data available',
    timestamp: station.timestamp || new Date().toISOString(),
    isStale: station.isStale || false,
    isSimulated: station.isSimulated || false
  };
};

export const usePollutionStore = create((set, get) => ({
  // State
  citySummary: null,
  wards: [],
  selectedWard: null,
  wardHistory: null,
  alerts: [],
  reports: [],
  topPolluted: [],
  cleanest: [],
  averages: [],
  realTimeData: [],
  isLoading: false,
  isLoadingRealTime: false,
  error: null,
  lastUpdated: null,
  lastSuccessfulFetch: null,
  isOffline: false,

  // Cache for storing data with timestamps
  cache: {},

  // Actions
  fetchCitySummary: async (force = false) => {
    const cacheKey = 'citySummary';
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.city.getSummary();
      const data = response.data.data;
      
      set((state) => ({
        citySummary: data,
        isLoading: false,
        lastUpdated: Date.now(),
        cache: {
          ...state.cache,
          [cacheKey]: { data, timestamp: Date.now() }
        }
      }));
      
      return data;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchWards: async (params = {}, force = false) => {
    const cacheKey = `wards_${JSON.stringify(params)}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.wards.getAll(params);
      const data = response.data.data;
      
      set((state) => ({
        wards: data.wards,
        isLoading: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data: data.wards, timestamp: Date.now() }
        }
      }));
      
      return data.wards;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchWardDetails: async (id, force = false) => {
    const cacheKey = `ward_${id}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.wards.getById(id);
      const data = response.data.data;
      
      set((state) => ({
        selectedWard: data,
        isLoading: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data, timestamp: Date.now() }
        }
      }));
      
      return data;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchWardHistory: async (id, days = 7, force = false) => {
    const cacheKey = `wardHistory_${id}_${days}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.wards.getHistory(id, days);
      const data = response.data.data;
      
      set((state) => ({
        wardHistory: data,
        isLoading: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data, timestamp: Date.now() }
        }
      }));
      
      return data;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchAlerts: async (params = {}, force = false) => {
    const cacheKey = `alerts_${JSON.stringify(params)}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.alerts.getAll(params);
      const data = response.data.data;
      
      set((state) => ({
        alerts: data.alerts,
        isLoading: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data: data.alerts, timestamp: Date.now() }
        }
      }));
      
      return data.alerts;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchAnalytics: async (params = {}, force = false) => {
    const cacheKey = `analytics_${JSON.stringify(params)}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.analytics.getAll(params);
      const data = response.data.data;
      
      set((state) => ({
        isLoading: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data, timestamp: Date.now() }
        }
      }));
      
      return data;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchReports: async (params = {}, force = false) => {
    const cacheKey = 'reports';
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await apiService.reports.getAll(params);
      const data = response.data.data;
      
      set((state) => ({
        reports: data.reports,
        isLoading: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data: data.reports, timestamp: Date.now() }
        }
      }));
      
      return data.reports;
    } catch (error) {
      set({ isLoading: false, error: error.message });
      throw error;
    }
  },

  fetchReportStatistics: async (force = false) => {
    const cacheKey = 'reportStatistics';
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await apiService.reports.getStatistics();
      const data = response.data.data;
      
      set((state) => ({
        cache: {
          ...state.cache,
          [cacheKey]: { data, timestamp: Date.now() }
        }
      }));
      
      return data;
    } catch (error) {
      throw error;
    }
  },

  fetchTopPolluted: async (limit = 5, force = false) => {
    const cacheKey = `topPolluted_${limit}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await apiService.city.getTopPolluted(limit);
      const data = response.data.data;
      
      set((state) => ({
        topPolluted: data.wards,
        cache: {
          ...state.cache,
          [cacheKey]: { data: data.wards, timestamp: Date.now() }
        }
      }));
      
      return data.wards;
    } catch (error) {
      throw error;
    }
  },

  fetchCleanest: async (limit = 5, force = false) => {
    const cacheKey = `cleanest_${limit}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await apiService.city.getCleanest(limit);
      const data = response.data.data;
      
      set((state) => ({
        cleanest: data.wards,
        cache: {
          ...state.cache,
          [cacheKey]: { data: data.wards, timestamp: Date.now() }
        }
      }));
      
      return data.wards;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Fetch real-time AQI data with persistent caching
   * This is the main entry point for real-time data
   */
  fetchRealTimeData: async (force = false) => {
    const cacheKey = 'realTimeData';
    const cached = get().cache[cacheKey];
    const persistentData = persistentCache.get(cacheKey);

    // Return persistent cache if available and not forcing refresh
    if (!force && persistentData && persistentData.length > 0) {
      set({ 
        realTimeData: persistentData.map(validateStation),
        lastSuccessfulFetch: Date.now()
      });
      return persistentData;
    }

    // Return in-memory cache if valid
    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      set({ 
        realTimeData: cached.data,
        lastSuccessfulFetch: cached.timestamp
      });
      return cached.data;
    }

    set({ isLoadingRealTime: true, error: null, isOffline: false });
    
    try {
      const response = await apiService.realtime.getAqi();
      const result = response.data;
      
      if (!result.success) {
        throw new Error('Failed to fetch real-time data');
      }
      
      const data = (result.data || []).map(validateStation);
      
      // Save to both caches
      set((state) => ({
        realTimeData: data,
        isLoadingRealTime: false,
        lastUpdated: Date.now(),
        lastSuccessfulFetch: Date.now(),
        isOffline: false,
        cache: {
          ...state.cache,
          [cacheKey]: { data, timestamp: Date.now() }
        }
      }));
      
      persistentCache.set(cacheKey, data);
      
      return data;
    } catch (error) {
      console.error('Real-time fetch error:', error);
      
      // Try persistent cache on error
      if (persistentData && persistentData.length > 0) {
        set((state) => ({
          realTimeData: persistentData.map(validateStation),
          isLoadingRealTime: false,
          error: 'Using cached data. ' + error.message,
          isOffline: true
        }));
        return persistentData;
      }
      
      // Try in-memory cache on error
      if (cached && cached.data.length > 0) {
        set((state) => ({
          realTimeData: cached.data,
          isLoadingRealTime: false,
          error: 'Using cached data. ' + error.message,
          isOffline: true
        }));
        return cached.data;
      }
      
      set({ isLoadingRealTime: false, error: error.message, isOffline: true });
      throw error;
    }
  },

  fetchAverages: async (period = '24h', force = false) => {
    const cacheKey = `averages_${period}`;
    const cached = get().cache[cacheKey];

    if (!force && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await apiService.city.getAverages(period);
      const data = response.data.data;
      
      set((state) => ({
        averages: data.averages,
        cache: {
          ...state.cache,
          [cacheKey]: { data: data.averages, timestamp: Date.now() }
        }
      }));
      
      return data.averages;
    } catch (error) {
      throw error;
    }
  },

  // Clear all caches
  clearCache: () => {
    set({ cache: {} });
    persistentCache.clear();
  },

  // Clear error
  clearError: () => set({ error: null }),
  
  // Set offline mode
  setOffline: (isOffline) => set({ isOffline }),
  
  // Get data freshness status
  getDataFreshness: () => {
    const lastFetch = get().lastSuccessfulFetch;
    if (!lastFetch) return 'never';
    
    const age = Date.now() - lastFetch;
    if (age < 30000) return 'fresh';
    if (age < 60000) return 'recent';
    return 'stale';
  }
}));

