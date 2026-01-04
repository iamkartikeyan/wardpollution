/**
 * Standards & Compliance Analysis Component
 * Compares current pollution levels with WHO guidelines and National standards
 */

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Shield, AlertTriangle, CheckCircle, XCircle, Globe, Flag } from 'lucide-react';

const ComplianceAnalysis = ({ data, realTimeData }) => {
  const [complianceData, setComplianceData] = useState([]);
  const [overallCompliance, setOverallCompliance] = useState(null);
  const [standardType, setStandardType] = useState('both'); // who, national, both

  // WHO and National Air Quality Standards
  const standards = {
    pm25: { 
      who: { annual: 5, daily: 15 }, 
      national: { annual: 40, daily: 60 },
      unit: 'μg/m³',
      name: 'PM2.5'
    },
    pm10: { 
      who: { annual: 15, daily: 45 }, 
      national: { annual: 60, daily: 100 },
      unit: 'μg/m³',
      name: 'PM10'
    },
    no2: { 
      who: { annual: 10, daily: 25 }, 
      national: { annual: 40, daily: 80 },
      unit: 'μg/m³',
      name: 'NO₂'
    },
    so2: { 
      who: { daily: 40 }, 
      national: { annual: 50, daily: 80 },
      unit: 'μg/m³',
      name: 'SO₂'
    },
    o3: { 
      who: { daily: 100 }, 
      national: { daily: 180 },
      unit: 'μg/m³',
      name: 'O₃'
    },
    co: { 
      who: { daily: 4 }, 
      national: { daily: 2 },
      unit: 'mg/m³',
      name: 'CO'
    }
  };

  const generateComplianceAnalysis = () => {
    if (!realTimeData || realTimeData.length === 0) return;

    const compliance = Object.keys(standards).map(pollutant => {
      const standard = standards[pollutant];
      const values = realTimeData
        .map(station => station[pollutant])
        .filter(val => val !== null && val !== undefined && val > 0);

      if (values.length === 0) {
        return {
          pollutant: standard.name,
          key: pollutant,
          currentAvg: 0,
          whoDaily: standard.who.daily || null,
          whoAnnual: standard.who.annual || null,
          nationalDaily: standard.national.daily || null,
          nationalAnnual: standard.national.annual || null,
          unit: standard.unit,
          whoCompliance: 'N/A',
          nationalCompliance: 'N/A',
          exceedsWHO: 0,
          exceedsNational: 0,
          totalStations: realTimeData.length,
          complianceScore: 0
        };
      }

      const currentAvg = values.reduce((sum, val) => sum + val, 0) / values.length;
      
      // Check compliance (using daily standards for current comparison)
      const whoLimit = standard.who.daily || standard.who.annual;
      const nationalLimit = standard.national.daily || standard.national.annual;
      
      const whoCompliant = whoLimit ? currentAvg <= whoLimit : true;
      const nationalCompliant = nationalLimit ? currentAvg <= nationalLimit : true;
      
      const exceedsWHO = whoLimit ? values.filter(val => val > whoLimit).length : 0;
      const exceedsNational = nationalLimit ? values.filter(val => val > nationalLimit).length : 0;
      
      // Calculate compliance score (0-100)
      let complianceScore = 100;
      if (whoLimit && currentAvg > whoLimit) {
        complianceScore = Math.max(0, 100 - ((currentAvg - whoLimit) / whoLimit) * 50);
      }

      return {
        pollutant: standard.name,
        key: pollutant,
        currentAvg: Math.round(currentAvg * 100) / 100,
        whoDaily: whoLimit,
        nationalDaily: nationalLimit,
        unit: standard.unit,
        whoCompliance: whoCompliant ? 'Compliant' : 'Non-Compliant',
        nationalCompliance: nationalCompliant ? 'Compliant' : 'Non-Compliant',
        exceedsWHO,
        exceedsNational,
        totalStations: values.length,
        complianceScore: Math.round(complianceScore),
        whoColor: whoCompliant ? '#22c55e' : '#ef4444',
        nationalColor: nationalCompliant ? '#22c55e' : '#ef4444'
      };
    });

    setComplianceData(compliance);

    // Calculate overall compliance
    const totalPollutants = compliance.filter(c => c.currentAvg > 0).length;
    const whoCompliant = compliance.filter(c => c.whoCompliance === 'Compliant').length;
    const nationalCompliant = compliance.filter(c => c.nationalCompliance === 'Compliant').length;
    
    const overallScore = compliance.reduce((sum, c) => sum + c.complianceScore, 0) / compliance.length;

    setOverallCompliance({
      totalPollutants,
      whoCompliant,
      nationalCompliant,
      whoComplianceRate: Math.round((whoCompliant / totalPollutants) * 100),
      nationalComplianceRate: Math.round((nationalCompliant / totalPollutants) * 100),
      overallScore: Math.round(overallScore),
      status: overallScore >= 80 ? 'Good' : overallScore >= 60 ? 'Moderate' : 'Poor'
    });
  };

  const getComplianceIcon = (compliance) => {
    return compliance === 'Compliant' ? 
      <CheckCircle className="w-4 h-4 text-green-600" /> : 
      <XCircle className="w-4 h-4 text-red-600" />;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Good': return '#22c55e';
      case 'Moderate': return '#f59e0b';
      case 'Poor': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-4 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-w-xs">
          <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">{data.pollutant}</p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="font-medium">Current Average: </span>
              <span className="text-blue-600">{data.currentAvg} {data.unit}</span>
            </p>
            {data.whoDaily && (
              <p className="text-xs text-gray-600 dark:text-gray-400">
                WHO Limit: {data.whoDaily} {data.unit}
              </p>
            )}
            {data.nationalDaily && (
              <p className="text-xs text-gray-600 dark:text-gray-400">
                National Limit: {data.nationalDaily} {data.unit}
              </p>
            )}
            <p className="text-xs">
              <span className="font-medium">WHO: </span>
              <span style={{ color: data.whoColor }}>{data.whoCompliance}</span>
            </p>
            <p className="text-xs">
              <span className="font-medium">National: </span>
              <span style={{ color: data.nationalColor }}>{data.nationalCompliance}</span>
            </p>
            <p className="text-xs text-gray-500">
              Compliance Score: {data.complianceScore}/100
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  useEffect(() => {
    generateComplianceAnalysis();
  }, [realTimeData]);

  if (!complianceData || complianceData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <Shield className="w-8 h-8 mx-auto mb-2" />
          <p>No compliance data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overall Compliance Status */}
      {overallCompliance && (
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-4">
            <Shield className="w-5 h-5 text-blue-600" />
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
              Overall Compliance Status
            </h4>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div 
                className="text-2xl font-bold"
                style={{ color: getStatusColor(overallCompliance.status) }}
              >
                {overallCompliance.overallScore}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Overall Score</div>
              <div className="text-xs font-medium" style={{ color: getStatusColor(overallCompliance.status) }}>
                {overallCompliance.status}
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {overallCompliance.whoComplianceRate}%
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">WHO Compliance</div>
              <div className="text-xs text-gray-500">
                {overallCompliance.whoCompliant}/{overallCompliance.totalPollutants} pollutants
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {overallCompliance.nationalComplianceRate}%
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">National Compliance</div>
              <div className="text-xs text-gray-500">
                {overallCompliance.nationalCompliant}/{overallCompliance.totalPollutants} pollutants
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {complianceData.reduce((sum, c) => sum + c.exceedsWHO, 0)}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">WHO Violations</div>
              <div className="text-xs text-gray-500">
                Total stations
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center space-x-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Standard:</span>
        <div className="flex space-x-1">
          <button
            onClick={() => setStandardType('who')}
            className={`px-3 py-1 text-xs rounded flex items-center space-x-1 ${
              standardType === 'who' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>WHO</span>
          </button>
          <button
            onClick={() => setStandardType('national')}
            className={`px-3 py-1 text-xs rounded flex items-center space-x-1 ${
              standardType === 'national' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            <Flag className="w-3 h-3" />
            <span>National</span>
          </button>
          <button
            onClick={() => setStandardType('both')}
            className={`px-3 py-1 text-xs rounded ${
              standardType === 'both' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Both
          </button>
        </div>
      </div>

      {/* Compliance Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={complianceData.filter(d => d.currentAvg > 0)}>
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
              dataKey="currentAvg" 
              fill="#3b82f6"
              name="Current Average"
              radius={[2, 2, 0, 0]}
            />
            
            {/* Reference lines for standards */}
            {(standardType === 'who' || standardType === 'both') && 
              complianceData.map((item, index) => 
                item.whoDaily && (
                  <ReferenceLine
                    key={`who-${index}`}
                    y={item.whoDaily}
                    stroke="#22c55e"
                    strokeDasharray="2 2"
                    label="WHO"
                  />
                )
              )
            }
            
            {(standardType === 'national' || standardType === 'both') && 
              complianceData.map((item, index) => 
                item.nationalDaily && (
                  <ReferenceLine
                    key={`national-${index}`}
                    y={item.nationalDaily}
                    stroke="#f59e0b"
                    strokeDasharray="2 2"
                    label="National"
                  />
                )
              )
            }
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Compliance Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Pollutant</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Current Avg</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">WHO Limit</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">National Limit</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">WHO Status</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">National Status</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300">Violations</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
            {complianceData.filter(d => d.currentAvg > 0).map((item) => (
              <tr key={item.key} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                  {item.pollutant}
                </td>
                <td className="px-4 py-3 text-gray-900 dark:text-white">
                  {item.currentAvg} {item.unit}
                </td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                  {item.whoDaily ? `${item.whoDaily} ${item.unit}` : 'N/A'}
                </td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                  {item.nationalDaily ? `${item.nationalDaily} ${item.unit}` : 'N/A'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-1">
                    {getComplianceIcon(item.whoCompliance)}
                    <span className={`text-xs ${
                      item.whoCompliance === 'Compliant' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {item.whoCompliance}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-1">
                    {getComplianceIcon(item.nationalCompliance)}
                    <span className={`text-xs ${
                      item.nationalCompliance === 'Compliant' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {item.nationalCompliance}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="text-xs">
                    <div className="text-red-600">WHO: {item.exceedsWHO}</div>
                    <div className="text-orange-600">National: {item.exceedsNational}</div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Standards Information */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-center space-x-2 mb-3">
          <AlertTriangle className="w-5 h-5 text-blue-600" />
          <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200">
            Air Quality Standards Information
          </h4>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700 dark:text-blue-300">
          <div>
            <h5 className="font-medium mb-2">WHO Guidelines:</h5>
            <ul className="space-y-1 text-xs">
              <li>• Based on latest health evidence</li>
              <li>• More stringent than most national standards</li>
              <li>• Designed to protect public health</li>
              <li>• Updated in 2021 with lower limits</li>
            </ul>
          </div>
          
          <div>
            <h5 className="font-medium mb-2">National Standards:</h5>
            <ul className="space-y-1 text-xs">
              <li>• Set by Central Pollution Control Board</li>
              <li>• Consider local conditions and feasibility</li>
              <li>• Legally enforceable limits</li>
              <li>• Basis for regulatory actions</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplianceAnalysis;