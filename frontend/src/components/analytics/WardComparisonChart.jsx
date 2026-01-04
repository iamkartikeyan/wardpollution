/**
 * Ward-Wise AQI Comparison Chart
 * Shows table and bar chart displaying ward/area comparison
 */

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { MapPin, TrendingUp, TrendingDown, ArrowUpDown, Filter, Search } from 'lucide-react';

const WardComparisonChart = ({ data, timeRange }) => {
  const [comparisonData, setComparisonData] = useState([]);
  const [sortBy, setSortBy] = useState('aqi'); // aqi, name, category
  const [sortOrder, setSortOrder] = useState('desc'); // asc, desc
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('chart'); // chart, table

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

  const getCategoryFrequency = (aqi) => {
    // Simulate category frequency based on AQI
    const category = getAQICategory(aqi);
    const baseFreq = {
      'Good': 20,
      'Satisfactory': 25,
      'Moderate': 30,
      'Poor': 15,
      'Very Poor': 8,
      'Severe': 2
    };
    
    // Adjust frequency based on current AQI
    const adjustment = Math.random() * 20 - 10; // ±10% variation
    return Math.max(0, Math.round(baseFreq[category] + adjustment));
  };

  const generateComparisonData = () => {
    if (!data || data.length === 0) return;

    const comparison = data.map((station, index) => {
      const category = getAQICategory(station.aqi);
      const categoryFreq = getCategoryFrequency(station.aqi);
      
      // Generate trend (simulated)
      const trendValue = (Math.random() - 0.5) * 20; // ±10 AQI change
      const trend = trendValue > 2 ? 'increasing' : trendValue < -2 ? 'decreasing' : 'stable';
      
      // Calculate pollution score (weighted average of pollutants)
      const pollutionScore = Math.round(
        (station.aqi * 0.4) + 
        ((station.pm25 || 0) * 0.25) + 
        ((station.pm10 || 0) * 0.2) + 
        ((station.no2 || 0) * 0.1) + 
        ((station.o3 || 0) * 0.05)
      );

      return {
        id: station.id,
        name: station.location_name,
        shortName: station.location_name.split(',')[0], // First part for display
        aqi: station.aqi,
        category,
        categoryFreq,
        color: getAQIColor(station.aqi),
        pm25: station.pm25 || 0,
        pm10: station.pm10 || 0,
        no2: station.no2 || 0,
        co: station.co || 0,
        o3: station.o3 || 0,
        so2: station.so2 || 0,
        trend,
        trendValue: Math.round(trendValue),
        pollutionScore,
        rank: index + 1,
        latitude: station.latitude,
        longitude: station.longitude,
        lastUpdated: station.timestamp
      };
    });

    setComparisonData(comparison);
  };

  const getFilteredAndSortedData = () => {
    let filtered = comparisonData.filter(station => {
      const matchesSearch = station.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'all' || station.category.toLowerCase() === filterCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });

    // Sort data
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'category':
          aVal = a.category;
          bVal = b.category;
          break;
        case 'trend':
          aVal = a.trendValue;
          bVal = b.trendValue;
          break;
        case 'pollutionScore':
          aVal = a.pollutionScore;
          bVal = b.pollutionScore;
          break;
        default: // aqi
          aVal = a.aqi;
          bVal = b.aqi;
      }

      if (typeof aVal === 'string') {
        return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      
      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });

    // Update ranks
    filtered.forEach((station, index) => {
      station.rank = index + 1;
    });

    return filtered;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-4 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-w-xs">
          <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">{data.name}</p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="font-medium" style={{ color: data.color }}>AQI: {data.aqi}</span>
              <span className="text-gray-500 dark:text-gray-400 ml-2">({data.category})</span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              PM2.5: {data.pm25} • PM10: {data.pm10}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Pollution Score: {data.pollutionScore}
            </p>
            <p className="text-xs">
              <span className={`font-medium ${
                data.trend === 'increasing' ? 'text-red-600' : 
                data.trend === 'decreasing' ? 'text-green-600' : 'text-gray-600'
              }`}>
                Trend: {data.trend} ({data.trendValue > 0 ? '+' : ''}{data.trendValue})
              </span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="w-4 h-4 text-red-500" />;
      case 'decreasing':
        return <TrendingDown className="w-4 h-4 text-green-500" />;
      default:
        return <ArrowUpDown className="w-4 h-4 text-gray-400" />;
    }
  };

  useEffect(() => {
    generateComparisonData();
  }, [data]);

  const filteredData = getFilteredAndSortedData();

  if (!comparisonData || comparisonData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <MapPin className="w-8 h-8 mx-auto mb-2" />
          <p>No station data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">View:</span>
          <div className="flex space-x-1">
            <button
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1 text-xs rounded ${
                viewMode === 'chart' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
              }`}
            >
              Chart
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-xs rounded ${
                viewMode === 'table' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
              }`}
            >
              Table
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Search className="w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search stations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3 py-1 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-1 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded"
          >
            <option value="all">All Categories</option>
            <option value="good">Good</option>
            <option value="satisfactory">Satisfactory</option>
            <option value="moderate">Moderate</option>
            <option value="poor">Poor</option>
            <option value="very poor">Very Poor</option>
            <option value="severe">Severe</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-700 dark:text-gray-300">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded"
          >
            <option value="aqi">AQI</option>
            <option value="name">Name</option>
            <option value="category">Category</option>
            <option value="pollutionScore">Pollution Score</option>
            <option value="trend">Trend</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded"
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Chart View */}
      {viewMode === 'chart' && (
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredData.slice(0, 15)} margin={{ bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="shortName" 
                stroke="#6b7280"
                fontSize={10}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                stroke="#6b7280"
                fontSize={12}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              
              <Bar dataKey="aqi" name="AQI" radius={[2, 2, 0, 0]}>
                {filteredData.slice(0, 15).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Rank</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Station</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">AQI</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Category</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">PM2.5</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">PM10</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Trend</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
              {filteredData.map((station) => (
                <tr key={station.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">
                    #{station.rank}
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {station.shortName}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">
                        {station.name}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span 
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: station.color }}
                    >
                      {station.aqi}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {station.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-900 dark:text-white">
                    {station.pm25}
                  </td>
                  <td className="px-4 py-3 text-gray-900 dark:text-white">
                    {station.pm10}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-1">
                      {getTrendIcon(station.trend)}
                      <span className={`text-xs ${
                        station.trend === 'increasing' ? 'text-red-600' : 
                        station.trend === 'decreasing' ? 'text-green-600' : 'text-gray-600'
                      }`}>
                        {station.trendValue > 0 ? '+' : ''}{station.trendValue}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">
                    {station.pollutionScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Most Polluted</div>
          <div className="text-lg font-bold text-red-600">
            {filteredData[0]?.shortName || 'N/A'}
          </div>
          <div className="text-xs text-gray-500">
            AQI: {filteredData[0]?.aqi || 'N/A'}
          </div>
        </div>
        
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Cleanest</div>
          <div className="text-lg font-bold text-green-600">
            {filteredData[filteredData.length - 1]?.shortName || 'N/A'}
          </div>
          <div className="text-xs text-gray-500">
            AQI: {filteredData[filteredData.length - 1]?.aqi || 'N/A'}
          </div>
        </div>
        
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Average AQI</div>
          <div className="text-lg font-bold text-blue-600">
            {Math.round(filteredData.reduce((sum, s) => sum + s.aqi, 0) / filteredData.length) || 0}
          </div>
          <div className="text-xs text-gray-500">
            Across {filteredData.length} stations
          </div>
        </div>
        
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Unhealthy</div>
          <div className="text-lg font-bold text-red-600">
            {filteredData.filter(s => s.aqi > 200).length}
          </div>
          <div className="text-xs text-gray-500">
            Stations (AQI > 200)
          </div>
        </div>
      </div>
    </div>
  );
};

export default WardComparisonChart;