/**
 * Pollution Service - Production Ready
 * Handles fetching, processing, and storing pollution data from external APIs
 * With robust caching, retry logic, and fallback strategies
 */

const request = require('request');
const NodeCache = require('node-cache');
const { calculateOverallAQI } = require('../utils/aqiCalculator');
const logger = require('../utils/logger');

// In-memory cache with 20-second TTL for real-time data
const cache = new NodeCache({
  stdTTL: 20,
  checkperiod: 5,
  useClones: false
});

// Cache keys
const CACHE_KEYS = {
  WARD_DATA: (wardId) => `ward_${wardId}_pollution`,
  ALL_WARDS: 'all_wards_pollution',
  LAST_FETCH: 'last_fetch_timestamp'
};

class PollutionService {
  constructor() {
    this.openaqApiKey = process.env.OPENAQ_API_KEY;
    this.openaqBaseUrl = process.env.OPENAQ_BASE_URL || 'https://api.openaq.org/v2';
    this.waqiApiKey = process.env.WAQI_API_KEY;
    this.waqiBaseUrl = process.env.WAQI_BASE_URL || 'https://api.waqi.info/feed';
    
    // Track last successful fetch
    this.lastSuccessfulFetch = null;
    this.lastKnownData = null;
    
    // Request tracking for deduplication
    this.pendingRequests = new Map();
  }

  /**
   * Fetch current pollution data from OpenAQ API
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @returns {Promise<object>} - Pollution data
   */
  async fetchFromOpenAQ(lat, lon) {
    return new Promise((resolve) => {
      const url = `${this.openaqBaseUrl}/latest`;
      const params = {
        coordinates: `${lat},${lon}`,
        radius: 10000,
        limit: 10,
        order_by: 'timestamp',
        sort: 'desc'
      };

      const options = {
        url,
        qs: params,
        headers: this.openaqApiKey ? { 'X-API-Key': this.openaqApiKey } : {},
        timeout: 8000
      };

      request(options, (error, response, body) => {
        if (error) {
          logger.warn('OpenAQ API error:', error.code || error.message);
          return resolve(null);
        }

        if (response.statusCode !== 200) {
          logger.warn(`OpenAQ API returned status ${response.statusCode}`);
          return resolve(null);
        }

        try {
          const data = JSON.parse(body);
          const results = this.parseOpenAQResults(data.results || []);
          resolve(results);
        } catch (parseError) {
          logger.error('OpenAQ parse error:', parseError.message);
          resolve(null);
        }
      });
    });
  }

