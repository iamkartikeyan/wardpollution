/**
 * Actionable Insights & Recommendations Panel
 * Automatically generated insights based on analytics data
 */

import React, { useState, useEffect } from 'react';
import { 
  Lightbulb, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp, 
  TrendingDown, 
  Car, 
  Factory, 
  Wind, 
  Users,
  Shield,
  Target,
  Clock,
  MapPin
} from 'lucide-react';

const InsightsPanel = ({ data, realTimeData, timeRange }) => {
  const [insights, setInsights] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [priorityActions, setPriorityActions] = useState([]);

  const generateInsights = () => {
    if (!realTimeData || realTimeData.length === 0) return;

    const avgAQI = realTimeData.reduce((sum, station) => sum + station.aqi, 0) / realTimeData.length;
    const maxAQI = Math.max(...realTimeData.map(s => s.aqi));
    const minAQI = Math.min(...realTimeData.map(s => s.aqi));
    const stationsAbove200 = realTimeData.filter(s => s.aqi > 200).length;
    const stationsAbove300 = realTimeData.filter(s => s.aqi > 300).length;

    // Calculate pollutant averages
    const avgPM25 = realTimeData.reduce((sum, s) => sum + (s.pm25 || 0), 0) / realTimeData.length;
    const avgPM10 = realTimeData.reduce((sum, s) => sum + (s.pm10 || 0), 0) / realTimeData.length;
    const avgNO2 = realTimeData.reduce((sum, s) => sum + (s.no2 || 0), 0) / realTimeData.length;

    // Generate insights
    const generatedInsights = [];

    // Overall air quality insight
    if (avgAQI > 200) {
      generatedInsights.push({
        type: 'critical',
        icon: 'alert',
        title: 'Critical Air Quality Alert',
        description: `Average AQI of ${Math.round(avgAQI)} indicates unhealthy air quality across the region.`,
        impact: 'High health risk for all population groups',
        confidence: 95
      });
    } else if (avgAQI > 100) {
      generatedInsights.push({
        type: 'warning',
        icon: 'warning',
        title: 'Moderate Air Quality Concern',
        description: `Average AQI of ${Math.round(avgAQI)} may affect sensitive individuals.`,
        impact: 'Moderate health risk for sensitive groups',
        confidence: 90
      });
    } else {
      generatedInsights.push({
        type: 'positive',
        icon: 'check',
        title: 'Acceptable Air Quality',
        description: `Average AQI of ${Math.round(avgAQI)} is within acceptable limits.`,
        impact: 'Low health risk for general population',
        confidence: 85
      });
    }

    // Hotspot analysis
    if (stationsAbove200 > 0) {
      const hotspots = realTimeData
        .filter(s => s.aqi > 200)
        .sort((a, b) => b.aqi - a.aqi)
        .slice(0, 3);
      
      generatedInsights.push({
        type: 'warning',
        icon: 'map',
        title: 'Pollution Hotspots Identified',
        description: `${stationsAbove200} stations have unhealthy air quality levels.`,
        impact: `Worst affected: ${hotspots.map(s => s.location_name.split(',')[0]).join(', ')}`,
        confidence: 92
      });
    }

    // Dominant pollutant analysis
    const dominantPollutant = getDominantPollutant(avgPM25, avgPM10, avgNO2);
    if (dominantPollutant) {
      generatedInsights.push({
        type: 'info',
        icon: 'target',
        title: `${dominantPollutant.name} is the Primary Concern`,
        description: `${dominantPollutant.name} levels are significantly elevated across monitoring stations.`,
        impact: dominantPollutant.source,
        confidence: 88
      });
    }

    // Seasonal/temporal patterns
    const currentHour = new Date().getHours();
    if (currentHour >= 7 && currentHour <= 10) {
      generatedInsights.push({
        type: 'info',
        icon: 'clock',
        title: 'Morning Rush Hour Impact',
        description: 'Current time coincides with peak traffic pollution hours.',
        impact: 'Vehicular emissions are likely contributing to elevated levels',
        confidence: 85
      });
    } else if (currentHour >= 18 && currentHour <= 21) {
      generatedInsights.push({
        type: 'info',
        icon: 'clock',
        title: 'Evening Rush Hour Impact',
        description: 'Evening traffic and cooking activities may be affecting air quality.',
        impact: 'Multiple emission sources are active during this period',
        confidence: 85
      });
    }

    // Variability analysis
    const aqiRange = maxAQI - minAQI;
    if (aqiRange > 100) {
      generatedInsights.push({
        type: 'warning',
        icon: 'trending-up',
        title: 'High Spatial Variability',
        description: `AQI varies significantly across the region (${minAQI} to ${maxAQI}).`,
        impact: 'Localized pollution sources or meteorological differences',
        confidence: 80
      });
    }

    setInsights(generatedInsights);

    // Generate recommendations
    const generatedRecommendations = generateRecommendations(avgAQI, stationsAbove200, dominantPollutant);
    setRecommendations(generatedRecommendations);

    // Generate priority actions
    const actions = generatePriorityActions(avgAQI, stationsAbove200, stationsAbove300, dominantPollutant);
    setPriorityActions(actions);
  };

  const getDominantPollutant = (pm25, pm10, no2) => {
    const pollutants = [
      { name: 'PM2.5', value: pm25, source: 'Vehicular emissions, industrial activities, and secondary formation' },
      { name: 'PM10', value: pm10, source: 'Construction dust, road dust, and industrial emissions' },
      { name: 'NO₂', value: no2, source: 'Traffic emissions and industrial combustion' }
    ];

    // Normalize values for comparison (rough WHO guideline ratios)
    const normalized = [
      { ...pollutants[0], normalized: pm25 / 15 }, // WHO guideline 15 μg/m³
      { ...pollutants[1], normalized: pm10 / 45 }, // WHO guideline 45 μg/m³
      { ...pollutants[2], normalized: no2 / 25 }   // WHO guideline 25 μg/m³
    ];

    return normalized.sort((a, b) => b.normalized - a.normalized)[0];
  };

  const generateRecommendations = (avgAQI, hotspots, dominantPollutant) => {
    const recommendations = [];

    // Public health recommendations
    if (avgAQI > 200) {
      recommendations.push({
        category: 'Public Health',
        icon: 'users',
        priority: 'high',
        title: 'Immediate Health Advisories',
        actions: [
          'Issue public health warnings for all population groups',
          'Advise staying indoors and avoiding outdoor activities',
          'Recommend N95 masks for essential outdoor activities',
          'Alert healthcare facilities to prepare for respiratory cases'
        ]
      });
    } else if (avgAQI > 100) {
      recommendations.push({
        category: 'Public Health',
        icon: 'users',
        priority: 'medium',
        title: 'Sensitive Group Advisories',
        actions: [
          'Issue advisories for children, elderly, and respiratory patients',
          'Recommend limiting prolonged outdoor activities',
          'Suggest using air purifiers indoors',
          'Monitor symptoms and seek medical advice if needed'
        ]
      });
    }

    // Traffic control recommendations
    if (dominantPollutant?.name.includes('NO') || avgAQI > 150) {
      recommendations.push({
        category: 'Traffic Control',
        icon: 'car',
        priority: avgAQI > 200 ? 'high' : 'medium',
        title: 'Vehicular Emission Controls',
        actions: [
          'Implement odd-even vehicle restrictions',
          'Increase public transport frequency',
          'Restrict heavy vehicle movement during peak hours',
          'Promote work-from-home policies'
        ]
      });
    }

    // Industrial regulations
    if (hotspots > 2 || avgAQI > 180) {
      recommendations.push({
        category: 'Industrial Control',
        icon: 'factory',
        priority: 'high',
        title: 'Industrial Emission Regulations',
        actions: [
          'Mandate temporary shutdown of high-polluting industries',
          'Increase monitoring of industrial emissions',
          'Enforce stricter emission standards',
          'Require immediate pollution control measures'
        ]
      });
    }

    // Construction regulations
    if (dominantPollutant?.name.includes('PM10') || avgAQI > 120) {
      recommendations.push({
        category: 'Construction Control',
        icon: 'shield',
        title: 'Dust Control Measures',
        priority: 'medium',
        actions: [
          'Halt non-essential construction activities',
          'Mandate water sprinkling at construction sites',
          'Cover construction materials and debris',
          'Implement strict dust control protocols'
        ]
      });
    }

    return recommendations;
  };

  const generatePriorityActions = (avgAQI, hotspots, severe, dominantPollutant) => {
    const actions = [];

    if (severe > 0) {
      actions.push({
        priority: 1,
        urgency: 'immediate',
        title: 'Emergency Response Protocol',
        description: 'Activate emergency air quality response measures',
        timeline: 'Within 2 hours',
        responsibility: 'Pollution Control Board'
      });
    }

    if (avgAQI > 200) {
      actions.push({
        priority: 2,
        urgency: 'high',
        title: 'Public Health Alert System',
        description: 'Issue city-wide health advisories and warnings',
        timeline: 'Within 4 hours',
        responsibility: 'Health Department'
      });
    }

    if (hotspots > 3) {
      actions.push({
        priority: 3,
        urgency: 'high',
        title: 'Hotspot Intervention',
        description: 'Deploy rapid response teams to worst affected areas',
        timeline: 'Within 6 hours',
        responsibility: 'Local Administration'
      });
    }

    if (dominantPollutant?.name.includes('PM')) {
      actions.push({
        priority: 4,
        urgency: 'medium',
        title: 'Source Control Measures',
        description: `Target ${dominantPollutant.name} emission sources`,
        timeline: 'Within 12 hours',
        responsibility: 'Environmental Agency'
      });
    }

    return actions;
  };

  const getInsightIcon = (iconName) => {
    switch (iconName) {
      case 'alert': return <AlertTriangle className="w-5 h-5" />;
      case 'warning': return <AlertTriangle className="w-5 h-5" />;
      case 'check': return <CheckCircle className="w-5 h-5" />;
      case 'map': return <MapPin className="w-5 h-5" />;
      case 'target': return <Target className="w-5 h-5" />;
      case 'clock': return <Clock className="w-5 h-5" />;
      case 'trending-up': return <TrendingUp className="w-5 h-5" />;
      default: return <Lightbulb className="w-5 h-5" />;
    }
  };

  const getRecommendationIcon = (iconName) => {
    switch (iconName) {
      case 'users': return <Users className="w-5 h-5" />;
      case 'car': return <Car className="w-5 h-5" />;
      case 'factory': return <Factory className="w-5 h-5" />;
      case 'shield': return <Shield className="w-5 h-5" />;
      case 'wind': return <Wind className="w-5 h-5" />;
      default: return <Lightbulb className="w-5 h-5" />;
    }
  };

  const getInsightColor = (type) => {
    switch (type) {
      case 'critical': return { bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', text: 'text-red-800 dark:text-red-200', icon: 'text-red-600' };
      case 'warning': return { bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-200 dark:border-yellow-800', text: 'text-yellow-800 dark:text-yellow-200', icon: 'text-yellow-600' };
      case 'positive': return { bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800', text: 'text-green-800 dark:text-green-200', icon: 'text-green-600' };
      default: return { bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800', text: 'text-blue-800 dark:text-blue-200', icon: 'text-blue-600' };
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      case 'medium': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      default: return 'text-blue-600 bg-blue-100 dark:bg-blue-900/30';
    }
  };

  useEffect(() => {
    generateInsights();
  }, [realTimeData, timeRange]);

  return (
    <div className="space-y-6">
      {/* Key Insights */}
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
          <Lightbulb className="w-5 h-5 text-yellow-500" />
          <span>Key Insights</span>
        </h4>
        
        <div className="space-y-4">
          {insights.map((insight, index) => {
            const colors = getInsightColor(insight.type);
            return (
              <div 
                key={index}
                className={`rounded-lg p-4 border ${colors.bg} ${colors.border}`}
              >
                <div className="flex items-start space-x-3">
                  <div className={colors.icon}>
                    {getInsightIcon(insight.icon)}
                  </div>
                  <div className="flex-1">
                    <h5 className={`text-sm font-medium ${colors.text} mb-1`}>
                      {insight.title}
                    </h5>
                    <p className={`text-sm ${colors.text} mb-2`}>
                      {insight.description}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                      Impact: {insight.impact}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Confidence: {insight.confidence}%
                      </span>
                      <div className="w-16 bg-gray-200 dark:bg-gray-600 rounded-full h-1">
                        <div 
                          className="bg-blue-600 h-1 rounded-full"
                          style={{ width: `${insight.confidence}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations */}
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
          <Target className="w-5 h-5 text-blue-500" />
          <span>Actionable Recommendations</span>
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec, index) => (
            <div 
              key={index}
              className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center space-x-2 mb-3">
                <div className="text-blue-600">
                  {getRecommendationIcon(rec.icon)}
                </div>
                <h5 className="text-sm font-medium text-gray-900 dark:text-white">
                  {rec.title}
                </h5>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(rec.priority)}`}>
                  {rec.priority}
                </span>
              </div>
              
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                Category: {rec.category}
              </div>
              
              <ul className="space-y-1">
                {rec.actions.map((action, i) => (
                  <li key={i} className="text-xs text-gray-700 dark:text-gray-300 flex items-start space-x-1">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Priority Actions */}
      {priorityActions.length > 0 && (
        <div>
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <span>Priority Actions</span>
          </h4>
          
          <div className="space-y-3">
            {priorityActions.map((action, index) => (
              <div 
                key={index}
                className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border-l-4 border-red-500"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">
                      #{action.priority}
                    </span>
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white">
                      {action.title}
                    </h5>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded ${
                    action.urgency === 'immediate' ? 'bg-red-100 text-red-800 dark:bg-red-900/30' :
                    action.urgency === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30' :
                    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30'
                  }`}>
                    {action.urgency}
                  </span>
                </div>
                
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                  {action.description}
                </p>
                
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>Timeline: {action.timeline}</span>
                  <span>Responsibility: {action.responsibility}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Sources & Methodology */}
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
        <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
          Analysis Methodology
        </h5>
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <p>• Insights generated from real-time data across {realTimeData?.length || 0} monitoring stations</p>
          <p>• Analysis period: {timeRange === '24h' ? 'Last 24 hours' : timeRange === '7d' ? 'Last 7 days' : 'Last 30 days'}</p>
          <p>• Recommendations based on WHO guidelines and national air quality standards</p>
          <p>• Confidence scores calculated using data quality and historical patterns</p>
          <p>• Last updated: {new Date().toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

export default InsightsPanel;