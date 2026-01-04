/**
 * Analytics Page - Comprehensive AQI and Pollution Analytics Dashboard
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  BarChart3, 
  PieChart, 
  Activity, 
  Clock, 
  MapPin, 
  AlertTriangle,
  Calendar,
  Wind,
  Thermometer,
  Droplets,
  Shield,
  Users,
  Baby,
  Heart,
  RefreshCw
} from 'lucide-react';

// Import chart components
import HistoricalTrendChart from '../components/analytics/HistoricalTrendChart';
import PollutantAnalysisChart from '../components/analytics/PollutantAnalysisChart';
import PollutantDistributionChart from '../components/analytics/PollutantDistributionChart';
import WardComparisonChart from '../components/analytics/WardComparisonChart';
import TimePatternChart from '../components/analytics/TimePatternChart';
import WeatherCorrelationChart from '../components/analytics/WeatherCorrelationChart';
import HealthImpactAnalysis from '../components/analytics/HealthImpactAnalysis';
import ComplianceAnalysis from '../components/analytics/ComplianceAnalysis';
import ForecastChart from '../components/analytics/ForecastChart';
import InsightsPanel from '../components/analytics/InsightsPanel';

import { usePollutionStore } from '../contexts/pollutionStore';
import { LoadingSpinner } from '../components/LoadingSpinner';

const Analytics = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState('24h');
  const [selectedStation, setSelectedStation] = useState('all');
  const [analyticsData, setAnalyticsData] = useState(null);
  
  const { realTimeData, fetchRealTimeData, fetchAnalytics, isLoading } = usePollutionStore();

  // Time range options
  const timeRanges = [
    { value: '24h', label: 'Last 24 Hours' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' }
  ];

  // Fetch analytics data
  const fetchAnalyticsData = async () => {
    try {
      // Fetch real-time data if not available
      if (!realTimeData || realTimeData.length === 0) {
        await fetchRealTimeData();
      }

      // Fetch analytics data using the store
      const data = await fetchAnalytics({
        timeRange: selectedTimeRange,
        station: selectedStation
      });
      
      setAnalyticsData(data);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [selectedTimeRange, selectedStation]);

  // Get current AQI summary
  const getCurrentSummary = () => {
    if (!realTimeData || realTimeData.length === 0) return null;
    
    const totalStations = realTimeData.length;
    const avgAQI = Math.round(realTimeData.reduce((sum, station) => sum + station.aqi, 0) / totalStations);
    const maxAQI = Math.max(...realTimeData.map(station => station.aqi));
    const minAQI = Math.min(...realTimeData.map(station => station.aqi));
    
    // Count by category
    const categories = realTimeData.reduce((acc, station) => {
      const category = getAQICategory(station.aqi);
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

    return { totalStations, avgAQI, maxAQI, minAQI, categories };
  };

  const getAQICategory = (aqi) => {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Satisfactory';
    if (aqi <= 200) return 'Moderate';
    if (aqi <= 300) return 'Poor';
    if (aqi <= 400) return 'Very Poor';
    return 'Severe';
  };

  const getAQIColor = (aqi) => {
    if (aqi <= 50) return 'text-green-600 bg-green-100';
    if (aqi <= 100) return 'text-lime-600 bg-lime-100';
    if (aqi <= 200) return 'text-yellow-600 bg-yellow-100';
    if (aqi <= 300) return 'text-orange-600 bg-orange-100';
    if (aqi <= 400) return 'text-red-600 bg-red-100';
    return 'text-purple-600 bg-purple-100';
  };

  const summary = getCurrentSummary();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Comprehensive air quality analysis and insights
          </p>
        </div>
        <button
          onClick={fetchAnalyticsData}
          disabled={isLoading}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Time Range:</span>
          <select
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className="px-3 py-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-sm text-gray-900 dark:text-white"
          >
            {timeRanges.map(range => (
              <option key={range.value} value={range.value}>{range.label}</option>
            ))}
          </select>
        </div>
        
        <div className="flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Station:</span>
          <select
            value={selectedStation}
            onChange={(e) => setSelectedStation(e.target.value)}
            className="px-3 py-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-sm text-gray-900 dark:text-white"
          >
            <option value="all">All Stations</option>
            {realTimeData?.map(station => (
              <option key={station.id} value={station.id}>
                {station.location_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average AQI</p>
                <p className={`text-2xl font-bold ${getAQIColor(summary.avgAQI).split(' ')[0]}`}>
                  {summary.avgAQI}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {getAQICategory(summary.avgAQI)}
                </p>
              </div>
              <Activity className="w-8 h-8 text-blue-500" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Stations</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary.totalStations}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Active monitoring</p>
              </div>
              <MapPin className="w-8 h-8 text-green-500" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Peak AQI</p>
                <p className={`text-2xl font-bold ${getAQIColor(summary.maxAQI).split(' ')[0]}`}>
                  {summary.maxAQI}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Maximum recorded</p>
              </div>
              <TrendingUp className="w-8 h-8 text-red-500" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Unhealthy Stations</p>
                <p className="text-2xl font-bold text-red-600">
                  {(summary.categories['Poor'] || 0) + (summary.categories['Very Poor'] || 0) + (summary.categories['Severe'] || 0)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">AQI > 200</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
          </motion.div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Historical Trend Analysis */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center space-x-2 mb-6">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Historical AQI Trend Analysis
              </h2>
            </div>
            <HistoricalTrendChart 
              timeRange={selectedTimeRange}
              stationId={selectedStation}
              data={analyticsData?.historical}
            />
          </motion.div>

          {/* Pollutant Analysis Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pollutant-Wise Deep Analysis */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-6">
                <BarChart3 className="w-5 h-5 text-green-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Pollutant Analysis
                </h2>
              </div>
              <PollutantAnalysisChart 
                data={analyticsData?.pollutants}
                realTimeData={realTimeData}
              />
            </motion.div>

            {/* Pollutant Distribution */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-6">
                <PieChart className="w-5 h-5 text-purple-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Pollutant Distribution
                </h2>
              </div>
              <PollutantDistributionChart 
                data={analyticsData?.distribution}
                realTimeData={realTimeData}
              />
            </motion.div>
          </div>

          {/* Ward Comparison */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center space-x-2 mb-6">
              <MapPin className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Station-Wise AQI Comparison
              </h2>
            </div>
            <WardComparisonChart 
              data={realTimeData}
              timeRange={selectedTimeRange}
            />
          </motion.div>

          {/* Time Pattern and Weather Correlation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Time-of-Day Pattern */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-6">
                <Clock className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Time-of-Day Patterns
                </h2>
              </div>
              <TimePatternChart 
                data={analyticsData?.timePatterns}
                timeRange={selectedTimeRange}
              />
            </motion.div>

            {/* Weather Correlation */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.9 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-6">
                <Wind className="w-5 h-5 text-cyan-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Weather Correlation
                </h2>
              </div>
              <WeatherCorrelationChart 
                data={analyticsData?.weatherCorrelation}
              />
            </motion.div>
          </div>

          {/* Health Impact and Compliance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Health Impact Analysis */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.0 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-6">
                <Heart className="w-5 h-5 text-red-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Health Impact Analysis
                </h2>
              </div>
              <HealthImpactAnalysis 
                data={analyticsData?.healthImpact}
                realTimeData={realTimeData}
                timeRange={selectedTimeRange}
              />
            </motion.div>

            {/* Standards & Compliance */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.1 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-6">
                <Shield className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Standards & Compliance
                </h2>
              </div>
              <ComplianceAnalysis 
                data={analyticsData?.compliance}
                realTimeData={realTimeData}
              />
            </motion.div>
          </div>

          {/* Forecast */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center space-x-2 mb-6">
              <Activity className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                AQI Forecast & Predictive Trends
              </h2>
            </div>
            <ForecastChart 
              data={analyticsData?.forecast}
              currentData={realTimeData}
            />
          </motion.div>

          {/* Actionable Insights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center space-x-2 mb-6">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Actionable Insights & Recommendations
              </h2>
            </div>
            <InsightsPanel 
              data={analyticsData}
              realTimeData={realTimeData}
              timeRange={selectedTimeRange}
            />
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Analytics;