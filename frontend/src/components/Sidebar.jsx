/**
 * Sidebar Component
 * Navigation sidebar with menu items and AQI legend
 */

import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Map, AlertTriangle, FileText,
  BarChart3, Settings, ChevronLeft, ChevronRight,
  Activity, TrendingUp, Shield
} from 'lucide-react';
import { usePollutionStore } from '../contexts/pollutionStore';

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/map', icon: Map, label: 'Map View' },
  { path: '/alerts', icon: AlertTriangle, label: 'Alerts', badge: true },
  { path: '/reports', icon: FileText, label: 'Reports' },
  { path: '/analytics', icon: BarChart3, label: 'Analytics' },
  { path: '/settings', icon: Settings, label: 'Settings' }
];

const aqiLegend = [
  { label: 'Good', color: 'bg-[#00e400]', range: '0-50' },
  { label: 'Satisfactory', color: 'bg-[#92d050]', range: '51-100' },
  { label: 'Moderate', color: 'bg-[#ffff00]', range: '101-200' },
  { label: 'Poor', color: 'bg-[#ff7e00]', range: '201-300' },
  { label: 'Very Poor', color: 'bg-[#ff0000]', range: '301-400' },
  { label: 'Severe', color: 'bg-[#8f3f97]', range: '401-500' }
];

const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();
  const { alerts, fetchAlerts } = usePollutionStore();

  useEffect(() => {
    fetchAlerts({ active: 'true' });
  }, []);

  const activeAlertsCount = alerts?.filter(a => a.is_active).length || 0;

  return (
    <aside
      className={`${
        isCollapsed ? 'w-20' : 'w-64'
      } bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-all duration-300`}
    >
      {/* Toggle Button */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-700">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors"
        >
          {isCollapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <ChevronLeft className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600 dark:text-blue-400' : ''}`} />
              {!isCollapsed && (
                <>
                  <span className="font-medium">{item.label}</span>
                  {item.badge && activeAlertsCount > 0 && (
                    <span className="ml-auto px-2 py-0.5 text-xs bg-red-100 text-red-600 rounded-full">
                      {activeAlertsCount > 99 ? '99+' : activeAlertsCount}
                    </span>
                  )}
                </>
              )}
              {isCollapsed && (
                <span className="absolute left-14 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                  {item.label}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* AQI Legend */}
      {!isCollapsed && (
        <div className="p-4 border-t border-gray-100 dark:border-gray-700">
          <h4 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
            AQI Scale
          </h4>
          <div className="space-y-2">
            {aqiLegend.map((item) => (
              <div key={item.label} className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${item.color}`} />
                <div className="flex-1">
                  <p className="text-xs text-gray-600 dark:text-gray-400">{item.label}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{item.range}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      {!isCollapsed && (
        <div className="p-4 border-t border-gray-100">
          <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl p-4 text-white">
            <div className="flex items-center space-x-2 mb-2">
              <Activity className="w-5 h-5" />
              <span className="font-semibold">Live Data</span>
            </div>
            <p className="text-xs opacity-80">Last updated: 2 mins ago</p>
            <div className="flex items-center space-x-1 mt-2">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm font-medium">Auto-refresh enabled</span>
            </div>
          </div>
        </div>
      )}

      {/* Version Info */}
      {!isCollapsed && (
        <div className="p-4 border-t border-gray-100 dark:border-gray-700">
          <div className="flex items-center space-x-2 text-gray-400 dark:text-gray-500">
            <Shield className="w-4 h-4" />
            <span className="text-xs">v1.0.0</span>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;

