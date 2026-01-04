/**
 * Weather Service
 * Fetches weather data for pollution correlation
 */

const request = require('request');
const logger = require('../utils/logger');

class WeatherService {
  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY;
    this.baseUrl = process.env.OPENWEATHER_BASE_URL || 'https://api.openweathermap.org/data/2.5';
  }

  /**
   * Fetch current weather data
   * @param {number} lat - Latitude
   * @param {number} lon - Longitude
   * @returns {Promise<object>} - Weather data
   */
  async fetchWeather(lat, lon) {
    return new Promise((resolve, reject) => {
      const url = `${this.baseUrl}/weather`;
      const params = {
        lat,
        lon,
        appid: this.apiKey || 'demo',
        units: 'metric'
      };

      const options = {
        url,
        qs: params,
        timeout: 10000
      };

      request(options, (error, response, body) => {
        if (error) {
          logger.error('Weather API error:', error);
          return resolve(this.generateSimulatedWeather());
        }

        if (response.statusCode !== 200) {
          logger.error(`Weather API returned status ${response.statusCode}`);
          return resolve(this.generateSimulatedWeather());
        }

        try {
          const data = JSON.parse(body);
          const weather = this.parseWeatherData(data);
          resolve(weather);
        } catch (parseError) {
          logger.error('Weather parse error:', parseError);
          resolve(this.generateSimulatedWeather());
        }
      });
    });
  }

  /**
   * Parse OpenWeatherMap API response
   * @param {object} data - Raw API response
   * @returns {object} - Parsed weather data
   */
  parseWeatherData(data) {
    const main = data.main || {};
    const wind = data.wind || {};
    const weather = data.weather?.[0] || {};

    return {
      temperature: main.temp,
      feelsLike: main.feels_like,
      humidity: main.humidity,
      pressure: main.pressure,
      windSpeed: wind.speed,
      windDirection: wind.deg,
      windGust: wind.gust || null,
      cloudCover: data.clouds?.all || 0,
      visibility: data.visibility,
      weatherCondition: weather.main,
      weatherDescription: weather.description,
      weatherIcon: weather.icon,
      sunrise: data.sys?.sunrise ? new Date(data.sys.sunrise * 1000) : null,
      sunset: data.sys?.sunset ? new Date(data.sys.sunset * 1000) : null
    };
  }

  /**
   * Generate simulated weather data
   * @returns {object} - Simulated weather
   */
  generateSimulatedWeather() {
    return {
      temperature: 20 + Math.random() * 15,
      feelsLike: 18 + Math.random() * 15,
      humidity: 40 + Math.random() * 40,
      pressure: 1000 + Math.random() * 30,
      windSpeed: 1 + Math.random() * 10,
      windDirection: Math.random() * 360,
      windGust: 2 + Math.random() * 15,
      cloudCover: Math.random() * 100,
      visibility: 5000 + Math.random() * 5000,
      weatherCondition: 'Partly Cloudy',
      weatherDescription: 'partly cloudy',
      weatherIcon: '02d',
      sunrise: new Date(new Date().setHours(6, 0, 0)),
      sunset: new Date(new Date().setHours(18, 30, 0))
    };
  }

  /**
   * Update weather data for all wards
   * @param {object} pool - Database connection pool
   */
  async updateAllWardsWeather(pool) {
    try {
      const result = await pool.query(`
        SELECT ward_id, center_lat, center_lon 
        FROM wards 
        WHERE is_active = true
      `);

      const wards = result.rows;

      for (const ward of wards) {
        try {
          const weather = await this.fetchWeather(
            parseFloat(ward.center_lat),
            parseFloat(ward.center_lon)
          );

          // Get latest summary for this ward
          const summaryResult = await pool.query(`
            SELECT id FROM ward_pollution_summary
            WHERE ward_id = $1
            ORDER BY timestamp DESC
            LIMIT 1
          `, [ward.ward_id]);

          if (summaryResult.rows.length > 0) {
            // Update weather data
            await pool.query(`
              UPDATE ward_pollution_summary
              SET temperature = $1,
                  humidity = $2,
                  wind_speed = $3,
                  wind_direction = $4
              WHERE id = $5
            `, [
              weather.temperature,
              weather.humidity,
              weather.windSpeed,
              weather.windDirection,
              summaryResult.rows[0].id
            ]);
          }
        } catch (wardError) {
          logger.error(`Error updating weather for ward ${ward.ward_id}:`, wardError);
        }
      }

      logger.info(`Updated weather data for ${wards.length} wards`);
    } catch (error) {
      logger.error('Error in updateAllWardsWeather:', error);
      throw error;
    }
  }

  /**
   * Get weather impact on AQI
   * @param {object} weather - Weather data
   * @returns {object} - Weather impact analysis
   */
  getWeatherImpact(weather) {
    const impact = {
      factors: [],
      recommendations: []
    };

    // Wind speed impact
    if (weather.windSpeed < 2) {
      impact.factors.push({
        name: 'Low Wind Speed',
        value: `${weather.windSpeed} m/s`,
        effect: 'negative',
        description: 'Poor air dispersion, pollutants accumulate'
      });
      impact.recommendations.push('Pollution levels likely higher due to stagnant air');
    } else if (weather.windSpeed > 8) {
      impact.factors.push({
        name: 'High Wind Speed',
        value: `${weather.windSpeed} m/s`,
        effect: 'positive',
        description: 'Good air dispersion, pollutants dispersing'
      });
      impact.recommendations.push('Weather conditions favorable for pollution dispersal');
    }

    // Humidity impact
    if (weather.humidity > 80) {
      impact.factors.push({
        name: 'High Humidity',
        value: `${weather.humidity}%`,
        effect: 'negative',
        description: 'May increase particulate matter levels'
      });
    }

    // Temperature inversion risk
    if (weather.temperature > 15 && weather.windSpeed < 3) {
      impact.factors.push({
        name: 'Temperature Conditions',
        value: `${weather.temperature}°C`,
        effect: 'warning',
        description: 'Potential temperature inversion trapping pollutants'
      });
      impact.recommendations.push('Temperature inversion may trap pollutants near ground');
    }

    return impact;
  }
}

module.exports = new WeatherService();