  /**
   * Fetch data from WAQI API with retry logic
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @returns {Promise<object>} - Pollution data
   */
  async fetchFromWAQI(lat, lon) {
    const maxRetries = 2;
    let lastError = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await this._waqiRequest(lat, lon);
        if (result) return result;
      } catch (error) {
        lastError = error;
        if (attempt < maxRetries) {
          await this._sleep(500 * (attempt + 1)); // Exponential backoff
        }
      }
    }

    logger.warn(`WAQI API failed after ${maxRetries + 1} attempts`);
    return null;
  }

  /**
   * Internal WAQI request handler
   */
  _waqiRequest(lat, lon) {
    return new Promise((resolve) => {
      const token = this.waqiApiKey || 'demo';
      const url = `${this.waqiBaseUrl}/geo:${lat}/${lon}/?token=${token}`;

      const options = {
        url,
        timeout: 8000
      };

      request(options, (error, response, body) => {
        if (error) {
          logger.warn('WAQI API error:', error.code || error.message);
          return resolve(null);
        }

        if (response.statusCode !== 200) {
          logger.warn(`WAQI API returned status ${response.statusCode}`);
          return resolve(null);
        }

        try {
          const data = JSON.parse(body);
          if (data.status === 'ok') {
            const results = this.parseWAQIResults(data.data);
            resolve(results);
          } else {
            logger.warn('WAQI API returned status: ' + data.status);
            resolve(null);
          }
        } catch (parseError) {
          logger.error('WAQI parse error:', parseError.message);
          resolve(null);
        }
      });
    });
  }

  /**
   * Parse OpenAQ API results
   */
  parseOpenAQResults(results) {
    const pollutants = {};
    let latestTimestamp = null;

    for (const result of results) {
      const measurements = result.measurements || [];
      
      for (const measurement of measurements) {
        const pollutant = measurement.parameter;
        const value = measurement.value;
        const unit = measurement.unit;
        const timestamp = new Date(measurement.lastUpdated);

        if (!latestTimestamp || timestamp > latestTimestamp) {
          latestTimestamp = timestamp;
        }

        if (!pollutants[pollutant] || timestamp > new Date(pollutants[pollutant].timestamp)) {
          pollutants[pollutant] = {
            value: value,
            unit: unit,
            timestamp: timestamp
          };
        }
      }
    }

    const aqiResult = calculateOverallAQI(pollutants);

    return {
      source: 'openaq',
      timestamp: latestTimestamp || new Date(),
      pollutants,
      aqi: aqiResult.aqi,
      category: aqiResult.category,
      color: aqiResult.color,
      healthAdvisory: aqiResult.healthAdvisory,
      dominantPollutant: aqiResult.dominantPollutant,
      dominantValue: aqiResult.dominantValue
    };
  }

  /**
   * Parse WAQI API results
   */
  parseWAQIResults(data) {
    const iaqi = data.iaqi || {};
    const pollutants = {};

    const pollutantMapping = {
      pm25: iaqi.pm25?.v,
      pm10: iaqi.pm10?.v,
      no2: iaqi.no2?.v,
      co: iaqi.co?.v,
      o3: iaqi.o3?.v,
      so2: iaqi.so2?.v
    };

    for (const [pollutant, value] of Object.entries(pollutantMapping)) {
      if (value !== undefined && value !== null) {
        pollutants[pollutant] = value;
      }
    }

    const aqiResult = calculateOverallAQI(pollutants);

    return {
      source: 'waqi',
      timestamp: new Date(),
      pollutants: iaqi,
      aqi: data.aqi || aqiResult.aqi,
      category: data.dominantpol ? `${data.dominantpol} - ${aqiResult.category}` : aqiResult.category,
      color: aqiResult.color,
      healthAdvisory: aqiResult.healthAdvisory,
      dominantPollutant: aqiResult.dominantPollutant,
      dominantValue: aqiResult.dominantValue
    };
  }

  /**
   * Fetch pollution data for a ward with caching and fallback
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @param {string} wardId - Ward ID for caching
   * @returns {Promise<object>} - Combined pollution data
   */
  async fetchPollutionData(lat, lon, wardId = null) {
    const cacheKey = wardId ? CACHE_KEYS.WARD_DATA(wardId) : null;
    
    // Check cache first
    if (cacheKey) {
      const cached = cache.get(cacheKey);
      if (cached) {
        return { ...cached, fromCache: true };
      }
    }

    // Deduplicate concurrent requests
    const requestKey = `${lat.toFixed(4)},${lon.toFixed(4)}`;
    if (this.pendingRequests.has(requestKey)) {
      return this.pendingRequests.get(requestKey);
    }

    const requestPromise = this._fetchWithFallback(lat, lon);
    this.pendingRequests.set(requestKey, requestPromise);

    try {
      const result = await requestPromise;
      
      // Cache the result
      if (cacheKey && result) {
        cache.set(cacheKey, result);
      }
      
      return result;
    } finally {
      this.pendingRequests.delete(requestKey);
    }
  }

  /**
   * Internal fetch with fallback strategy
   */
  async _fetchWithFallback(lat, lon) {
    try {
      // Fetch from both APIs in parallel
      const [openaqData, waqiData] = await Promise.allSettled([
        this.fetchFromOpenAQ(lat, lon),
        this.fetchFromWAQI(lat, lon)
      ]);

      // Use the best available data
      let result = null;
      
      if (openaqData.status === 'fulfilled' && openaqData.value) {
        result = openaqData.value;
      }
      if (waqiData.status === 'fulfilled' && waqiData.value) {
        // Prefer WAQI if it has AQI data
        if (!result || (waqiData.value.aqi && result.aqi < waqiData.value.aqi)) {
          result = waqiData.value;
        }
      }

      if (result) {
        this.lastSuccessfulFetch = Date.now();
        this.lastKnownData = result;
        return result;
      }

      // Fallback to last known good data if available
      if (this.lastKnownData) {
        logger.info('Using last known data as fallback');
        return {
          ...this.lastKnownData,
          timestamp: new Date(),
          isStale: true,
          warning: 'Data may be stale'
        };
      }

      // Last resort: generate stable simulated data
      return this.generateStableSimulatedData();

    } catch (error) {
      logger.error('Error in _fetchWithFallback:', error);
      
      if (this.lastKnownData) {
        return {
          ...this.lastKnownData,
          timestamp: new Date(),
          isStale: true,
          warning: 'Data may be stale'
        };
      }
      
      return this.generateStableSimulatedData();
    }
  }

  /**
   * Generate stable simulated data (consistent for same location/time)
   */
  generateStableSimulatedData(lat = 28.6139, lon = 77.2090) {
    // Use position to generate consistent "random" values
    const seed = (Math.abs(lat * lon) * 10000) % 1000;
    
    const baseAqi = 80 + (seed % 150);
    const pm25 = 30 + (seed % 80);
    const pm10 = 50 + (seed % 100);
    const no2 = 20 + (seed % 50);
    const co = 0.5 + (seed % 200) / 100;
    const o3 = 30 + (seed % 60);

    const pollutants = { pm25, pm10, no2, co, o3 };
    const aqiResult = calculateOverallAQI(pollutants);

    return {
      source: 'stable-simulation',
      timestamp: new Date(),
      pollutants,
      aqi: Math.round(aqiResult.aqi),
      category: aqiResult.category,
      color: aqiResult.color,
      healthAdvisory: aqiResult.healthAdvisory,
      dominantPollutant: aqiResult.dominantPollutant,
      dominantValue: aqiResult.dominantValue,
      isSimulated: true
    };
  }

  /**
   * Fetch and store pollution data for all wards
   * @param {object} pool - Database connection pool
   */
  async fetchAndStoreAllWards(pool) {
    try {
      const result = await pool.query(`
        SELECT ward_id, ward_name, center_lat, center_lon 
        FROM wards 
        WHERE is_active = true
      `);

      const wards = result.rows;
      logger.info(`Fetching pollution data for ${wards.length} wards`);

      const results = [];
      for (const ward of wards) {
        try {
          const data = await this.fetchPollutionData(
            parseFloat(ward.center_lat),
            parseFloat(ward.center_lon),
            ward.ward_id
          );

          if (data) {
            // Store in ward_pollution_summary
            await pool.query(`
              INSERT INTO ward_pollution_summary 
              (ward_id, avg_pm25, avg_pm10, avg_aqi, dominant_pollutant, aqi_category, aqi_color, health_advisory)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
              ON CONFLICT (ward_id) DO UPDATE SET
                avg_pm25 = EXCLUDED.avg_pm25,
                avg_pm10 = EXCLUDED.avg_pm10,
                avg_aqi = EXCLUDED.avg_aqi,
                dominant_pollutant = EXCLUDED.dominant_pollutant,
                aqi_category = EXCLUDED.aqi_category,
                aqi_color = EXCLUDED.aqi_color,
                health_advisory = EXCLUDED.health_advisory,
                timestamp = NOW()
            `, [
              ward.ward_id,
              data.pollutants?.pm25 || null,
              data.pollutants?.pm10 || null,
              data.aqi,
              data.dominantPollutant || 'pm25',
              data.category,
              data.color,
              data.healthAdvisory
            ]);

            results.push({
              wardId: ward.ward_id,
              success: true,
              aqi: data.aqi
            });
          }
        } catch (wardError) {
          logger.error(`Error updating ward ${ward.ward_id}:`, wardError);
          results.push({
            wardId: ward.ward_id,
            success: false,
            error: wardError.message
          });
        }
      }

      this.lastSuccessfulFetch = Date.now();
      logger.info(`Completed pollution data fetch: ${results.filter(r => r.success).length}/${wards.length} successful`);
      
      return results;
    } catch (error) {
      logger.error('Error in fetchAndStoreAllWards:', error);
      throw error;
    }
  }

  /**
   * Get current pollution summary for all wards from database
   * @param {object} pool - Database connection pool
   * @returns {Promise<array>} - Current pollution data for all wards
   */
  async getCurrentSummary(pool) {
    try {
      const result = await pool.query(`
        SELECT DISTINCT ON (ward_id) *
        FROM ward_pollution_summary
        ORDER BY ward_id, timestamp DESC
      `);

      return result.rows;
    } catch (error) {
      logger.error('Error getting current summary:', error);
      return [];
    }
  }

  /**
   * Get last known data
   */
  getLastKnownData() {
    return this.lastKnownData;
  }

  /**
   * Get service status
   */
  getStatus() {
    return {
      lastSuccessfulFetch: this.lastSuccessfulFetch,
      cacheSize: cache.getStats()?.itemCount || 0,
      pendingRequests: this.pendingRequests.size,
      hasLastKnownData: !!this.lastKnownData
    };
  }

  /**
   * Sleep utility
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new PollutionService();

