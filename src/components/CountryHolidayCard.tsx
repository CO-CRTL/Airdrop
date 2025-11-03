/**
 * Country Holiday Card Component
 * Displays country information with holidays and special days
 */

import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { WorldLocation } from '../services/UnifiedMapService';
import { Holiday } from '../services/HolidayService';

interface CountryHolidayCardProps {
  location: WorldLocation;
  onSelect?: () => void;
}

const CountryHolidayCard: React.FC<CountryHolidayCardProps> = ({
  location,
  onSelect
}) => {
  const [showInfoModal, setShowInfoModal] = useState(false);
  
  const holidays = location.upcomingHolidays || location.holidays || [];
  const todayHolidays = location.todayHolidays || [];
  const upcomingHolidays = holidays.filter(h => h.isUpcoming).slice(0, 3);

  const getHolidayIcon = (type: Holiday['type']) => {
    switch (type) {
      case 'religious': return 'church';
      case 'national': return 'flag';
      case 'international': return 'globe';
      case 'observance': return 'calendar';
      case 'seasonal': return 'leaf';
      default: return 'calendar';
    }
  };

  const getHolidayColor = (holiday: Holiday) => {
    return holiday.color || 
      (holiday.type === 'religious' ? '#8B5CF6' :
       holiday.type === 'national' ? '#EF4444' :
       holiday.type === 'international' ? '#3B82F6' :
       holiday.type === 'observance' ? '#10B981' :
       '#6B7280');
  };

  if (location.type !== 'country' || (!holidays.length && !todayHolidays.length)) {
    return null;
  }

  return (
    <>
      <div
        onClick={onSelect}
        className="bg-white rounded-lg shadow-md p-4 border border-gray-200 hover:border-blue-300 transition-all cursor-pointer"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-bold text-lg text-gray-900 mb-1">{location.name}</h3>
            <p className="text-sm text-gray-600">{location.address}</p>
          </div>
          
          {/* Info Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowInfoModal(true);
            }}
            className="ml-2 p-2 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors"
            title="View holiday information"
          >
            <Ionicons name="help-circle" size={20} color="#3B82F6" />
          </button>
        </div>

        {/* Today's Holidays */}
        {todayHolidays.length > 0 && (
          <div className="mb-3 p-2 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200">
            <div className="flex items-center space-x-2 mb-1">
              <Ionicons name="sparkles" size={16} color="#F59E0B" />
              <span className="text-xs font-semibold text-orange-800">TODAY</span>
            </div>
            {todayHolidays.map(holiday => (
              <div key={holiday.id} className="flex items-center space-x-2">
                <Ionicons 
                  name={getHolidayIcon(holiday.type)} 
                  size={16} 
                  color={getHolidayColor(holiday)} 
                />
                <span className="text-sm font-medium text-gray-900">
                  {holiday.name}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Upcoming Holidays */}
        {upcomingHolidays.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center space-x-1 text-xs font-semibold text-gray-500 mb-1">
              <Ionicons name="calendar-outline" size={14} />
              <span>Upcoming</span>
            </div>
            {upcomingHolidays.map(holiday => (
              <div
                key={holiday.id}
                className="flex items-center justify-between p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-2 flex-1">
                  <div
                    className="p-1 rounded"
                    style={{ backgroundColor: `${getHolidayColor(holiday)}20` }}
                  >
                    <Ionicons
                      name={getHolidayIcon(holiday.type)}
                      size={14}
                      color={getHolidayColor(holiday)}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {holiday.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {holiday.date.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                      {holiday.daysUntil !== undefined && holiday.daysUntil >= 0 && (
                        <span className="ml-1">
                          {holiday.daysUntil === 0 ? ' (today)' : ` (in ${holiday.daysUntil} days)`}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <span
                  className="px-2 py-1 rounded text-xs font-medium ml-2"
                  style={{
                    backgroundColor: `${getHolidayColor(holiday)}20`,
                    color: getHolidayColor(holiday)
                  }}
                >
                  {holiday.type}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* View All Link */}
        {holidays.length > upcomingHolidays.length && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowInfoModal(true);
            }}
            className="mt-3 w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            View all {holidays.length} holidays →
          </button>
        )}
      </div>

      {/* Info Modal */}
      {showInfoModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowInfoModal(false)}
        >
          <div
            className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">{location.name}</h2>
                <p className="text-blue-100 text-sm">{location.address}</p>
              </div>
              <button
                onClick={() => setShowInfoModal(false)}
                className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors"
              >
                <Ionicons name="close" size={24} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* Today's Holidays Section */}
              {todayHolidays.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center space-x-2 mb-3">
                    <Ionicons name="sparkles" size={20} color="#F59E0B" />
                    <h3 className="text-lg font-bold text-gray-900">Happening Today</h3>
                  </div>
                  <div className="space-y-3">
                    {todayHolidays.map(holiday => (
                      <div
                        key={holiday.id}
                        className="p-4 rounded-lg border-2"
                        style={{
                          borderColor: getHolidayColor(holiday),
                          backgroundColor: `${getHolidayColor(holiday)}10`
                        }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <Ionicons
                              name={getHolidayIcon(holiday.type)}
                              size={24}
                              color={getHolidayColor(holiday)}
                            />
                            <h4 className="text-lg font-bold text-gray-900">
                              {holiday.name}
                            </h4>
                          </div>
                          <span
                            className="px-3 py-1 rounded-full text-xs font-semibold"
                            style={{
                              backgroundColor: `${getHolidayColor(holiday)}20`,
                              color: getHolidayColor(holiday)
                            }}
                          >
                            {holiday.type}
                          </span>
                        </div>
                        {holiday.description && (
                          <p className="text-sm text-gray-600 mt-2">{holiday.description}</p>
                        )}
                        {holiday.nameLocal && holiday.nameLocal !== holiday.name && (
                          <p className="text-sm text-gray-500 mt-1 italic">
                            Local name: {holiday.nameLocal}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* All Holidays Section */}
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <Ionicons name="calendar" size={20} color="#3B82F6" />
                  <h3 className="text-lg font-bold text-gray-900">
                    All Holidays & Special Days ({holidays.length})
                  </h3>
                </div>
                
                {/* Group by type */}
                {['religious', 'national', 'international', 'observance', 'seasonal', 'public'].map(type => {
                  const typeHolidays = holidays.filter(h => h.type === type);
                  if (typeHolidays.length === 0) return null;
                  
                  return (
                    <div key={type} className="mb-4">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2 capitalize">
                        {type} Holidays
                      </h4>
                      <div className="space-y-2">
                        {typeHolidays.map(holiday => (
                          <div
                            key={holiday.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            <div className="flex items-center space-x-3 flex-1">
                              <div
                                className="p-2 rounded-lg"
                                style={{ backgroundColor: `${getHolidayColor(holiday)}20` }}
                              >
                                <Ionicons
                                  name={getHolidayIcon(holiday.type)}
                                  size={20}
                                  color={getHolidayColor(holiday)}
                                />
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-gray-900">{holiday.name}</p>
                                <p className="text-xs text-gray-500">
                                  {holiday.date.toLocaleDateString('en-US', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric'
                                  })}
                                  {holiday.isUpcoming && holiday.daysUntil !== undefined && holiday.daysUntil >= 0 && (
                                    <span className="ml-2 font-medium text-blue-600">
                                      {holiday.daysUntil === 0 ? 'Today!' : `in ${holiday.daysUntil} days`}
                                    </span>
                                  )}
                                </p>
                                {holiday.description && (
                                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                                    {holiday.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-gray-200 p-4 bg-gray-50">
              <p className="text-xs text-gray-500 text-center">
                Holiday data sourced from calendar APIs and cultural databases
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CountryHolidayCard;

