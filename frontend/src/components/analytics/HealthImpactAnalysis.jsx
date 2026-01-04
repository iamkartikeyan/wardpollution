/**
 * Health Impact Analysis Component
 * Shows risk classification and health advisory indicators
 */

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Heart, Users, Baby, Shield, AlertTriangle, Activity } from 'lucide-react';

const HealthImpactAnalysis = ({ data, realTimeData, timeRange }) => {
  const [healthData, setHealthData] = useState(null);
  const [riskGroups, setRiskGroups] = useState([]);
  const [unsafeDays, setUnsafeDays] = useState(null);

  const generateHealthAnalysis = () => {
    if (!realTimeData || realTimeData.length === 0) return;

    // Calculate average AQI
    const avgAQI = realTimeData.reduce((sum, station) => sum + station.aqi, 0) / realTimeData.length;
    
    // Risk classification for different groups
    const riskClassification = [
      {
        group: 'General Population',
        icon: 'users',
        risk: getRiskLevel(avgAQI, 'general'),
        color: getRiskColor(getRiskLevel(avgAQI, 'general')),
        description: getHealthDescription(avgAQI, 'general'),
        recommendations: getRecommendations(avgAQI, 'general'),
        affectedPopulation: 100
      },
      {
        group: 'Children',
        icon: 'baby',
        risk: getRiskLevel(avgAQI, 'children'),
        color: getRiskColor(getRiskLevel(avgAQI, 'children')),
        description: getHealthDescription(avgAQI, 'children'),
        recommendations: getRecommendations(avgAQI, 'children'),
        affectedPopulation: 25
      },
      {
        group: 'Elderly (65+)',
        icon: 'users',
        risk: getRiskLevel(avgAQI, 'elderly'),
        color: getRiskColor(getRiskLevel(avgAQI, 'elderly')),
        description: getHealthDescription(avgAQI, 'elderly'),
        recommendations: getRecommendations(avgAQI, 'elderly'),
        affectedPopulation: 15
      },
      {
        group: 'Respiratory Patients',
        icon: 'heart',
        risk: getRiskLevel(avgAQI, 'respiratory'),
        color: getRiskColor(getRiskLevel(avgAQI, 'respiratory')),
        description: getHealthDescription(avgAQI, 'respiratory'),
        recommendations: getRecommendations(avgAQI, 'respiratory'),
        affectedPopulation: 12
      }
    ];

    setRiskGroups(riskClassification);

    // Calculate unsafe days based on time range
    const unsafeDaysData = calculateUnsafeDays(realTimeData, timeRange);
    setUnsafeDays(unsafeDaysData);

    // Overall health impact
    const healthImpact = {
      overallRisk: getRiskLevel(avgAQI, 'general'),
      avgAQI: Math.round(avgAQI),
      stationsAbove100: realTimeData.filter(s => s.aqi > 100).length,
      stationsAbove200: realTimeData.filter(s => s.aqi > 200).length,
      stationsAbove300: realTimeData.filter(s => s.aqi > 300).length,
      totalStations: realTimeData.length
    };

    setHealthData(healthImpact);
  };

  const getRiskLevel = (aqi, group) => {
    const thresholds = {
      general: { low: 50, moderate: 100, high: 200, severe: 300 },
      children: { low: 35, moderate: 75, high: 150, severe: 250 },
      elderly: { low: 35, moderate: 75, high: 150, severe: 250 },
      respiratory: { low: 25, moderate: 50, high: 100, severe: 200 }
    };

    const t = thresholds[group] || thresholds.general;
    
    if (aqi <= t.low) return 'Low';
    if (aqi <= t.moderate) return 'Moderate';
    if (aqi <= t.high) return 'High';
    if (aqi <= t.severe) return 'Very High';
    return 'Extreme';
  };

  const getRiskColor = (risk) => {
    switch (risk) {
      case 'Low': return '#22c55e';
      case 'Moderate': return '#f59e0b';
      case 'High': return '#ef4444';
      case 'Very High': return '#dc2626';
      case 'Extreme': return '#7c3aed';
      default: return '#6b7280';
    }
  };

  const getHealthDescription = (aqi, group) => {
    const risk = getRiskLevel(aqi, group);
    
    const descriptions = {
      'Low': {
        general: 'Air quality is good. No health concerns.',
        children: 'Safe for outdoor activities and play.',
        elderly: 'No restrictions on outdoor activities.',
        respiratory: 'Normal activities can be continued.'
      },
      'Moderate': {
        general: 'Air quality is acceptable for most people.',
        children: 'Limit prolonged outdoor activities.',
        elderly: 'Consider reducing outdoor activities.',
        respiratory: 'May experience minor symptoms.'
      },
      'High': {
        general: 'Unhealthy for sensitive groups.',
        children: 'Avoid prolonged outdoor activities.',
        elderly: 'Stay indoors when possible.',
        respiratory: 'Limit outdoor activities, use medications as needed.'
      },
      'Very High': {
        general: 'Unhealthy air quality for everyone.',
        children: 'Stay indoors, avoid outdoor activities.',
        elderly: 'Remain indoors, seek medical attention if needed.',
        respiratory: 'Stay indoors, have rescue medications ready.'
      },
      'Extreme': {
        general: 'Hazardous air quality, emergency conditions.',
        children: 'Stay indoors at all times.',
        elderly: 'Emergency conditions, seek immediate medical care.',
        respiratory: 'Emergency conditions, contact healthcare provider.'
      }
    };

    return descriptions[risk]?.[group] || descriptions[risk]?.general || 'No data available';
  };

  const getRecommendations = (aqi, group) => {
    const risk = getRiskLevel(aqi, group);
    
    const recommendations = {
      'Low': ['Enjoy outdoor activities', 'Normal daily routine'],
      'Moderate': ['Limit prolonged outdoor exertion', 'Monitor symptoms'],
      'High': ['Avoid outdoor activities', 'Keep windows closed', 'Use air purifiers'],
      'Very High': ['Stay indoors', 'Use N95 masks if going out', 'Seek medical advice'],
      'Extreme': ['Emergency precautions', 'Stay indoors completely', 'Contact healthcare provider']
    };

    return recommendations[risk] || [];
  };

  const calculateUnsafeDays = (stations, timeRange) => {
    // Simulate unsafe days calculation based on current AQI levels
    const avgAQI = stations.reduce((sum, s) => sum + s.aqi, 0) / stations.length;
    
    let totalDays;
    switch (timeRange) {
      case '24h': totalDays = 1; break;
      case '7d': totalDays = 7; break;
      case '30d': totalDays = 30; break;
      default: totalDays = 7;
    }

    // Estimate unsafe days based on current conditions
    const unsafeRatio = avgAQI > 200 ? 0.8 : avgAQI > 100 ? 0.4 : avgAQI > 50 ? 0.1 : 0.05;
    
    return {
      totalDays,
      unsafeDays: Math.round(totalDays * unsafeRatio),
      moderatelyUnsafe: Math.round(totalDays * Math.min(unsafeRatio * 1.5, 1)),
      severelyUnsafe: Math.round(totalDays * Math.min(unsafeRatio * 0.5, 1))
    };
  };

  const getIcon = (iconName) => {
    switch (iconName) {
      case 'users': return <Users className="w-5 h-5" />;
      case 'baby': return <Baby className="w-5 h-5" />;
      case 'heart': return <Heart className="w-5 h-5" />;
      default: return <Shield className="w-5 h-5" />;
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">{data.group}</p>
          <div className="space-y-1 mt-2">
            <p className="text-sm">
              <span className="font-medium" style={{ color: data.color }}>
                Risk Level: {data.risk}
              </span>
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Affected Population: {data.affectedPopulation}%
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
    generateHealthAnalysis();
  }, [realTimeData, timeRange]);

  if (!healthData || !riskGroups.length) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <Heart className="w-8 h-8 mx-auto mb-2" />
          <p>No health data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overall Health Status */}
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
        <div className="flex items-center space-x-2 mb-3">
          <Activity className="w-5 h-5 text-blue-600" />
          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
            Overall Health Impact
          </h4>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ color: getRiskColor(healthData.overallRisk) }}>
              {healthData.overallRisk}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Overall Risk</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {healthData.stationsAbove200}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Unhealthy Stations</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {healthData.stationsAbove100}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Moderate+ Stations</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {healthData.avgAQI}
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Average AQI</div>
          </div>
        </div>
      </div>

      {/* Risk Groups Chart */}
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={riskGroups}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="group" 
              stroke="#6b7280"
              fontSize={10}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis 
              stroke="#6b7280"
              fontSize={12}
              domain={[0, 100]}
              label={{ value: 'Population at Risk (%)', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            
            <Bar dataKey="affectedPopulation" name="Population at Risk (%)" radius={[2, 2, 0, 0]}>
              {riskGroups.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Risk Group Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {riskGroups.map((group, index) => (
          <div 
            key={group.group}
            className="bg-white dark:bg-gray-800 rounded-lg p-4 border-l-4"
            style={{ borderLeftColor: group.color }}
          >
            <div className="flex items-center space-x-2 mb-3">
              <div style={{ color: group.color }}>
                {getIcon(group.icon)}
              </div>
              <h5 className="text-sm font-medium text-gray-900 dark:text-white">
                {group.group}
              </h5>
              <span 
                className="px-2 py-1 text-xs font-medium rounded-full text-white"
                style={{ backgroundColor: group.color }}
              >
                {group.risk} Risk
              </span>
            </div>
            
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
              {group.description}
            </p>
            
            <div>
              <h6 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Recommendations:
              </h6>
              <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                {group.recommendations.map((rec, i) => (
                  <li key={i}>• {rec}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Unsafe Days Analysis */}
      {unsafeDays && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h4 className="text-sm font-medium text-red-800 dark:text-red-200">
              Unsafe Days Analysis ({timeRange})
            </h4>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {unsafeDays.unsafeDays}
              </div>
              <div className="text-xs text-red-700 dark:text-red-300">
                Unsafe Days
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {unsafeDays.moderatelyUnsafe}
              </div>
              <div className="text-xs text-orange-700 dark:text-orange-300">
                Moderately Unsafe
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-red-800">
                {unsafeDays.severelyUnsafe}
              </div>
              <div className="text-xs text-red-800 dark:text-red-200">
                Severely Unsafe
              </div>
            </div>
          </div>
          
          <div className="text-xs text-red-700 dark:text-red-300">
            <p className="mb-2">
              <strong>Health Advisory:</strong> Out of {unsafeDays.totalDays} days analyzed, 
              {unsafeDays.unsafeDays} days had air quality levels that pose health risks.
            </p>
            <ul className="space-y-1">
              <li>• Sensitive groups should limit outdoor activities on unsafe days</li>
              <li>• Use air purifiers and keep windows closed during high pollution periods</li>
              <li>• Consider wearing N95 masks when going outdoors</li>
              <li>• Monitor air quality forecasts and plan activities accordingly</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthImpactAnalysis;