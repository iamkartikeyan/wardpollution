/**
 * Weather vs Pollution Correlation Chart
 * Shows scatter plots comparing weather parameters with pollution levels
 */

import React, { useState, useEffect } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Wind, Thermometer, Droplets, Eye } from 'lucide-react';

const WeatherCorrelationChart = ({ data }) => {
  const [correlationData, setCorrelationData] = useState([]);
  const [selectedCorrelation, setSelectedCorrelation] = useState('wind-aqi');
  const [correlationStats, setCorrelationStats] = useState(null);

  const correlationTypes = [
    { value: 'wind-aqi', label: 'Wind Speed vs AQI', xAxis: 'Wind Speed (km/h)', yAxis: 'AQI' },
    { value: 'humidity-pm25', label: 'Humidity vs PM2.5', xAxis: 'Humidity (%)', yAxis: 'PM2.5 (μg/m³)' },
    { value: 'temperature-aqi', label: 'Temperature vs AQI', xAxis: 'Temperature (°C)', yAxis: 'AQI' },
    { value: 'visibility-pm10', label: 'Visibility vs PM10', xAxis: 'Visibility (km)', yAxis: 'PM10 (μg/m³)' }
  ];

  const generateCorrelationData = () => {
    const dataPoints = [];
    
    // Generate 50 data points with realistic correlations
    for (let i = 0; i < 50; i++) {
      const baseAQI = 80 + Math.random() * 120; // AQI between 80-200
      
      // Generate weather data with correlations
      let windSpeed, humidity, temperature, visibility, pm25, pm10;
      
      // Wind speed inversely correlated with AQI
      windSpeed = Math.max(2, 25 - (baseAQI - 100) * 0.15 + Math.random() * 8);
      
      // Humidity positively correlated with PM2.5
      pm25 = Math.max(10, baseAQI * 0.7 + Math.random() * 20);
      humidity = Math.min(95, Math.max(20, 40 + pm25 * 0.8 + Math.random() * 20));
      
      // Temperature inversely correlated with AQI (winter pollution)
      temperature = Math.max(5, Math.min(40, 35 - (baseAQI - 100) * 0.1 + Math.random() * 15));
      
      // Visibility inversely correlated with PM10
      pm10 = Math.max(15, baseAQI * 0.8 + Math.random() * 25);
      visibility = Math.max(1, Math.min(15, 12 - pm10 * 0.08 + Math.random() * 3));

      dataPoints.push({
        id: i,
        aqi: Math.round(baseAQI),
        pm25: Math.round(pm25),
        pm10: Math.round(pm10),
        windSpeed: Math.round(windSpeed * 10) / 10,
        humidity: Math.round(humidity),
        temperature: Math.round(temperature * 10) / 10,
        visibility: Math.round(visibility * 10) / 10,
        category: getAQICategory(baseAQI),
        color: getAQIColor(baseAQI)
      });
    }

    setCorrelationData(dataPoints);
    calculateCorrelationStats(dataPoints);
  };

  const calculateCorrelationStats = (dataPoints) => {
    const correlations = {};
    
    correlationTypes.forEach(type => {
      const [xParam, yParam] = type.value.split('-');
      const xValues = dataPoints.map(d => getParameterValue(d, xParam));
      const yValues = dataPoints.map(d => getParameterValue(d, yParam));
      
      const correlation = calculatePearsonCorrelation(xValues, yValues);
      const strength = getCorrelationStrength(Math.abs(correlation));
      const direction = correlation > 0 ? 'positive' : 'negative';
      
      correlations[type.value] = {
        coefficient: Math.round(correlation * 1000) / 1000,
        strength,
        direction,
        interpretation: getCorrelationInterpretation(correlation, xParam, yParam)
      };
    });

    setCorrelationStats(correlations);
  };

  const getParameterValue = (dataPoint, param) => {
    switch (param) {
      case 'wind': return dataPoint.windSpeed;
      case 'humidity': return dataPoint.humidity;
      case 'temperature': return dataPoint.temperature;
      case 'visibility': return dataPoint.visibility;
      case 'aqi': return dataPoint.aqi;
      case 'pm25': return dataPoint.pm25;
      case 'pm10': return dataPoint.pm10;
      default: return 0;
    }
  };

  const calculatePearsonCorrelation = (x, y) => {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  };

  const getCorrelationStrength = (absCorr) => {
    if (absCorr >= 0.7) return 'Strong';
    if (absCorr >= 0.5) return 'Moderate';
    if (absCorr >= 0.3) return 'Weak';
    return 'Very Weak';
  };

  const getCorrelationInterpretation = (corr, xParam, yParam) => {
    const absCorr = Math.abs(corr);
    const direction = corr > 0 ? 'increases' : 'decreases';
    
    if (absCorr < 0.3) return 'No significant relationship observed';
    
    const paramNames = {
      wind: 'wind speed',
      humidity: 'humidity',
      temperature: 'temperature',
      visibility: 'visibility',
      aqi: 'AQI',
      pm25: 'PM2.5',
      pm10: 'PM10'
    };

    return `As ${paramNames[xParam]} increases, ${paramNames[yParam]} ${direction}`;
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

  const getChartData = () => {
    const [xParam, yParam] = selectedCorrelation.split('-');
    return correlationData.map(d => ({
      x: getParameterValue(d, xParam),
      y: getParameterValue(d, yParam),
      color: d.color,
      category: d.category,
      ...d
    }));
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const [xParam, yParam] = selectedCorrelation.split('-');
      
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              Data Point #{data.id + 1}
            </p>
            <p className="text-sm">
              <span className="font-medium">{correlationTypes.find(t => t.value === selectedCorrelation)?.xAxis}: </span>
              <span className="text-blue-600">{data.x}</span>
            </p>
            <p className="text-sm">
              <span className="font-medium">{correlationTypes.find(t => t.value === selectedCorrelation)?.yAxis}: </span>
              <span style={{ color: data.color }}>{data.y}</span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              AQI Category: {data.category}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const getWeatherIcon = (param) => {
    switch (param) {
      case 'wind': return <Wind className="w-4 h-4" />;
      case 'humidity': return <Droplets className="w-4 h-4" />;
      case 'temperature': return <Thermometer className="w-4 h-4" />;
      case 'visibility': return <Eye className="w-4 h-4" />;
      default: return null;
    }
  };

  useEffect(() => {
    generateCorrelationData();
  }, []);

  const chartData = getChartData();
  const currentStats = correlationStats?.[selectedCorrelation];
  const selectedType = correlationTypes.find(t => t.value === selectedCorrelation);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center space-x-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Correlation:</span>
        <select
          value={selectedCorrelation}
          onChange={(e) => setSelectedCorrelation(e.target.value)}
          className="px-3 py-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-sm"
        >
          {correlationTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </div>

      {/* Correlation Stats */}
      {currentStats && (
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
              Correlation Analysis
            </h4>
            <div className="flex items-center space-x-1">
              {getWeatherIcon(selectedCorrelation.split('-')[0])}
              <span className="text-xs text-gray-500">vs</span>
              {getWeatherIcon(selectedCorrelation.split('-')[1]) || <div className="w-4 h-4 bg-blue-500 rounded"></div>}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className={`text-2xl font-bold ${
                Math.abs(currentStats.coefficient) >= 0.5 ? 'text-red-600' : 
                Math.abs(currentStats.coefficient) >= 0.3 ? 'text-yellow-600' : 'text-green-600'
              }`}>
                {currentStats.coefficient}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Correlation Coefficient</div>
            </div>
            
            <div className="text-center">
              <div className={`text-lg font-bold ${
                currentStats.direction === 'positive' ? 'text-blue-600' : 'text-red-600'
              }`}>
                {currentStats.strength}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {currentStats.direction.charAt(0).toUpperCase() + currentStats.direction.slice(1)} Correlation
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-sm text-gray-700 dark:text-gray-300">
                {currentStats.interpretation}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scatter Plot */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              type="number"
              dataKey="x"
              name={selectedType?.xAxis}
              stroke="#6b7280"
              fontSize={12}
            />
            <YAxis 
              type="number"
              dataKey="y"
              name={selectedType?.yAxis}
              stroke="#6b7280"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            
            <Scatter 
              name={selectedType?.label}
              data={chartData}
              fill="#3b82f6"
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Correlation Insights */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-3">
          Weather-Pollution Insights
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700 dark:text-blue-300">
          <div>
            <h5 className="font-medium mb-2">Key Findings:</h5>
            <ul className="space-y-1 text-xs">
              <li>• Wind speed shows strong negative correlation with AQI</li>
              <li>• Higher humidity increases PM2.5 concentrations</li>
              <li>• Lower temperatures correlate with higher pollution</li>
              <li>• Reduced visibility indicates higher PM10 levels</li>
            </ul>
          </div>
          
          <div>
            <h5 className="font-medium mb-2">Meteorological Factors:</h5>
            <ul className="space-y-1 text-xs">
              <li>• Wind disperses pollutants effectively</li>
              <li>• Temperature inversions trap pollutants</li>
              <li>• Humidity affects particle formation</li>
              <li>• Atmospheric stability influences dispersion</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeatherCorrelationChart;