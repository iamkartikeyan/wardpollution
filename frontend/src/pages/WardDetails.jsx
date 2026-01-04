import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Clock, Wind, Thermometer, Droplets } from 'lucide-react';
import { usePollutionStore } from '../contexts/pollutionStore';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { AQIBadge } from '../components/AQIBadge';
import { Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const WardDetails = () => {
  const { id } = useParams();
  const { currentWard, wardHistory, fetchWardById, fetchWardHistory, isLoading } = usePollutionStore();

  useEffect(() => {
    if (id) {
      fetchWardById(id);
      fetchWardHistory(id, '7d');
    }
  }, [id]);

  const aqiHistoryData = {
    labels: wardHistory?.map(h => new Date(h.timestamp).toLocaleDateString()) || [],
    datasets: [{ label: 'AQI', data: wardHistory?.map(h => h.aqi) || [], borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', fill: true, tension: 0.4 }]
  };

  const pollutantsData = {
    labels: ['PM2.5', 'PM10', 'NO2', 'SO2', 'O3', 'CO'],
    datasets: [{
      label: 'Current Levels',
      data: [currentWard?.pm25 || 0, currentWard?.pm10 || 0, currentWard?.no2 || 0, currentWard?.so2 || 0, currentWard?.o3 || 0, currentWard?.co || 0],
      backgroundColor: ['rgba(239, 68, 68, 0.8)', 'rgba(249, 115, 22, 0.8)', 'rgba(59, 130, 246, 0.8)', 'rgba(16, 185, 129, 0.8)', 'rgba(139, 92, 246, 0.8)', 'rgba(245, 158, 11, 0.8)'],
      borderRadius: 4
    }]
  };

  if (isLoading || !currentWard) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard
      </Link>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center space-x-2 text-gray-500 mb-1">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">Ward Details</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">{currentWard.name}</h1>
          </div>
          <AQIBadge value={currentWard.aqi} category={currentWard.category} size="lg" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <motion.div className="p-4 bg-gray-50 rounded-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center space-x-2 text-gray-500 mb-2">
              <Wind className="w-4 h-4" />
              <span className="text-sm">PM2.5</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{currentWard.pm25 || '--'}</p>
          </motion.div>
          <motion.div className="p-4 bg-gray-50 rounded-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="flex items-center space-x-2 text-gray-500 mb-2">
              <Droplets className="w-4 h-4" />
              <span className="text-sm">PM10</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{currentWard.pm10 || '--'}</p>
          </motion.div>
          <motion.div className="p-4 bg-gray-50 rounded-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="flex items-center space-x-2 text-gray-500 mb-2">
              <Thermometer className="w-4 h-4" />
              <span className="text-sm">Temperature</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{currentWard.temperature ? `${currentWard.temperature}°C` : '--'}</p>
          </motion.div>
          <motion.div className="p-4 bg-gray-50 rounded-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <div className="flex items-center space-x-2 text-gray-500 mb-2">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Last Updated</span>
            </div>
            <p className="text-lg font-semibold text-gray-900">{currentWard.lastUpdated ? new Date(currentWard.lastUpdated).toLocaleString() : '--'}</p>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div className="bg-white rounded-xl border border-gray-100 p-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <h2 className="text-lg font-semibold text-gray-900 mb-6">AQI History</h2>
          <Line data={aqiHistoryData} options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }} height={300} />
        </motion.div>

        <motion.div className="bg-white rounded-xl border border-gray-100 p-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Pollutant Levels</h2>
          <Bar data={pollutantsData} options={{ responsive: true, plugins: { legend: { display: false } } }} height={300} />
        </motion.div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Health Recommendations</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {currentWard.category === 'Good' && (
            <>
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg"><p className="text-green-800 font-medium">Air quality is satisfactory</p><p className="text-green-600 text-sm mt-1">Enjoy outdoor activities</p></div>
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg"><p className="text-green-800 font-medium">No precautions needed</p><p className="text-green-600 text-sm mt-1">Open windows for fresh air</p></div>
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg"><p className="text-green-800 font-medium">Ideal conditions</p><p className="text-green-600 text-sm mt-1">Exercise outdoors</p></div>
            </>
          )}
          {['Moderate', 'Unhealthy for Sensitive Groups'].includes(currentWard.category) && (
            <>
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"><p className="text-yellow-800 font-medium">Sensitive groups advised</p><p className="text-yellow-600 text-sm mt-1">Limit prolonged outdoor exertion</p></div>
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"><p className="text-yellow-800 font-medium">Consider masking</p><p className="text-yellow-600 text-sm mt-1">N95 recommended for sensitive individuals</p></div>
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"><p className="text-yellow-800 font-medium">Monitor symptoms</p><p className="text-yellow-600 text-sm mt-1">Watch for respiratory issues</p></div>
            </>
          )}
          {['Unhealthy', 'Very Unhealthy', 'Hazardous'].includes(currentWard.category) && (
            <>
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg"><p className="text-red-800 font-medium">Avoid outdoor activities</p><p className="text-red-600 text-sm mt-1">Stay indoors with air filtration</p></div>
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg"><p className="text-red-800 font-medium">Wear N95 mask</p><p className="text-red-600 text-sm mt-1">Essential for outdoor exposure</p></div>
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg"><p className="text-red-800 font-medium">Seek medical care</p><p className="text-red-600 text-sm mt-1">If experiencing breathing issues</p></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default WardDetails;

