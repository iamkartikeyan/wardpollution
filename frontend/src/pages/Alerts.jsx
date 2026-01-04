/**
 * Alerts Page - View and manage pollution alerts
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Search, Bell, BellOff, Clock, Check, RefreshCw } from 'lucide-react';
import { usePollutionStore } from '../contexts/pollutionStore';
import { useAuthStore } from '../contexts/authStore';
import { LoadingSpinner, CardSkeleton } from '../components/LoadingSpinner';
import { formatDistanceToNow } from 'date-fns';

const SEVERITY_CONFIG = {
  critical: { color: 'bg-purple-100 text-purple-700 border-purple-200', bgColor: '#8b5cf6', icon: AlertTriangle },
  high: { color: 'bg-red-100 text-red-700 border-red-200', bgColor: '#ef4444', icon: AlertTriangle },
  medium: { color: 'bg-orange-100 text-orange-700 border-orange-200', bgColor: '#f97316', icon: AlertTriangle },
  low: { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', bgColor: '#eab308', icon: Bell }
};

const Alerts = () => {
  const { alerts, fetchAlerts, isLoading } = usePollutionStore();
  const { isAuthenticated } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('true');

  useEffect(() => { fetchAlerts({ active: activeFilter }); }, [activeFilter]);

  const filteredAlerts = alerts?.filter(alert => {
    const matchesSearch = alert.message?.toLowerCase().includes(searchQuery.toLowerCase()) || alert.ward_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  }) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Alerts</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Monitor and manage pollution alerts</p>
        </div>
        <button onClick={() => fetchAlerts({ active: activeFilter }, true)} className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white rounded-lg transition-colors">
          <RefreshCw className="w-4 h-4" /><span>Refresh</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
          <input type="text" placeholder="Search alerts..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-colors" />
        </div>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white transition-colors">
          <option value="all">All Severity</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <select value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)} className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white transition-colors">
          <option value="true">Active Only</option><option value="all">Show All</option>
        </select>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          [...Array(5)].map((_, i) => <CardSkeleton key={i} />)
        ) : filteredAlerts.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors">
            <BellOff className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Alerts Found</h3>
            <p className="text-gray-500 dark:text-gray-400">No alerts match your current criteria</p>
          </div>
        ) : (
          filteredAlerts.map((alert, index) => {
            const config = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.low;
            const Icon = config.icon;
            return (
              <motion.div key={alert.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className={`bg-white dark:bg-gray-800 rounded-xl border p-6 transition-colors ${alert.is_active ? 'border-gray-200 dark:border-gray-700 hover:shadow-md' : 'border-gray-100 dark:border-gray-700 opacity-60'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="p-3 rounded-lg" style={{ backgroundColor: config.bgColor + '15' }}>
                      <Icon className="w-6 h-6" style={{ color: config.bgColor }} />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${config.color}`}>{alert.severity?.toUpperCase()}</span>
                        <span className="text-xs text-gray-400 dark:text-gray-500">{alert.alert_type}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{alert.message}</h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center"><Clock className="w-4 h-4 mr-1" />{formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}</span>
                        {alert.ward_name && <span>{alert.ward_name}</span>}
                      </div>
                    </div>
                  </div>
                  {alert.is_active && isAuthenticated && (
                    <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"><Check className="w-5 h-5 text-green-500" /></button>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Alerts;
