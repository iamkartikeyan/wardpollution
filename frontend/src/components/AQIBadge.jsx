/**
 * AQI Badge Component
 * Displays AQI value with appropriate color coding
 */

import React from 'react';
import clsx from 'clsx';

const AQI_CATEGORIES = {
  good: { label: 'Good', color: '#00e400', bgColor: 'bg-[#00e400]', textColor: 'text-[#00e400]' },
  satisfactory: { label: 'Satisfactory', color: '#92d050', bgColor: 'bg-[#92d050]', textColor: 'text-[#92d050]' },
  moderate: { label: 'Moderate', color: '#ffff00', bgColor: 'bg-[#ffff00]', textColor: 'text-[#ffff00]' },
  poor: { label: 'Poor', color: '#ff7e00', bgColor: 'bg-[#ff7e00]', textColor: 'text-[#ff7e00]' },
  veryPoor: { label: 'Very Poor', color: '#ff0000', bgColor: 'bg-[#ff0000]', textColor: 'text-[#ff0000]' },
  severe: { label: 'Severe', color: '#8f3f97', bgColor: 'bg-[#8f3f97]', textColor: 'text-[#8f3f97]' }
};

const AQI_Badge = ({ aqi, size = 'md', showLabel = true, className = '' }) => {
  const getCategory = (value) => {
    if (value <= 50) return 'good';
    if (value <= 100) return 'satisfactory';
    if (value <= 200) return 'moderate';
    if (value <= 300) return 'poor';
    if (value <= 400) return 'veryPoor';
    return 'severe';
  };

  const category = AQI_CATEGORIES[getCategory(aqi)];
  
  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base',
    xl: 'px-6 py-3 text-lg'
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center font-semibold rounded-full',
        sizes[size],
        className
      )}
      style={{
        backgroundColor: `${category.color}20`,
        color: category.color
      }}
    >
      <span
        className="w-2 h-2 rounded-full mr-1.5"
        style={{ backgroundColor: category.color }}
      />
      {showLabel && <span className="mr-1.5">{category.label}</span>}
      {aqi}
    </span>
  );
};

const AQICard = ({ 
  aqi, 
  label = 'Air Quality Index',
  trend = null,
  icon: Icon = null,
  className = ''
}) => {
  const getCategory = (value) => {
    if (value <= 50) return 'good';
    if (value <= 100) return 'satisfactory';
    if (value <= 200) return 'moderate';
    if (value <= 300) return 'poor';
    if (value <= 400) return 'veryPoor';
    return 'severe';
  };

  const category = AQI_CATEGORIES[getCategory(aqi)];

  return (
    <div
      className={clsx(
        'relative overflow-hidden rounded-2xl p-6',
        'bg-gradient-to-br from-white to-gray-50',
        'border border-gray-100',
        'transition-all duration-300 hover:shadow-lg',
        className
      )}
      style={{
        background: `linear-gradient(135deg, ${category.color}10 0%, white 100%)`
      }}
    >
      {/* Background decoration */}
      <div
        className="absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-10"
        style={{ backgroundColor: category.color }}
      />

      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-500 font-medium">{label}</span>
          {Icon && (
            <div
              className="p-2 rounded-lg"
              style={{ backgroundColor: `${category.color}20` }}
            >
              <Icon className="w-5 h-5" style={{ color: category.color }} />
            </div>
          )}
        </div>

        <div className="flex items-end justify-between">
          <div>
            <div className="text-5xl font-bold" style={{ color: category.color }}>
              {aqi || '--'}
            </div>
            <div
              className="mt-2 text-sm font-medium"
              style={{ color: category.color }}
            >
              {category.label}
            </div>
          </div>

          {trend && (
            <div
              className={`flex items-center text-sm font-medium ${
                trend.direction === 'up' ? 'text-red-500' :
                trend.direction === 'down' ? 'text-green-500' : 'text-gray-500'
              }`}
            >
              {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '→'}
              <span className="ml-1">{trend.change} pts</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AQILegend = ({ className = '' }) => (
  <div className={`flex flex-wrap gap-2 ${className}`}>
    {Object.entries(AQI_CATEGORIES).map(([key, { label, color, bgColor }]) => (
      <div key={key} className="flex items-center space-x-2">
        <div className={`w-3 h-3 rounded-full ${bgColor}`} />
        <span className="text-sm text-gray-600">
          {label} <span className="text-gray-400 text-xs">({key === 'good' ? '0-50' : key === 'satisfactory' ? '51-100' : key === 'moderate' ? '101-200' : key === 'poor' ? '201-300' : key === 'veryPoor' ? '301-400' : '401-500'})</span>
        </span>
      </div>
    ))}
  </div>
);

export { AQI_Badge, AQICard, AQILegend };
export default AQI_Badge;

// Alias export for backward compatibility
const AQIBadge = AQI_Badge;
export { AQIBadge };

