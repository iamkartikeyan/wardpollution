/**
 * Station Sidebar Component
 * Displays all stations with AQI data and clickable details
 */

import { useState } from 'react';
import { MapPin, TrendingUp, TrendingDown, Minus, ChevronRight } from 'lucide-react';

const StationSidebar = ({ 
  stations = [], 
  onStationClick,
  selectedStation 
}) => {
  const [sortBy, setSortBy] = useState('aqi'); // 'aqi', 'name', 'category'
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const getAQIColor = (aqi) => {
    if (aqi <= 50) return '#22c55e';
    if (aqi <= 100) return '#84cc16';
    if (aqi <= 200) return '#f59e0b';
    if (aqi <= 300) return '#ef4444';
    if (aqi <= 400) return '#dc2626';
    return '#7c3aed';
  };

  const getAQICategory = (aqi) => {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Satisfactory';
    if (aqi <= 200) return 'Moderate';
    if (aqi <= 300) return 'Poor';
    if (aqi <= 400) return 'Very Poor';
    return 'Severe';
  };

  const getTrendIcon = (aqi) => {
    // Simulate trend based on AQI value (in real app, compare with previous reading)
    const trend = Math.random() > 0.5 ? 'up' : Math.random() > 0.3 ? 'down' : 'stable';
    if (trend === 'up') return <TrendingUp className="w-3 h-3 text-red-500" />;
    if (trend === 'down') return <TrendingDown className="w-3 h-3 text-green-500" />;
    return <Minus className="w-3 h-3 text-gray-400" />;
  };

  // Filter and sort stations
  const filteredStations = stations
    .filter(station => {
      const matchesSearch = station.location_name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'all' || getAQICategory(station.aqi).toLowerCase() === filterCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'aqi':
          return b.aqi - a.aqi; // Highest AQI first
        case 'name':
          return a.location_name.localeCompare(b.location_name);
        case 'category':
          return getAQICategory(b.aqi).localeCompare(getAQICategory(a.aqi));
        default:
          return 0;
      }
    });

  const categoryStats = stations.reduce((acc, station) => {
    const category = getAQICategory(station.aqi);
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {});

  console.log('🔍 Sidebar rendering with', stations.length, 'stations');
  console.log('📋 Stations data:', stations.slice(0, 2)); // Show first 2 stations for debugging

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white dark:bg-gray-800 shadow-2xl z-[9999] flex flex-col border-l-4 border-blue-500 dark:border-blue-400 transition-colors duration-200">
      {/* Header */}
      <div className="bg-blue-600 dark:bg-blue-700 text-white p-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Air Quality Stations</h2>
          <p className="text-blue-100 dark:text-blue-200 text-sm">{stations.length} stations monitored</p>
        </div>
        {/* Remove close button since sidebar is always visible */}
      </div>

      {/* Stats Overview */}
      <div className="p-4 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
        <div className="grid grid-cols-3 gap-2 text-xs">
          {Object.entries(categoryStats).map(([category, count]) => (
            <div key={category} className="text-center">
              <div 
                className="w-3 h-3 rounded-full mx-auto mb-1"
                style={{ backgroundColor: getAQIColor(category === 'Good' ? 25 : category === 'Satisfactory' ? 75 : category === 'Moderate' ? 150 : category === 'Poor' ? 250 : category === 'Very Poor' ? 350 : 450) }}
              />
              <div className="font-medium text-gray-900 dark:text-white">{count}</div>
              <div className="text-gray-600 dark:text-gray-400">{category}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-600 space-y-3">
        {/* Search */}
        <input
          type="text"
          placeholder="Search stations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
        />

        {/* Filters */}
        <div className="flex space-x-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="aqi">Sort by AQI</option>
            <option value="name">Sort by Name</option>
            <option value="category">Sort by Category</option>
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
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
      </div>

      {/* Station List */}
      <div className="flex-1 overflow-y-auto">
        {filteredStations.length === 0 ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400">
            <MapPin className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
            <p>No stations found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-600">
            {filteredStations.map((station) => {
              const category = getAQICategory(station.aqi);
              const color = getAQIColor(station.aqi);
              const isSelected = selectedStation?.id === station.id;

              return (
                <div
                  key={station.id}
                  onClick={() => onStationClick(station)}
                  className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                    isSelected ? 'bg-blue-50 dark:bg-blue-900/20 border-r-4 border-blue-500 dark:border-blue-400' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900 dark:text-white text-sm truncate flex-1">
                      {station.location_name}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500 ml-2" />
                  </div>

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                        style={{ backgroundColor: color }}
                      >
                        {station.aqi}
                      </div>
                      <div>
                        <div className="text-xs font-medium" style={{ color }}>
                          {category}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center space-x-1">
                          {getTrendIcon(station.aqi)}
                          <span>AQI</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <div>
                      <span className="font-medium">PM2.5:</span> {station.pm25 || 'N/A'}
                    </div>
                    <div>
                      <span className="font-medium">PM10:</span> {station.pm10 || 'N/A'}
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Updated: {new Date(station.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
        <div className="text-xs text-gray-600 dark:text-gray-400 text-center">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};

export default StationSidebar;