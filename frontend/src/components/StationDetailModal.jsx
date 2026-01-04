/**
 * Station Detail Modal Component
 * Shows detailed information, charts, and historical data for a station
 */

import { useState, useEffect } from 'react';
import { X, MapPin, Clock, TrendingUp, AlertTriangle, Thermometer } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

const StationDetailModal = ({ station, isOpen, onClose }) => {
  const [stationDetails, setStationDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (isOpen && station) {
      fetchStationDetails();
    }
  }, [isOpen, station]);

  const fetchStationDetails = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/v1/realtime/station/${station.id}`);
      const data = await response.json();
      
      if (data.success) {
        setStationDetails(data.data);
      }
    } catch (error) {
      console.error('Error fetching station details:', error);
    } finally {
      setLoading(false);
    }
  };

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

  const getHealthRecommendations = (aqi) => {
    if (aqi <= 50) return ['Air quality is good', 'Ideal for outdoor activities', 'No health concerns'];
    if (aqi <= 100) return ['Air quality is acceptable', 'Sensitive individuals should limit outdoor activities', 'Generally safe for most people'];
    if (aqi <= 200) return ['Unhealthy for sensitive groups', 'Limit prolonged outdoor activities', 'Consider wearing masks outdoors'];
    if (aqi <= 300) return ['Unhealthy air quality', 'Avoid outdoor activities', 'Keep windows closed', 'Use air purifiers indoors'];
    if (aqi <= 400) return ['Very unhealthy air', 'Stay indoors', 'Avoid all outdoor activities', 'Seek medical attention if experiencing symptoms'];
    return ['Hazardous air quality', 'Emergency conditions', 'Stay indoors at all times', 'Seek immediate medical attention if needed'];
  };

  if (!isOpen || !station) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 dark:bg-black dark:bg-opacity-80 z-[10000] flex items-center justify-center p-4 backdrop-blur-md transition-all duration-300">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-gray-200 dark:border-gray-700 transform transition-all duration-300 scale-100">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-white text-xl font-bold shadow-lg"
                style={{ backgroundColor: getAQIColor(station.aqi) }}
              >
                {station.aqi}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{station.location_name}</h2>
                <p className="text-blue-100 dark:text-blue-200 flex items-center space-x-2">
                  <MapPin className="w-4 h-4" />
                  <span>{station.latitude?.toFixed(4)}, {station.longitude?.toFixed(4)}</span>
                </p>
                <p className="text-blue-100 dark:text-blue-200 flex items-center space-x-2 mt-1">
                  <Clock className="w-4 h-4" />
                  <span>Updated: {new Date(station.timestamp).toLocaleString()}</span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'trends', label: '24h Trends' },
              { id: 'pollutants', label: 'Pollutant Breakdown' },
              { id: 'health', label: 'Health Advisory' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh] bg-white dark:bg-gray-800">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
              <span className="ml-3 text-gray-600 dark:text-gray-400">Loading station details...</span>
            </div>
          ) : (
            <>
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Current Status */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">Air Quality Index</h3>
                        <TrendingUp className="w-5 h-5 text-gray-400" />
                      </div>
                      <div className="text-3xl font-bold" style={{ color: getAQIColor(station.aqi) }}>
                        {station.aqi}
                      </div>
                      <div className="text-sm text-gray-600">{getAQICategory(station.aqi)}</div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">PM2.5</h3>
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                      </div>
                      <div className="text-3xl font-bold text-gray-900">
                        {station.pm25 || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-600">μg/m³</div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">PM10</h3>
                        <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                      </div>
                      <div className="text-3xl font-bold text-gray-900">
                        {station.pm10 || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-600">μg/m³</div>
                    </div>
                  </div>

                  {/* Additional Pollutants */}
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-4">Other Pollutants</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {stationDetails?.pollutantData?.slice(2).map((pollutant) => (
                        <div key={pollutant.name} className="bg-white border border-gray-200 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-700">{pollutant.name}</span>
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: pollutant.color }}
                            ></div>
                          </div>
                          <div className="text-lg font-bold text-gray-900">
                            {pollutant.value.toFixed(1)}
                          </div>
                          <div className="text-xs text-gray-500">
                            {pollutant.name === 'CO' ? 'mg/m³' : 'μg/m³'}
                          </div>
                        </div>
                      )) || []}
                    </div>
                  </div>
                </div>
              )}

              {/* Trends Tab */}
              {activeTab === 'trends' && stationDetails?.hourlyData && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-4">24-Hour AQI Trend</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={stationDetails.hourlyData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="timestamp" 
                            tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          />
                          <YAxis />
                          <Tooltip 
                            labelFormatter={(value) => new Date(value).toLocaleString()}
                            formatter={(value, name) => [value, name.toUpperCase()]}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="aqi" 
                            stroke="#3b82f6" 
                            strokeWidth={2}
                            dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-4">PM2.5 Trend</h3>
                      <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={stationDetails.hourlyData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="timestamp" 
                              tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit' })}
                            />
                            <YAxis />
                            <Tooltip />
                            <Line type="monotone" dataKey="pm25" stroke="#ef4444" strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900 mb-4">PM10 Trend</h3>
                      <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={stationDetails.hourlyData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="timestamp" 
                              tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit' })}
                            />
                            <YAxis />
                            <Tooltip />
                            <Line type="monotone" dataKey="pm10" stroke="#f59e0b" strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pollutants Tab */}
              {activeTab === 'pollutants' && stationDetails?.pollutantData && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-4">Pollutant Distribution</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={stationDetails.pollutantData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {stationDetails.pollutantData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900 mb-4">Pollutant Levels</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={stationDetails.pollutantData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="value" fill="#3b82f6" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900 mb-4">Pollutant Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {stationDetails.pollutantData.map((pollutant) => (
                        <div key={pollutant.name} className="bg-white border border-gray-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-gray-900">{pollutant.name}</h4>
                            <div 
                              className="w-4 h-4 rounded-full"
                              style={{ backgroundColor: pollutant.color }}
                            ></div>
                          </div>
                          <div className="text-2xl font-bold text-gray-900 mb-1">
                            {pollutant.value.toFixed(1)}
                          </div>
                          <div className="text-sm text-gray-600">
                            {pollutant.name === 'CO' ? 'mg/m³' : 'μg/m³'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Health Tab */}
              {activeTab === 'health' && (
                <div className="space-y-6">
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6">
                    <div className="flex items-center space-x-3 mb-4">
                      <AlertTriangle className="w-6 h-6 text-blue-600" />
                      <h3 className="text-lg font-semibold text-gray-900">Health Advisory</h3>
                    </div>
                    <div className="space-y-2">
                      {getHealthRecommendations(station.aqi).map((recommendation, index) => (
                        <div key={index} className="flex items-start space-x-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0"></div>
                          <p className="text-gray-700">{recommendation}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <h4 className="font-semibold text-gray-900 mb-3">Sensitive Groups</h4>
                      <ul className="space-y-2 text-sm text-gray-600">
                        <li>• Children and elderly</li>
                        <li>• People with respiratory conditions</li>
                        <li>• People with heart disease</li>
                        <li>• Pregnant women</li>
                        <li>• Outdoor workers</li>
                      </ul>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <h4 className="font-semibold text-gray-900 mb-3">Protective Measures</h4>
                      <ul className="space-y-2 text-sm text-gray-600">
                        <li>• Use N95 masks outdoors</li>
                        <li>• Keep windows closed</li>
                        <li>• Use air purifiers indoors</li>
                        <li>• Avoid outdoor exercise</li>
                        <li>• Stay hydrated</li>
                      </ul>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Thermometer className="w-5 h-5 text-yellow-600" />
                      <h4 className="font-semibold text-yellow-800">Current Risk Level</h4>
                    </div>
                    <p className="text-yellow-700">
                      Based on current AQI of {station.aqi}, the air quality is considered{' '}
                      <span className="font-semibold">{getAQICategory(station.aqi)}</span>.
                      {station.aqi > 100 && ' Take necessary precautions when going outdoors.'}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default StationDetailModal;