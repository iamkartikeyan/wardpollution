/**
 * Reports Page - User-submitted pollution reports
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Plus, Search, MapPin, Clock, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { usePollutionStore } from '../contexts/pollutionStore';
import { useAuthStore } from '../contexts/authStore';
import { LoadingSpinner, CardSkeleton } from '../components/LoadingSpinner';

const STATUS_CONFIG = {
  pending: { color: 'text-yellow-600 bg-yellow-100', icon: AlertCircle },
  investigating: { color: 'text-blue-600 bg-blue-100', icon: Clock },
  resolved: { color: 'text-green-600 bg-green-100', icon: CheckCircle },
  dismissed: { color: 'text-gray-600 bg-gray-100', icon: XCircle }
};

const TYPE_CONFIG = {
  'Industrial Emission': { label: 'Industrial', color: 'bg-gray-500' },
  'Vehicle Emission': { label: 'Vehicular', color: 'bg-blue-500' },
  'Construction Dust': { label: 'Construction', color: 'bg-orange-500' },
  'Waste Burning': { label: 'Burning', color: 'bg-red-500' },
  'Road Dust': { label: 'Dust', color: 'bg-yellow-500' },
  'Air Quality': { label: 'Air Quality', color: 'bg-purple-500' }
};

const Reports = () => {
  const { reports, fetchReports, isLoading } = usePollutionStore();
  const { isAuthenticated } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => { fetchReports({}); }, []);

  const filteredReports = reports?.filter(report => {
    const matchesSearch = report.description?.toLowerCase().includes(searchQuery.toLowerCase()) || report.ward_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || report.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">View and manage pollution reports</p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white rounded-lg transition-colors">
          <Plus className="w-4 h-4" /><span>New Report</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
          <input type="text" placeholder="Search reports..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-colors" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white transition-colors">
          <option value="all">All Status</option><option value="pending">Pending</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          [...Array(6)].map((_, i) => <CardSkeleton key={i} />)
        ) : filteredReports.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors">
            <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Reports Found</h3>
            <p className="text-gray-500 dark:text-gray-400">No reports match your current criteria</p>
          </div>
        ) : (
          filteredReports.map((report, index) => {
            const typeConfig = TYPE_CONFIG[report.report_type] || { label: 'Other', color: 'bg-purple-500' };
            const statusConfig = STATUS_CONFIG[report.status] || STATUS_CONFIG.pending;
            const StatusIcon = statusConfig.icon;
            return (
              <motion.div key={report.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-4">
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${typeConfig.color} text-white`}>{typeConfig.label}</span>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full flex items-center space-x-1 ${statusConfig.color}`}>
                    <StatusIcon className="w-3 h-3" /><span className="capitalize">{report.status}</span>
                  </span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-4 line-clamp-3">{report.description}</p>
                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center space-x-2"><MapPin className="w-4 h-4" /><span>{report.ward_name || report.ward_id || 'Unknown Ward'}</span></div>
                  <div className="flex items-center space-x-2"><Clock className="w-4 h-4" /><span>{new Date(report.created_at).toLocaleDateString()}</span></div>
                </div>
                {report.is_verified && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center space-x-2 text-green-600 dark:text-green-400">
                    <CheckCircle className="w-4 h-4" /><span className="text-sm">Verified</span>
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Reports;
