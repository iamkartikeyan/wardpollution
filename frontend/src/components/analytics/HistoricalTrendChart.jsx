/**
 * Historical AQI Trend Analysis Chart
 * Shows line charts for 24h, 7d, 30d with peak pollution periods
 */

import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Calendar } from 'lucide-react';

const HistoricalTrendChart = ({ timeRange, stationId, data }) => {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (data && data.length > 0) {
      setChartData(data);
      calculateStats(data);
    } else {
      // Fallback: generate mock data if no data provided
      generateHistoricalData();
    }
  }, [data, timeRange, stationId]);

  // Generate mock historical data based on current real-time data
  const generateHistoricalData = async () => {
    setLoading(true);
    try {
      // Fetch current stations data
      const response = await fetch('/api/v1/realtime/aqi');
      const result = await response.json();
      
      if (result.success && result.data) {
        const stations = stationId === 'all' ? result.data : result.data.filter(s => s.id === stationId);
        const generatedData = generateTimeSeriesData(stations, timeRange);
        setChartData(generatedData);
        calculateStats(generatedData);
      }
    } catch (error) {
      console.error('Error generating historical data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateTimeSeriesData = (stations, range) => {
    const now = new Date();
    const dataPoints = [];
    let intervals, intervalMs, formatString;

    switch (range) {
      case '24h':
        intervals = 24;
        intervalMs = 60 * 60 * 1000; // 1 hour
        formatString = 'HH:mm';
        break;
      case '7d':
        intervals = 7;
        intervalMs = 24 * 60 * 60 * 1000; // 1 day
        formatString = 'MMM dd';
        break;
      case '30d':
        intervals = 30;
        intervalMs = 24 * 60 * 60 * 1000; // 1 day
        formatString = 'MMM dd';
        break;
      default:
        intervals = 24;
        intervalMs = 60 * 60 * 1000;
        formatString = 'HH:mm';
    }

    // Calculate average AQI across all selected stations
    const avgCurrentAQI = stations.reduce((sum, station) => sum + station.aqi, 0) / stations.length;

    for (let i = intervals - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * intervalMs));
      
      // Generate realistic variations around current AQI
      const variation = (Math.random() - 0.5) * 60; // ±30 AQI variation
      const timeOfDayFactor = getTimeOfDayFactor(timestamp, range);
      const seasonalFactor = getSeasonalFactor(timestamp);
      
      const aqi = Math.max(0, Math.round(avgCurrentAQI + variation + timeOfDayFactor + seasonalFactor));
      const pm25 = Math.max(0, Math.round(aqi * 0.7 + (Math.random() - 0.5) * 20));
      const pm10 = Math.max(0, Math.round(aqi * 0.8 + (Math.random() - 0.5) * 25));
      const no2 = Math.max(0, Math.round(20 + Math.random() * 60));
      const co = Math.max(0, Math.round((0.5 + Math.random() * 3) * 100) / 100);
      const o3 = Math.max(0, Math.round(30 + Math.random() * 80));
      const so2 = Math.max(0, Math.round(5 + Math.random() * 25));

      dataPoints.push({
        timestamp: timestamp.toISOString(),
        time: formatTime(timestamp, formatString),
        aqi,
        pm25,
        pm10,
        no2,
        co,
        o3,
        so2,
        category: getAQICategory(aqi),
        isPeak: aqi > avgCurrentAQI + 40 // Mark as peak if significantly higher
      });
    }

    return dataPoints;
  };

  const getTimeOfDayFactor = (timestamp, range) => {
    if (range !== '24h') return 0;
    
    const hour = timestamp.getHours();
    // Higher pollution during rush hours (7-10 AM, 6-9 PM)
    if ((hour >= 7 && hour <= 10) || (hour >= 18 && hour <= 21)) {
      return 20;
    }
    // Lower pollution during night (11 PM - 5 AM)
    if (hour >= 23 || hour <= 5) {
      return -15;
    }
    return 0;
  };

  const getSeasonalFactor = (timestamp) => {
    const month = timestamp.getMonth();
    // Higher pollution in winter months (Nov-Feb)
    if (month >= 10 || month <= 1) {
      return 25;
    }
    // Lower pollution in monsoon (Jul-Sep)
    if (month >= 6 && month <= 8) {
      return -20;
    }
    return 0;
  };

  const formatTime = (timestamp, format) => {
    const options = {};
    if (format === 'HH:mm') {
      options.hour = '2-digit';
      options.minute = '2-digit';
    } else if (format === 'MMM dd') {
      options.month = 'short';
      options.day = '2-digit';
    }
    return timestamp.toLocaleDateString('en-US', options);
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
    if (aqi <= 50) return '#22c55e';
    if (aqi <= 100) return '#84cc16';
    if (aqi <= 200) return '#f59e0b';
    if (aqi <= 300) return '#ef4444';
    if (aqi <= 400) return '#dc2626';
    return '#7c3aed';
  };

  const calculateStats = (data) => {
    if (!data || data.length === 0) return;

    const aqiValues = data.map(d => d.aqi);
    const avgAQI = Math.round(aqiValues.reduce((sum, val) => sum + val, 0) / aqiValues.length);
    const maxAQI = Math.max(...aqiValues);
    const minAQI = Math.min(...aqiValues);
    
    // Find peak periods (consecutive high AQI values)
    const peakPeriods = [];
    let currentPeak = null;
    
    data.forEach((point, index) => {
      if (point.isPeak) {
        if (!currentPeak) {
          currentPeak = { start: index, end: index, maxAQI: point.aqi };
        } else {
          currentPeak.end = index;
          currentPeak.maxAQI = Math.max(currentPeak.maxAQI, point.aqi);
        }
      } else if (currentPeak) {
        peakPeriods.push(currentPeak);
        currentPeak = null;
      }
    });
    
    if (currentPeak) peakPeriods.push(currentPeak);

    // Calculate trend
    const firstHalf = aqiValues.slice(0, Math.floor(aqiValues.length / 2));
    const secondHalf = aqiValues.slice(Math.floor(aqiValues.length / 2));
    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    const trend = secondAvg > firstAvg ? 'increasing' : secondAvg < firstAvg ? 'decreasing' : 'stable';

    setStats({
      avgAQI,
      maxAQI,
      minAQI,
      peakPeriods,
      trend,
      trendValue: Math.abs(secondAvg - firstAvg)
    });
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
          <div className="space-y-1 mt-2">
            <p className="text-sm">
              <span className="font-medium" style={{ color: getAQIColor(data.aqi) }}>
                AQI: {data.aqi}
              </span>
              <span className="text-gray-500 dark:text-gray-400 ml-2">({data.category})</span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              PM2.5: {data.pm25} • PM10: {data.pm10}
            </p>
            {data.isPeak && (
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">⚠️ Peak Period</p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const getTrendIcon = () => {
    if (!stats) return <Minus className="w-4 h-4" />;
    switch (stats.trend) {
      case 'increasing':
        return <TrendingUp className="w-4 h-4 text-red-500" />;
      case 'decreasing':
        return <TrendingDown className="w-4 h-4 text-green-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Summary */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Average</div>
              {getTrendIcon()}
            </div>
            <div className="text-lg font-bold" style={{ color: getAQIColor(stats.avgAQI) }}>
              {stats.avgAQI}
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Maximum</div>
            <div className="text-lg font-bold" style={{ color: getAQIColor(stats.maxAQI) }}>
              {stats.maxAQI}
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Minimum</div>
            <div className="text-lg font-bold" style={{ color: getAQIColor(stats.minAQI) }}>
              {stats.minAQI}
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Peak Periods</div>
            <div className="text-lg font-bold text-red-600">
              {stats.peakPeriods.length}
            </div>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="time" 
              stroke="#6b7280"
              fontSize={12}
            />
            <YAxis 
              stroke="#6b7280"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            
            {/* AQI threshold lines */}
            <ReferenceLine y={50} stroke="#22c55e" strokeDasharray="2 2" label="Good" />
            <ReferenceLine y={100} stroke="#84cc16" strokeDasharray="2 2" label="Satisfactory" />
            <ReferenceLine y={200} stroke="#f59e0b" strokeDasharray="2 2" label="Moderate" />
            <ReferenceLine y={300} stroke="#ef4444" strokeDasharray="2 2" label="Poor" />
            
            <Area
              type="monotone"
              dataKey="aqi"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#aqiGradient)"
              name="AQI"
            />
            
            <Line
              type="monotone"
              dataKey="pm25"
              stroke="#ef4444"
              strokeWidth={1}
              dot={false}
              name="PM2.5"
            />
            
            <Line
              type="monotone"
              dataKey="pm10"
              stroke="#f59e0b"
              strokeWidth={1}
              dot={false}
              name="PM10"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Peak Periods Info */}
      {stats && stats.peakPeriods.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <h4 className="text-sm font-medium text-red-800 dark:text-red-200 mb-2">
            Peak Pollution Periods Detected
          </h4>
          <div className="space-y-1">
            {stats.peakPeriods.map((peak, index) => (
              <p key={index} className="text-xs text-red-700 dark:text-red-300">
                Period {index + 1}: Max AQI {peak.maxAQI} 
                ({chartData[peak.start]?.time} - {chartData[peak.end]?.time})
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoricalTrendChart;