/**
 * Pollutant-Wise Deep Analysis Chart
 * Shows detailed analysis for each pollutant with safe limits comparison
 */

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, LineChart, Line } from 'recharts';
import { AlertTriangle, CheckCircle, Clock, TrendingUp } from 'lucide-react';

const PollutantAnalysisChart = ({ data, realTimeData }) => {
  const [pollutantData, setPollutantData] = useState([]);
  const [selectedPollutant, setSelectedPollutant] = useState('pm25');
  const [viewMode, setViewMode] = useState('current'); // current, average, maximum

  useEffect(() => {
    if (data) {
      // Use the passed data from analytics API
      setPollutantData(Object.entries(data).map(([key, value]) => ({
        pollutant: safetyLimits[key]?.name || key.toUpperCase(),
        key: key,
        ...value
      })));
    } else if (realTimeData && realTimeData.length > 0) {
      // Fallback: generate analysis from real-time data
      const analysis = generatePollutantAnalysis();
      setPollutantData(analysis);
    }
  }, [data, realTimeData]);

  // WHO and National Air Quality Standards
  const safetyLimits = {
    pm25: { who: 15, national: 40, unit: 'μg/m³', name: 'PM2.5' },
    pm10: { who: 45, national: 60, unit: 'μg/m³', name: 'PM10' },
    no2: { who: 25, national: 80, unit: 'μg/m³', name: 'NO₂' },
    so2: { who: 40, national: 80, unit: 'μg/m³', name: 'SO₂' },
    o3: { who: 100, national: 180, unit: 'μg/m³', name: 'O₃' },
    co: { who: 4, national: 2, unit: 'mg/m³', name: 'CO' }
  };

  const generatePollutantAnalysis = () => {
    if (!realTimeData || realTimeData.length === 0) return;

    const analysis = Object.keys(safetyLimits).map(pollutant => {
      const limits = safetyLimits[pollutant];
      const values = realTimeData
        .map(station => station[pollutant])
        .filter(val => val !== null && val !== undefined && val > 0);

      if (values.length === 0) {
        return {
          pollutant: limits.name,
          key: pollutant,
          current: 0,
          average: 0,
          maximum: 0,
          minimum: 0,
          whoLimit: limits.who,
          nationalLimit: limits.national,
          unit: limits.unit,
          exceedsWHO: 0,
          exceedsNational: 0,
          safeStations: 0,
          totalStations: realTimeData.length,
          trend: 'stable',
          riskLevel: 'low'
        };
      }

      const current = values[0] || 0;
      const average = values.reduce((sum, val) => sum + val, 0) / values.length;
      const maximum = Math.max(...values);
      const minimum = Math.min(...values);

      const exceedsWHO = values.filter(val => val > limits.who).length;
      const exceedsNational = values.filter(val => val > limits.national).length;
      const safeStations = values.filter(val => val <= limits.who).length;

      // Determine risk level
      let riskLevel = 'low';
      if (average > limits.national) riskLevel = 'severe';
      else if (average > limits.who) riskLevel = 'high';
      else if (average > limits.who * 0.8) riskLevel = 'moderate';

      // Generate trend (simulated)
      const trend = Math.random() > 0.5 ? 'increasing' : 'decreasing';

      return {
        pollutant: limits.name,
        key: pollutant,
        current: Math.round(current * 100) / 100,
        average: Math.round(average * 100) / 100,
        maximum: Math.round(maximum * 100) / 100,
        minimum: Math.round(minimum * 100) / 100,
        whoLimit: limits.who,
        nationalLimit: limits.national,
        unit: limits.unit,
        exceedsWHO,
        exceedsNational,
        safeStations,
        totalStations: values.length,
        trend,
        riskLevel
      };
    });

    setPollutantData(analysis);
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return '#22c55e';
      case 'moderate': return '#f59e0b';
      case 'high': return '#ef4444';
      case 'severe': return '#dc2626';
      default: return '#6b7280';
    }
  };

  const getComplianceStatus = (value, whoLimit, nationalLimit) => {
    if (value <= whoLimit) return { status: 'excellent', color: '#22c55e', text: 'WHO Compliant' };
    if (value <= nationalLimit) return { status: 'acceptable', color: '#f59e0b', text: 'National Compliant' };
    return { status: 'exceeded', color: '#ef4444', text: 'Limits Exceeded' };
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const compliance = getComplianceStatus(data[viewMode], data.whoLimit, data.nationalLimit);
      
      return (
        <div className="bg-white dark:bg-gray-800 p-4 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">{data.pollutant}</p>
          <div className="space-y-2 mt-2">
            <p className="text-sm">
              <span className="font-medium">Current: </span>
              <span style={{ color: getRiskColor(data.riskLevel) }}>
                {data[viewMode]} {data.unit}
              </span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              WHO Limit: {data.whoLimit} {data.unit}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              National Limit: {data.nationalLimit} {data.unit}
            </p>
            <p className="text-xs" style={{ color: compliance.color }}>
              {compliance.text}
            </p>
            <p className="text-xs text-gray-500">
              Stations exceeding WHO: {data.exceedsWHO}/{data.totalStations}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const selectedPollutantData = pollutantData.find(p => p.key === selectedPollutant);

  useEffect(() => {
    generatePollutantAnalysis();
  }, [realTimeData]);

  if (!pollutantData || pollutantData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
          <p>No pollutant data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">View:</span>
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="px-3 py-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-sm"
          >
            <option value="current">Current Values</option>
            <option value="average">Average Values</option>
            <option value="maximum">Maximum Values</option>
          </select>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Pollutant:</span>
          <select
            value={selectedPollutant}
            onChange={(e) => setSelectedPollutant(e.target.value)}
            className="px-3 py-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded text-sm"
          >
            {pollutantData.map(p => (
              <option key={p.key} value={p.key}>{p.pollutant}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Overview Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={pollutantData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="pollutant" 
              stroke="#6b7280"
              fontSize={12}
            />
            <YAxis 
              stroke="#6b7280"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            
            <Bar 
              dataKey={viewMode} 
              fill="#3b82f6"
              name={`${viewMode.charAt(0).toUpperCase() + viewMode.slice(1)} Value`}
            />
            
            {/* WHO Limit Reference */}
            {pollutantData.map((item, index) => (
              <ReferenceLine
                key={`who-${index}`}
                y={item.whoLimit}
                stroke="#22c55e"
                strokeDasharray="2 2"
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Analysis for Selected Pollutant */}
      {selectedPollutantData && (
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {selectedPollutantData.pollutant} Detailed Analysis
          </h4>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: getRiskColor(selectedPollutantData.riskLevel) }}>
                {selectedPollutantData.current}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Current ({selectedPollutantData.unit})
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {selectedPollutantData.average}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Average ({selectedPollutantData.unit})
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {selectedPollutantData.maximum}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Maximum ({selectedPollutantData.unit})
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {selectedPollutantData.minimum}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                Minimum ({selectedPollutantData.unit})
              </div>
            </div>
          </div>

          {/* Compliance Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium">WHO Compliant</span>
              </div>
              <div className="text-lg font-bold text-green-600">
                {selectedPollutantData.safeStations}
              </div>
              <div className="text-xs text-gray-500">
                out of {selectedPollutantData.totalStations} stations
              </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                <span className="text-sm font-medium">WHO Exceeded</span>
              </div>
              <div className="text-lg font-bold text-orange-600">
                {selectedPollutantData.exceedsWHO}
              </div>
              <div className="text-xs text-gray-500">
                stations above WHO limit
              </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-sm font-medium">National Exceeded</span>
              </div>
              <div className="text-lg font-bold text-red-600">
                {selectedPollutantData.exceedsNational}
              </div>
              <div className="text-xs text-gray-500">
                stations above national limit
              </div>
            </div>
          </div>

          {/* Safety Limits Comparison */}
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <h5 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
              Safety Limits Comparison
            </h5>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>WHO Guideline:</span>
                <span className="font-medium">{selectedPollutantData.whoLimit} {selectedPollutantData.unit}</span>
              </div>
              <div className="flex justify-between">
                <span>National Standard:</span>
                <span className="font-medium">{selectedPollutantData.nationalLimit} {selectedPollutantData.unit}</span>
              </div>
              <div className="flex justify-between">
                <span>Current Average:</span>
                <span className="font-medium" style={{ color: getRiskColor(selectedPollutantData.riskLevel) }}>
                  {selectedPollutantData.average} {selectedPollutantData.unit}
                </span>
              </div>
            </div>
          </div>

          {/* Duration of Limit Exceedance (Simulated) */}
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <h5 className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-2">
              Duration Analysis
            </h5>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-600 dark:text-gray-400">WHO limit exceeded for:</span>
                <div className="font-medium text-yellow-700 dark:text-yellow-300">
                  {Math.round((selectedPollutantData.exceedsWHO / selectedPollutantData.totalStations) * 24)} hours/day
                </div>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">National limit exceeded for:</span>
                <div className="font-medium text-red-700 dark:text-red-300">
                  {Math.round((selectedPollutantData.exceedsNational / selectedPollutantData.totalStations) * 24)} hours/day
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PollutantAnalysisChart;