import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Map, Activity, Clock, Wind } from 'lucide-react';
import { usePollutionStore } from '../contexts/pollutionStore';
import { LoadingSpinner, CardSkeleton } from '../components/LoadingSpinner';
import { AQI_Badge } from '../components/AQIBadge';

const Dashboard = () => {
  const { wards, alerts, citySummary, fetchWards, fetchAlerts, fetchCitySummary, isLoading } = usePollutionStore();

  useEffect(() => {
    fetchWards();
    fetchAlerts({ active: 'true' });
    fetchCitySummary();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Real-time pollution monitoring overview</p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <span>Live</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30"><Activity className="w-5 h-5 text-blue-500 dark:text-blue-400" /></span>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">{citySummary?.statistics?.avgAqi || '--'}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Avg AQI</div>
        </motion.div>

        <motion.div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/30"><Wind className="w-5 h-5 text-orange-500 dark:text-orange-400" /></span>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">{alerts?.filter(a => a.is_active).length || 0}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Active Alerts</div>
        </motion.div>

        <motion.div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30"><Map className="w-5 h-5 text-purple-500 dark:text-purple-400" /></span>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">{citySummary?.statistics?.totalWards || 0}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Monitored Wards</div>
        </motion.div>

        <motion.div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700"><Clock className="w-5 h-5 text-gray-500 dark:text-gray-400" /></span>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">5m</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Last Updated</div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Ward Pollution Levels</h2>
          {isLoading ? (
            <div className="space-y-4">{[...Array(5)].map((_, i) => <CardSkeleton key={i} />)}</div>
          ) : (
            <div className="space-y-3">
              {wards?.slice(0, 10).map((ward, index) => (
                <motion.div key={ward.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors cursor-pointer">
                  <div className="text-lg font-semibold text-gray-900 dark:text-white">{ward.name}</div>
                  <AQI_Badge aqi={ward.pollution?.aqi || ward.aqi} />
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Alerts</h2>
          {isLoading ? <LoadingSpinner /> : (
            <div className="space-y-3">
              {alerts?.filter(a => a.is_active).slice(0, 5).map((alert) => (
                <div key={alert.id} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${alert.severity === 'critical' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' : alert.severity === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'}`}>
                      {alert.severity.toUpperCase()}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{new Date(alert.created_at).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">{alert.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
