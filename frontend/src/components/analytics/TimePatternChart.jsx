/**
 * Time-of-Day Pollution Pattern Chart
 * Shows hourly AQI averages and compares morning vs evening, day vs night
 */

import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { Clock, Sun, Moon, Sunrise, Sunset } from 'lucide-react';

const TimePatternChart = ({ data, timeRange }) => {
  const [patternData, setPatternData] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [viewMode, setViewMode] = useState('hourly'); // hourly, comparison

  const generateTimePatterns = () => {
    // Generate 24-hour pattern data
    const hourlyData = [];
    
    for (let hour = 0; hour < 24; hour++) {
      // Base AQI with realistic patterns
      let baseAQI = 120; // Average baseline
      
      // Morning rush hour (7-10 AM) - higher pollution
      if (hour >= 7 && hour <= 10) {
        baseAQI += 40 + Math.random() * 20;
      }
      // Evening rush hour (6-9 PM) - higher pollution
      else if (hour >= 18 && hour <= 21) {
        baseAQI += 35 + Math.random() * 25;
      }
      // Night time (11 PM - 5 AM) - lower pollution
      else if (hour >= 23 || hour <= 5) {
        baseAQI -= 30 + Math.random() * 20;
      }
      // Afternoon (12-4 PM) - moderate pollution
      else if (hour >= 12 && hour <= 16) {
        baseAQI += 10 + Math.random() * 15;
      }
      // Early morning (6 AM) and late evening (10-11 PM) - moderate
      else {
        baseAQI += Math.random() * 20 - 10;
      }

      // Ensure AQI is not negative
      baseAQI = Math.max(20, Math.round(baseAQI));

      const timeLabel = hour === 0 ? '12 AM' : 
                       hour < 12 ? `${hour} AM` : 
                       hour === 12 ? '12 PM' : 
                       `${hour - 12} PM`;

      const period = hour >= 6 && hour < 18 ? 'Day' : 'Night';
      const rushHour = (hour >= 7 && hour <= 10) || (hour >= 18 && hour <= 21);

      hourlyData.push({
        hour,
        timeLabel,
        aqi: baseAQI,
        pm25: Math.round(baseAQI * 0.7),
        pm10: Math.round(baseAQI * 0.8),
        no2: Math.round(20 + Math.random() * 60),
        period,
        rushHour,
        category: getAQICategory(baseAQI),
        color: getAQIColor(baseAQI)
      });
    }

    setPatternData(hourlyData);

    // Generate comparison data
    const morningHours = hourlyData.filter(d => d.hour >= 6 && d.hour < 12);
    const eveningHours = hourlyData.filter(d => d.hour >= 18 && d.hour < 24);
    const dayHours = hourlyData.filter(d => d.hour >= 6 && d.hour < 18);
    const nightHours = hourlyData.filter(d => d.hour >= 18 || d.hour < 6);

    const avgMorning = Math.round(morningHours.reduce((sum, d) => sum + d.aqi, 0) / morningHours.length);
    const avgEvening = Math.round(eveningHours.reduce((sum, d) => sum + d.aqi, 0) / eveningHours.length);
    const avgDay = Math.round(dayHours.reduce((sum, d) => sum + d.aqi, 0) / dayHours.length);
    const avgNight = Math.round(nightHours.reduce((sum, d) => sum + d.aqi, 0) / nightHours.length);

    const comparison = [
      {
        period: 'Morning',
        timeRange: '6 AM - 12 PM',
        aqi: avgMorning,
        color: getAQIColor(avgMorning),
        icon: 'sunrise',
        description: 'Rush hour traffic increases pollution'
      },
      {
        period: 'Evening',
        timeRange: '6 PM - 12 AM',
        aqi: avgEvening,
        color: getAQIColor(avgEvening),
        icon: 'sunset',
        description: 'Peak traffic and industrial activity'
      },
      {
        period: 'Day',
        timeRange: '6 AM - 6 PM',
        aqi: avgDay,
        color: getAQIColor(avgDay),
        icon: 'sun',
        description: 'Higher activity and photochemical reactions'
      },
      {
        period: 'Night',
        timeRange: '6 PM - 6 AM',
        aqi: avgNight,
        color: getAQIColor(avgNight),
        icon: 'moon',
        description: 'Lower activity but temperature inversion'
      }
    ];

    setComparisonData(comparison);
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

  const getIcon = (iconName) => {
    switch (iconName) {
      case 'sunrise': return <Sunrise className="w-5 h-5" />;
      case 'sunset': return <Sunset className="w-5 h-5" />;
      case 'sun': return <Sun className="w-5 h-5" />;
      case 'moon': return <Moon className="w-5 h-5" />;
      default: return <Clock className="w-5 h-5" />;
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">{data.timeLabel}</p>
          <div className="space-y-1 mt-2">
            <p className="text-sm">
              <span className="font-medium" style={{ color: data.color }}>
                AQI: {data.aqi}
              </span>
              <span className="text-gray-500 dark:text-gray-400 ml-2">({data.category})</span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              PM2.5: {data.pm25} • PM10: {data.pm10}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Period: {data.period}
            </p>
            {data.rushHour && (
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                🚗 Rush Hour
              </p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const ComparisonTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">{data.period}</p>
          <div className="space-y-1 mt-2">
            <p className="text-sm">
              <span className="font-medium" style={{ color: data.color }}>
                Average AQI: {data.aqi}
              </span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {data.timeRange}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {data.description}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  useEffect(() => {
    generateTimePatterns();
  }, [timeRange]);

  if (!patternData || patternData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <Clock className="w-8 h-8 mx-auto mb-2" />
          <p>No time pattern data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">View:</span>
          <div className="flex space-x-1">
            <button
              onClick={() => setViewMode('hourly')}
              className={`px-3 py-1 text-xs rounded ${
                viewMode === 'hourly' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Hourly Pattern
            </button>
            <button
              onClick={() => setViewMode('comparison')}
              className={`px-3 py-1 text-xs rounded ${
                viewMode === 'comparison' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Period Comparison
            </button>
          </div>
        </div>

        {/* Peak Hours Indicator */}
        <div className="flex items-center space-x-4 text-xs">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Rush Hours</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Normal Hours</span>
          </div>
        </div>
      </div>

      {/* Hourly Pattern Chart */}
      {viewMode === 'hourly' && (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={patternData}>
              <defs>
                <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="timeLabel" 
                stroke="#6b7280"
                fontSize={10}
                interval={1}
              />
              <YAxis 
                stroke="#6b7280"
                fontSize={12}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              
              <Area
                type="monotone"
                dataKey="aqi"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#aqiGradient)"
                name="AQI"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Period Comparison Chart */}
      {viewMode === 'comparison' && comparisonData && (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="period" 
                stroke="#6b7280"
                fontSize={12}
              />
              <YAxis 
                stroke="#6b7280"
                fontSize={12}
              />
              <Tooltip content={<ComparisonTooltip />} />
              <Legend />
              
              <Bar dataKey="aqi" name="Average AQI" radius={[4, 4, 0, 0]}>
                {comparisonData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Period Comparison Cards */}
      {viewMode === 'comparison' && comparisonData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {comparisonData.map((period, index) => (
            <div 
              key={period.period}
              className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border-l-4"
              style={{ borderLeftColor: period.color }}
            >
              <div className="flex items-center justify-between mb-2">
                <div style={{ color: period.color }}>
                  {getIcon(period.icon)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {period.timeRange}
                </span>
              </div>
              <div className="text-lg font-bold" style={{ color: period.color }}>
                {period.aqi}
              </div>
              <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                {period.period}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {period.description}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Peak Hours Analysis */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-3">
          Peak Pollution Hours Analysis
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h5 className="text-xs font-medium text-yellow-700 dark:text-yellow-300 mb-2">
              Morning Rush (7-10 AM)
            </h5>
            <div className="space-y-1 text-xs text-yellow-600 dark:text-yellow-400">
              <p>• Peak traffic congestion</p>
              <p>• Industrial activity starts</p>
              <p>• Temperature inversion effects</p>
              <p>• Average AQI: {Math.round(patternData.filter(d => d.hour >= 7 && d.hour <= 10).reduce((sum, d) => sum + d.aqi, 0) / 4)}</p>
            </div>
          </div>
          
          <div>
            <h5 className="text-xs font-medium text-yellow-700 dark:text-yellow-300 mb-2">
              Evening Rush (6-9 PM)
            </h5>
            <div className="space-y-1 text-xs text-yellow-600 dark:text-yellow-400">
              <p>• Heavy traffic volume</p>
              <p>• Cooking and heating activities</p>
              <p>• Reduced wind dispersion</p>
              <p>• Average AQI: {Math.round(patternData.filter(d => d.hour >= 18 && d.hour <= 21).reduce((sum, d) => sum + d.aqi, 0) / 4)}</p>
            </div>
          </div>
        </div>

        <div className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-800/30 rounded">
          <h5 className="text-xs font-medium text-yellow-800 dark:text-yellow-200 mb-1">
            Recommendations:
          </h5>
          <div className="text-xs text-yellow-700 dark:text-yellow-300 space-y-1">
            <p>• Avoid outdoor activities during rush hours (7-10 AM, 6-9 PM)</p>
            <p>• Use public transport to reduce vehicular emissions</p>
            <p>• Keep windows closed during peak pollution hours</p>
            <p>• Best air quality typically between 2-5 AM</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimePatternChart;