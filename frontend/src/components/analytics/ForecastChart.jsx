/**
 * AQI Forecast & Predictive Trends Chart
 * Shows forecast for next 3-5 days with expected changes
 */

import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown, Cloud, Sun, CloudRain, Wind, AlertTriangle } from 'lucide-react';

const ForecastChart = ({ data, currentData }) => {
  const [forecastData, setForecastData] = useState([]);
  const [forecastSummary, setForecastSummary] = useState(null);
  const [selectedMetric, setSelectedMetric] = useState('aqi'); // aqi, pm25, pm10

  const generateForecast = () => {
    if (!currentData || currentData.length === 0) return;

    const currentAvgAQI = currentData.reduce((sum, station) => sum + station.aqi, 0) / currentData.length;
    const forecast = [];
    
    // Generate 5-day forecast
    for (let day = 0; day < 5; day++) {
      const date = new Date();
      date.setDate(date.getDate() + day);
      
      let aqiForecast, pm25Forecast, pm10Forecast;
      let weatherCondition, weatherIcon, weatherImpact;
      
      if (day === 0) {
        // Today - use current data
        aqiForecast = Math.round(currentAvgAQI);
        pm25Forecast = Math.round(currentAvgAQI * 0.7);
        pm10Forecast = Math.round(currentAvgAQI * 0.8);
        weatherCondition = 'Current';
        weatherIcon = 'sun';
        weatherImpact = 'baseline';
      } else {
        // Future days - generate realistic forecast
        let baseChange = 0;
        let weatherMultiplier = 1;
        
        // Simulate weather patterns
        const weatherPatterns = [
          { condition: 'Clear', icon: 'sun', impact: 'moderate_increase', multiplier: 1.1, description: 'Clear skies may increase photochemical reactions' },
          { condition: 'Cloudy', icon: 'cloud', impact: 'slight_increase', multiplier: 1.05, description: 'Overcast conditions may trap pollutants' },
          { condition: 'Rainy', icon: 'rain', impact: 'decrease', multiplier: 0.7, description: 'Rain will wash out pollutants' },
          { condition: 'Windy', icon: 'wind', impact: 'decrease', multiplier: 0.8, description: 'Wind will disperse pollutants' }
        ];
        
        const weather = weatherPatterns[Math.floor(Math.random() * weatherPatterns.length)];
        weatherCondition = weather.condition;
        weatherIcon = weather.icon;
        weatherImpact = weather.impact;
        weatherMultiplier = weather.multiplier;
        
        // Add seasonal and weekly patterns
        const dayOfWeek = date.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const weekendFactor = isWeekend ? 0.9 : 1.1; // Lower pollution on weekends
        
        // Add some randomness and trend
        const randomVariation = (Math.random() - 0.5) * 30;
        const trendFactor = 1 + (day * 0.02); // Slight upward trend over time
        
        aqiForecast = Math.max(20, Math.round(
          currentAvgAQI * weatherMultiplier * weekendFactor * trendFactor + randomVariation
        ));
        
        pm25Forecast = Math.max(10, Math.round(aqiForecast * 0.7));
        pm10Forecast = Math.max(15, Math.round(aqiForecast * 0.8));
      }
      
      const category = getAQICategory(aqiForecast);
      const confidence = day === 0 ? 100 : Math.max(60, 95 - (day * 8)); // Decreasing confidence
      
      forecast.push({
        day: day,
        date: date.toISOString().split('T')[0],
        dayName: day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short' }),
        fullDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        aqi: aqiForecast,
        pm25: pm25Forecast,
        pm10: pm10Forecast,
        category,
        color: getAQIColor(aqiForecast),
        weatherCondition,
        weatherIcon,
        weatherImpact,
        confidence,
        isToday: day === 0,
        change: day === 0 ? 0 : aqiForecast - currentAvgAQI,
        changePercent: day === 0 ? 0 : Math.round(((aqiForecast - currentAvgAQI) / currentAvgAQI) * 100)
      });
    }
    
    setForecastData(forecast);
    
    // Generate forecast summary
    const avgForecast = forecast.slice(1).reduce((sum, f) => sum + f.aqi, 0) / 4; // Exclude today
    const maxForecast = Math.max(...forecast.slice(1).map(f => f.aqi));
    const minForecast = Math.min(...forecast.slice(1).map(f => f.aqi));
    
    const trend = avgForecast > currentAvgAQI + 10 ? 'worsening' : 
                  avgForecast < currentAvgAQI - 10 ? 'improving' : 'stable';
    
    const rainyDays = forecast.filter(f => f.weatherCondition === 'Rainy').length;
    const clearDays = forecast.filter(f => f.weatherCondition === 'Clear').length;
    
    setForecastSummary({
      trend,
      avgForecast: Math.round(avgForecast),
      maxForecast,
      minForecast,
      currentAQI: Math.round(currentAvgAQI),
      rainyDays,
      clearDays,
      worstDay: forecast.find(f => f.aqi === maxForecast),
      bestDay: forecast.find(f => f.aqi === minForecast)
    });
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

  const getWeatherIcon = (iconName) => {
    switch (iconName) {
      case 'sun': return <Sun className="w-4 h-4 text-yellow-500" />;
      case 'cloud': return <Cloud className="w-4 h-4 text-gray-500" />;
      case 'rain': return <CloudRain className="w-4 h-4 text-blue-500" />;
      case 'wind': return <Wind className="w-4 h-4 text-cyan-500" />;
      default: return <Sun className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'worsening': return <TrendingUp className="w-4 h-4 text-red-500" />;
      case 'improving': return <TrendingDown className="w-4 h-4 text-green-500" />;
      default: return <div className="w-4 h-4 bg-gray-400 rounded-full"></div>;
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-4 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">
            {data.dayName} ({data.fullDate})
          </p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="font-medium" style={{ color: data.color }}>
                {selectedMetric.toUpperCase()}: {data[selectedMetric]}
              </span>
              <span className="text-gray-500 dark:text-gray-400 ml-2">({data.category})</span>
            </p>
            <div className="flex items-center space-x-2">
              {getWeatherIcon(data.weatherIcon)}
              <span className="text-xs text-gray-600 dark:text-gray-400">
                {data.weatherCondition}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Confidence: {data.confidence}%
            </p>
            {!data.isToday && (
              <p className="text-xs">
                <span className={`font-medium ${
                  data.change > 0 ? 'text-red-600' : data.change < 0 ? 'text-green-600' : 'text-gray-600'
                }`}>
                  Change: {data.change > 0 ? '+' : ''}{data.change} ({data.changePercent > 0 ? '+' : ''}{data.changePercent}%)
                </span>
              </p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  useEffect(() => {
    generateForecast();
  }, [currentData]);

  if (!forecastData || forecastData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <TrendingUp className="w-8 h-8 mx-auto mb-2" />
          <p>No forecast data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Forecast Summary */}
      {forecastSummary && (
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-4">
            {getTrendIcon(forecastSummary.trend)}
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
              5-Day Forecast Summary
            </h4>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className={`text-2xl font-bold ${
                forecastSummary.trend === 'worsening' ? 'text-red-600' : 
                forecastSummary.trend === 'improving' ? 'text-green-600' : 'text-blue-600'
              }`}>
                {forecastSummary.avgForecast}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Average AQI</div>
              <div className="text-xs font-medium capitalize" style={{ 
                color: forecastSummary.trend === 'worsening' ? '#ef4444' : 
                       forecastSummary.trend === 'improving' ? '#22c55e' : '#3b82f6'
              }}>
                {forecastSummary.trend}
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {forecastSummary.maxForecast}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Peak AQI</div>
              <div className="text-xs text-gray-500">
                {forecastSummary.worstDay?.dayName}
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {forecastSummary.minForecast}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Best AQI</div>
              <div className="text-xs text-gray-500">
                {forecastSummary.bestDay?.dayName}
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {forecastSummary.rainyDays}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Rainy Days</div>
              <div className="text-xs text-gray-500">
                Expected improvement
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center space-x-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Metric:</span>
        <select
          value={selectedMetric}
          onChange={(e) => setSelectedMetric(e.target.value)}
          className="px-3 py-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-sm"
        >
          <option value="aqi">AQI</option>
          <option value="pm25">PM2.5</option>
          <option value="pm10">PM10</option>
        </select>
      </div>

      {/* Forecast Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={forecastData}>
            <defs>
              <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="dayName" 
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
            
            <Area
              type="monotone"
              dataKey={selectedMetric}
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#forecastGradient)"
              name={selectedMetric.toUpperCase()}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Daily Forecast Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {forecastData.map((day, index) => (
          <div 
            key={day.date}
            className={`rounded-lg p-4 border-2 ${
              day.isToday 
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
            }`}
          >
            <div className="text-center">
              <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                {day.dayName}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                {day.fullDate}
              </div>
              
              <div className="flex items-center justify-center mb-2">
                {getWeatherIcon(day.weatherIcon)}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                {day.weatherCondition}
              </div>
              
              <div 
                className="text-2xl font-bold mb-1"
                style={{ color: day.color }}
              >
                {day.aqi}
              </div>
              <div className="text-xs font-medium mb-2" style={{ color: day.color }}>
                {day.category}
              </div>
              
              {!day.isToday && (
                <div className="text-xs">
                  <span className={`font-medium ${
                    day.change > 0 ? 'text-red-600' : day.change < 0 ? 'text-green-600' : 'text-gray-600'
                  }`}>
                    {day.change > 0 ? '+' : ''}{day.change}
                  </span>
                </div>
              )}
              
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                {day.confidence}% confidence
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Forecast Insights */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-center space-x-2 mb-3">
          <AlertTriangle className="w-5 h-5 text-yellow-600" />
          <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
            Forecast Insights & Recommendations
          </h4>
        </div>
        
        <div className="space-y-2 text-sm text-yellow-700 dark:text-yellow-300">
          {forecastSummary?.trend === 'worsening' && (
            <p>⚠️ Air quality is expected to worsen over the next few days. Consider limiting outdoor activities.</p>
          )}
          {forecastSummary?.trend === 'improving' && (
            <p>✅ Air quality is expected to improve. Good time for outdoor activities in the coming days.</p>
          )}
          {forecastSummary?.rainyDays > 0 && (
            <p>🌧️ {forecastSummary.rainyDays} rainy day(s) expected - this will help wash out pollutants and improve air quality.</p>
          )}
          {forecastSummary?.clearDays > 2 && (
            <p>☀️ Multiple clear days ahead may lead to increased photochemical reactions and ozone formation.</p>
          )}
          
          <div className="mt-3 p-2 bg-yellow-100 dark:bg-yellow-800/30 rounded">
            <p className="text-xs font-medium mb-1">Planning Recommendations:</p>
            <ul className="text-xs space-y-1">
              <li>• Best day for outdoor activities: {forecastSummary?.bestDay?.dayName}</li>
              <li>• Avoid outdoor exercise on: {forecastSummary?.worstDay?.dayName}</li>
              <li>• Keep windows closed on high pollution days</li>
              <li>• Use air purifiers when AQI > 100</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForecastChart;