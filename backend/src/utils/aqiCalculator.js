/**
 * AQI Calculation Utilities
 * 
 * Implements India/CPCB AQI standards for air quality index calculation
 * Based on National Air Quality Index (NAQI) by CPCB
 */

// AQI breakpoints for different pollutants (Indian standards)
const AQI_BREAKPOINTS = {
  pm25: [
    { low: 0, high: 30, aqiLow: 0, aqiHigh: 50, category: 'Good', color: '#00e400' },
    { low: 30, high: 60, aqiLow: 51, aqiHigh: 100, category: 'Satisfactory', color: '#92d050' },
    { low: 60, high: 90, aqiLow: 101, aqiHigh: 200, category: 'Moderate', color: '#ffff00' },
    { low: 90, high: 120, aqiLow: 201, aqiHigh: 300, category: 'Poor', color: '#ff7e00' },
    { low: 120, high: 250, aqiLow: 301, aqiHigh: 400, category: 'Very Poor', color: '#ff0000' },
    { low: 250, high: 500, aqiLow: 401, aqiHigh: 500, category: 'Severe', color: '#8f3f97' }
  ],
  pm10: [
    { low: 0, high: 50, aqiLow: 0, aqiHigh: 50, category: 'Good', color: '#00e400' },
    { low: 50, high: 100, aqiLow: 51, aqiHigh: 100, category: 'Satisfactory', color: '#92d050' },
    { low: 100, high: 250, aqiLow: 101, aqiHigh: 200, category: 'Moderate', color: '#ffff00' },
    { low: 250, high: 350, aqiLow: 201, aqiHigh: 300, category: 'Poor', color: '#ff7e00' },
    { low: 350, high: 430, aqiLow: 301, aqiHigh: 400, category: 'Very Poor', color: '#ff0000' },
    { low: 430, high: 600, aqiLow: 401, aqiHigh: 500, category: 'Severe', color: '#8f3f97' }
  ],
  no2: [
    { low: 0, high: 40, aqiLow: 0, aqiHigh: 50, category: 'Good', color: '#00e400' },
    { low: 40, high: 80, aqiLow: 51, aqiHigh: 100, category: 'Satisfactory', color: '#92d050' },
    { low: 80, high: 180, aqiLow: 101, aqiHigh: 200, category: 'Moderate', color: '#ffff00' },
    { low: 180, high: 280, aqiLow: 201, aqiHigh: 300, category: 'Poor', color: '#ff7e00' },
    { low: 280, high: 400, aqiLow: 301, aqiHigh: 400, category: 'Very Poor', color: '#ff0000' },
    { low: 400, high: 600, aqiLow: 401, aqiHigh: 500, category: 'Severe', color: '#8f3f97' }
  ],
  co: [
    { low: 0, high: 1.0, aqiLow: 0, aqiHigh: 50, category: 'Good', color: '#00e400' },
    { low: 1.0, high: 2.0, aqiLow: 51, aqiHigh: 100, category: 'Satisfactory', color: '#92d050' },
    { low: 2.0, high: 4.0, aqiLow: 101, aqiHigh: 200, category: 'Moderate', color: '#ffff00' },
    { low: 4.0, high: 10.0, aqiLow: 201, aqiHigh: 300, category: 'Poor', color: '#ff7e00' },
    { low: 10.0, high: 20.0, aqiLow: 301, aqiHigh: 400, category: 'Very Poor', color: '#ff0000' },
    { low: 20.0, high: 30.0, aqiLow: 401, aqiHigh: 500, category: 'Severe', color: '#8f3f97' }
  ],
  o3: [
    { low: 0, high: 50, aqiLow: 0, aqiHigh: 50, category: 'Good', color: '#00e400' },
    { low: 50, high: 100, aqiLow: 51, aqiHigh: 100, category: 'Satisfactory', color: '#92d050' },
    { low: 100, high: 168, aqiLow: 101, aqiHigh: 200, category: 'Moderate', color: '#ffff00' },
    { low: 168, high: 208, aqiLow: 201, aqiHigh: 300, category: 'Poor', color: '#ff7e00' },
    { low: 208, high: 748, aqiLow: 301, aqiHigh: 400, category: 'Very Poor', color: '#ff0000' },
    { low: 748, high: 1000, aqiLow: 401, aqiHigh: 500, category: 'Severe', color: '#8f3f97' }
  ],
  so2: [
    { low: 0, high: 40, aqiLow: 0, aqiHigh: 50, category: 'Good', color: '#00e400' },
    { low: 40, high: 80, aqiLow: 51, aqiHigh: 100, category: 'Satisfactory', color: '#92d050' },
    { low: 80, high: 380, aqiLow: 101, aqiHigh: 200, category: 'Moderate', color: '#ffff00' },
    { low: 380, high: 800, aqiLow: 201, aqiHigh: 300, category: 'Poor', color: '#ff7e00' },
    { low: 800, high: 1600, aqiLow: 301, aqiHigh: 400, category: 'Very Poor', color: '#ff0000' },
    { low: 1600, high: 2000, aqiLow: 401, aqiHigh: 500, category: 'Severe', color: '#8f3f97' }
  ]
};

// Health advisories for each AQI category
const HEALTH_ADVISORIES = {
  'Good': 'Air quality is satisfactory. Enjoy outdoor activities!',
  'Satisfactory': 'Air quality is acceptable. Sensitive individuals should consider limiting prolonged outdoor exertion.',
  'Moderate': 'Sensitive groups (children, elderly, those with respiratory conditions) should reduce outdoor exertion.',
  'Poor': 'Avoid outdoor exercise. People with respiratory conditions should stay indoors and use air purifiers.',
  'Very Poor': 'Stay indoors with windows closed. Use air purifiers. Avoid all outdoor physical activity.',
  'Severe': 'Emergency conditions. Avoid all outdoor activity. Wear masks if going outside is unavoidable.'
};

// Impact descriptions
const IMPACT_DESCRIPTIONS = {
  'Good': 'Minimal impact on health',
  'Satisfactory': 'Minor discomfort for sensitive groups',
  'Moderate': 'Breathing discomfort to people with respiratory illness',
  'Poor': 'Breathing discomfort to all on prolonged exposure',
  'Very Poor': 'Respiratory illness on prolonged exposure',
  'Severe': 'Serious health effects on all on prolonged exposure'
};

/**
 * Calculate AQI for a single pollutant
 * @param {string} pollutant - The pollutant name (pm25, pm10, no2, co, o3, so2)
 * @param {number} value - The measured value
 * @returns {object} - AQI calculation result
 */
const calculatePollutantAQI = (pollutant, value) => {
  if (!AQI_BREAKPOINTS[pollutant]) {
    throw new Error(`Unknown pollutant: ${pollutant}`);
  }

  const breakpoints = AQI_BREAKPOINTS[pollutant];
  
  // Find the appropriate breakpoint range
  let bp = breakpoints.find(b => value >= b.low && value <= b.high);
  
  if (!bp) {
    // Value is beyond defined ranges
    if (value > 500) {
      return {
        aqi: 500,
        category: 'Severe',
        color: '#8f3f97',
        healthAdvisory: HEALTH_ADVISORIES['Severe'],
        impactDescription: IMPACT_DESCRIPTIONS['Severe']
      };
    }
    // Use the highest or lowest breakpoint
    bp = value > 500 ? breakpoints[breakpoints.length - 1] : breakpoints[0];
  }

  // Linear interpolation formula: AQI = AQI_low + ((value - C_low) / (C_high - C_low)) * (AQI_high - AQI_low)
  const aqi = Math.round(
    bp.aqiLow + ((value - bp.low) / (bp.high - bp.low)) * (bp.aqiHigh - bp.aqiLow)
  );

  return {
    aqi: Math.min(aqi, 500), // Cap at 500
    category: bp.category,
    color: bp.color,
    healthAdvisory: HEALTH_ADVISORIES[bp.category],
    impactDescription: IMPACT_DESCRIPTIONS[bp.category]
  };
};

/**
 * Calculate overall AQI from multiple pollutant readings
 * The overall AQI is the maximum sub-index (worst pollutant)
 * @param {object} pollutants - Object with pollutant names as keys and values as numbers
 * @returns {object} - Overall AQI result
 */
const calculateOverallAQI = (pollutants) => {
  const pollutantResults = [];
  
  for (const [pollutant, value] of Object.entries(pollutants)) {
    if (value !== null && value !== undefined && value > 0) {
      try {
        const result = calculatePollutantAQI(pollutant, value);
        pollutantResults.push({
          pollutant,
          value,
          ...result
        });
      } catch (error) {
        // Skip unknown pollutants
        console.warn(`Skipping unknown pollutant: ${pollutant}`);
      }
    }
  }

  if (pollutantResults.length === 0) {
    return {
      aqi: 0,
      category: 'Unknown',
      color: '#808080',
      healthAdvisory: 'No data available',
      impactDescription: 'Unable to assess air quality',
      pollutantResults: []
    };
  }

  // Overall AQI is the maximum sub-index (dominant pollutant)
  const maxResult = pollutantResults.reduce((max, current) => 
    current.aqi > max.aqi ? current : max
  );

  return {
    aqi: maxResult.aqi,
    category: maxResult.category,
    color: maxResult.color,
    healthAdvisory: maxResult.healthAdvisory,
    impactDescription: maxResult.impactDescription,
    dominantPollutant: maxResult.pollutant,
    dominantValue: maxResult.value,
    pollutantResults
  };
};

/**
 * Get AQI category info
 * @param {number} aqi - AQI value
 * @returns {object} - Category information
 */
const getAQICategory = (aqi) => {
  if (aqi <= 50) {
    return { category: 'Good', color: '#00e400', textColor: '#000000' };
  } else if (aqi <= 100) {
    return { category: 'Satisfactory', color: '#92d050', textColor: '#000000' };
  } else if (aqi <= 200) {
    return { category: 'Moderate', color: '#ffff00', textColor: '#000000' };
  } else if (aqi <= 300) {
    return { category: 'Poor', color: '#ff7e00', textColor: '#000000' };
  } else if (aqi <= 400) {
    return { category: 'Very Poor', color: '#ff0000', textColor: '#ffffff' };
  } else {
    return { category: 'Severe', color: '#8f3f97', textColor: '#ffffff' };
  }
};

/**
 * Get recommended actions based on AQI
 * @param {number} aqi - AQI value
 * @returns {object} - Recommended actions
 */
const getAQIActions = (aqi) => {
  const actions = {
    general: [],
    sensitive: [],
    emergency: []
  };

  if (aqi <= 50) {
    actions.general = ['Enjoy outdoor activities', 'Open windows for fresh air'];
    actions.sensitive = ['No restrictions needed'];
    actions.emergency = [];
  } else if (aqi <= 100) {
    actions.general = ['Normal outdoor activities', 'Can open windows'];
    actions.sensitive = ['Consider reducing prolonged outdoor exertion'];
    actions.emergency = [];
  } else if (aqi <= 200) {
    actions.general = ['Reduce prolonged outdoor activities'];
    actions.sensitive = ['Limit outdoor exertion', 'Keep windows closed'];
    actions.emergency = [];
  } else if (aqi <= 300) {
    actions.general = ['Avoid outdoor exercise', 'Use masks outdoors'];
    actions.sensitive = ['Stay indoors', 'Use air purifiers'];
    actions.emergency = [];
  } else if (aqi <= 400) {
    actions.general = ['Stay indoors', 'Avoid all outdoor activities'];
    actions.sensitive = ['Use air purifiers', 'Consult doctor if needed'];
    actions.emergency = ['Emergency services on standby'];
  } else {
    actions.general = ['Avoid all outdoor activity', 'Wear N95 masks if going out'];
    actions.sensitive = ['Strict indoor confinement', 'Medical attention if symptoms'];
    actions.emergency = ['Emergency lockdown conditions'];
  }

  return actions;
};

/**
 * Convert OpenAQ parameter names to standard format
 * @param {string} parameter - OpenAQ parameter name
 * @returns {string} - Standard pollutant name
 */
const normalizePollutantName = (parameter) => {
  const mapping = {
    'pm25': 'pm25',
    'pm10': 'pm10',
    'no2': 'no2',
    'no': 'no2',
    'co': 'co',
    'o3': 'o3',
    'so2': 'so2',
    'bc': 'bc'
  };
  
  return mapping[parameter.toLowerCase()] || parameter.toLowerCase();
};

module.exports = {
  calculatePollutantAQI,
  calculateOverallAQI,
  getAQICategory,
  getAQIActions,
  normalizePollutantName,
  HEALTH_ADVISORIES,
  IMPACT_DESCRIPTIONS,
  AQI_BREAKPOINTS
};

