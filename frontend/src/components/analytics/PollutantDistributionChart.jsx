/**
 * Pollutant Contribution Distribution Chart
 * Shows pie/donut chart with percentage contribution of each pollutant
 */

import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PieChart as PieChartIcon, BarChart3, Target, AlertCircle } from 'lucide-react';

const PollutantDistributionChart = ({ data, realTimeData }) => {
  const [distributionData, setDistributionData] = useState([]);
  const [dominantPollutant, setDominantPollutant] = useState(null);
  const [chartType, setChartType] = useState('pie'); // pie, donut, bar
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (data && Array.isArray(data)) {
      // Use the passed data from analytics API
      setDistributionData(data);
      // Find dominant pollutant
      const dominant = data.reduce((max, current) => 
        current.value > max.value ? current : max
      );
      setDominantPollutant(dominant);
    } else if (realTimeData && realTimeData.length > 0) {
      // Fallback: generate distribution from real-time data
      generateDistributionData();
    }
  }, [data, realTimeData]);

  // Color scheme for pollutants
  const pollutantColors = {
    pm25: '#ef4444',
    pm10: '#f59e0b',
    no2: '#3b82f6',
    co: '#10b981',
    o3: '#8b5cf6',
    so2: '#f97316'
  };

  const pollutantNames = {
    pm25: 'PM2.5',
    pm10: 'PM10',
    no2: 'NO₂',
    co: 'CO',
    o3: 'O₃',
    so2: 'SO₂'
  };

  const generateDistributionData = () => {
    if (!realTimeData || realTimeData.length === 0) return;

    setLoading(true);

    try {
      // Calculate average values for each pollutant across all stations
      const pollutantSums = {
        pm25: 0,
        pm10: 0,
        no2: 0,
        co: 0,
        o3: 0,
        so2: 0
      };

      const pollutantCounts = {
        pm25: 0,
        pm10: 0,
        no2: 0,
        co: 0,
        o3: 0,
        so2: 0
      };

      // Sum up all pollutant values
      realTimeData.forEach(station => {
        Object.keys(pollutantSums).forEach(pollutant => {
          const value = station[pollutant];
          if (value !== null && value !== undefined && value > 0) {
            pollutantSums[pollutant] += value;
            pollutantCounts[pollutant]++;
          }
        });
      });

      // Calculate averages
      const pollutantAverages = {};
      Object.keys(pollutantSums).forEach(pollutant => {
        pollutantAverages[pollutant] = pollutantCounts[pollutant] > 0 
          ? pollutantSums[pollutant] / pollutantCounts[pollutant] 
          : 0;
      });

      // Normalize values for percentage calculation
      // Convert CO from mg/m³ to μg/m³ for comparison (multiply by 1000)
      const normalizedValues = {
        pm25: pollutantAverages.pm25,
        pm10: pollutantAverages.pm10,
        no2: pollutantAverages.no2,
        co: pollutantAverages.co * 1000, // Convert mg/m³ to μg/m³
        o3: pollutantAverages.o3,
        so2: pollutantAverages.so2
      };

      // Calculate total for percentage
      const total = Object.values(normalizedValues).reduce((sum, val) => sum + val, 0);

      // Create distribution data
      const distribution = Object.keys(normalizedValues)
        .map(pollutant => ({
          name: pollutantNames[pollutant],
          key: pollutant,
          value: normalizedValues[pollutant],
          percentage: total > 0 ? Math.round((normalizedValues[pollutant] / total) * 100) : 0,
          color: pollutantColors[pollutant],
          originalValue: pollutantAverages[pollutant],
          unit: pollutant === 'co' ? 'mg/m³' : 'μg/m³',
          stationCount: pollutantCounts[pollutant]
        }))
        .filter(item => item.value > 0)
        .sort((a, b) => b.percentage - a.percentage);

      setDistributionData(distribution);

      // Identify dominant pollutant
      if (distribution.length > 0) {
        const dominant = distribution[0];
        setDominantPollutant({
          ...dominant,
          isDominant: dominant.percentage > 30, // Consider dominant if >30%
          isSignificant: dominant.percentage > 20 // Consider significant if >20%
        });
      }

    } catch (error) {
      console.error('Error generating distribution data:', error);
    } finally {
      setLoading(false);
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">{data.name}</p>
          <div className="space-y-1 mt-2">
            <p className="text-sm">
              <span className="font-medium" style={{ color: data.color }}>
                {data.percentage}%
              </span>
              <span className="text-gray-500 dark:text-gray-400 ml-2">of total</span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Average: {data.originalValue.toFixed(1)} {data.unit}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Stations: {data.stationCount}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    if (percent < 5) return null; // Don't show labels for small slices
    
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={12}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  useEffect(() => {
    generateDistributionData();
  }, [realTimeData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!distributionData || distributionData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <PieChartIcon className="w-8 h-8 mx-auto mb-2" />
          <p>No distribution data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Chart Type:</span>
          <div className="flex space-x-1">
            <button
              onClick={() => setChartType('pie')}
              className={`px-3 py-1 text-xs rounded ${
                chartType === 'pie' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Pie
            </button>
            <button
              onClick={() => setChartType('donut')}
              className={`px-3 py-1 text-xs rounded ${
                chartType === 'donut' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Donut
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`px-3 py-1 text-xs rounded ${
                chartType === 'bar' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Bar
            </button>
          </div>
        </div>

        {/* Dominant Pollutant Indicator */}
        {dominantPollutant && (
          <div className="flex items-center space-x-2 px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-lg">
            <Target className="w-4 h-4" style={{ color: dominantPollutant.color }} />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Dominant: {dominantPollutant.name} ({dominantPollutant.percentage}%)
            </span>
          </div>
        )}
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={distributionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="name" 
                stroke="#6b7280"
                fontSize={12}
              />
              <YAxis 
                stroke="#6b7280"
                fontSize={12}
                label={{ value: 'Percentage (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="percentage" fill="#3b82f6">
                {distributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <PieChart>
              <Pie
                data={distributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={CustomLabel}
                outerRadius={chartType === 'donut' ? 80 : 90}
                innerRadius={chartType === 'donut' ? 40 : 0}
                fill="#8884d8"
                dataKey="percentage"
              >
                {distributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                verticalAlign="bottom" 
                height={36}
                formatter={(value, entry) => (
                  <span style={{ color: entry.color }}>{value}</span>
                )}
              />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {distributionData.map((pollutant, index) => (
          <div 
            key={pollutant.key}
            className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 border-l-4"
            style={{ borderLeftColor: pollutant.color }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {pollutant.name}
              </span>
              {index === 0 && dominantPollutant?.isDominant && (
                <Target className="w-3 h-3" style={{ color: pollutant.color }} />
              )}
            </div>
            <div className="text-lg font-bold" style={{ color: pollutant.color }}>
              {pollutant.percentage}%
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">
              {pollutant.originalValue.toFixed(1)} {pollutant.unit}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500">
              {pollutant.stationCount} stations
            </div>
          </div>
        ))}
      </div>

      {/* Dominant Pollutant Analysis */}
      {dominantPollutant && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-3">
            <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200">
              Dominant Pollutant Analysis
            </h4>
          </div>
          
          <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
            <p>
              <strong>{dominantPollutant.name}</strong> is the {dominantPollutant.isDominant ? 'dominant' : 'primary'} 
              pollutant, contributing <strong>{dominantPollutant.percentage}%</strong> to the overall pollution load.
            </p>
            
            <p>
              Average concentration: <strong>{dominantPollutant.originalValue.toFixed(1)} {dominantPollutant.unit}</strong> 
              across {dominantPollutant.stationCount} monitoring stations.
            </p>

            {/* Health Impact */}
            <div className="mt-3 p-2 bg-blue-100 dark:bg-blue-800/30 rounded">
              <p className="text-xs font-medium mb-1">Health Impact:</p>
              <p className="text-xs">
                {dominantPollutant.key === 'pm25' && "Fine particles that can penetrate deep into lungs and bloodstream."}
                {dominantPollutant.key === 'pm10' && "Coarse particles that can cause respiratory irritation."}
                {dominantPollutant.key === 'no2' && "Can cause respiratory problems and reduce lung function."}
                {dominantPollutant.key === 'co' && "Reduces oxygen delivery to organs and tissues."}
                {dominantPollutant.key === 'o3' && "Ground-level ozone can cause breathing difficulties."}
                {dominantPollutant.key === 'so2' && "Can cause respiratory symptoms and worsen asthma."}
              </p>
            </div>

            {/* Recommendations */}
            <div className="mt-2 p-2 bg-blue-100 dark:bg-blue-800/30 rounded">
              <p className="text-xs font-medium mb-1">Recommendations:</p>
              <p className="text-xs">
                {dominantPollutant.key === 'pm25' && "Focus on vehicular emissions control and industrial regulations."}
                {dominantPollutant.key === 'pm10' && "Address construction dust and road dust management."}
                {dominantPollutant.key === 'no2' && "Implement traffic management and promote cleaner transportation."}
                {dominantPollutant.key === 'co' && "Improve vehicle emission standards and traffic flow."}
                {dominantPollutant.key === 'o3' && "Control NOx and VOC emissions, especially during sunny days."}
                {dominantPollutant.key === 'so2' && "Regulate industrial emissions and fuel quality standards."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PollutantDistributionChart;