/**
 * Loading Spinner Component
 * Reusable loading indicator with skeleton support
 */

import React from 'react';
import { motion } from 'framer-motion';

const LoadingSpinner = ({ size = 'md', text = 'Loading...' }) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <motion.div
        className={`${sizes[size]} border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 dark:border-t-blue-400 rounded-full`}
        animate={{ rotate: 360 }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: 'linear'
        }}
      />
      {text && (
        <p className="mt-4 text-gray-500 dark:text-gray-400 text-sm">{text}</p>
      )}
    </div>
  );
};

const Skeleton = ({ className = '', height = 'h-4', width = 'w-full' }) => {
  return (
    <div className={`${width} ${height} skeleton rounded ${className}`} />
  );
};

const CardSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 transition-colors">
    <div className="flex items-center justify-between mb-4">
      <Skeleton height="h-4" width="w-24" className="mb-2" />
      <Skeleton height="h-8" width="w-16" />
    </div>
    <Skeleton height="h-8" width="w-32" className="mb-2" />
    <Skeleton height="h-3" width="w-48" />
  </div>
);

const TableSkeleton = ({ rows = 5, cols = 4 }) => (
  <div className="space-y-3">
    {/* Header */}
    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {[...Array(cols)].map((_, i) => (
        <Skeleton key={i} height="h-4" />
      ))}
    </div>
    {/* Rows */}
    {[...Array(rows)].map((_, i) => (
      <div key={i} className="grid gap-4 py-3 border-t border-gray-100" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {[...Array(cols)].map((_, j) => (
          <Skeleton key={j} height="h-4" />
        ))}
      </div>
    ))}
  </div>
);

const MapSkeleton = () => (
  <div className="bg-gray-100 dark:bg-gray-800 rounded-xl h-96 flex items-center justify-center transition-colors">
    <div className="text-center">
      <motion.div
        className="w-12 h-12 border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 dark:border-t-blue-400 rounded-full mx-auto mb-4"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <p className="text-gray-500 dark:text-gray-400">Loading map...</p>
    </div>
  </div>
);

const ChartSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700 transition-colors">
    <Skeleton height="h-6" width="w-48" className="mb-6" />
    <div className="flex items-end justify-between h-48 space-x-2">
      {[...Array(12)].map((_, i) => (
        <Skeleton
          key={i}
          width="w-full"
          height={`${20 + Math.random() * 60}%`}
          className="rounded-t"
        />
      ))}
    </div>
  </div>
);

export { LoadingSpinner, Skeleton, CardSkeleton, TableSkeleton, MapSkeleton, ChartSkeleton };
export default LoadingSpinner;

