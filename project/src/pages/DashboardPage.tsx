import { useState, useEffect } from 'react';
import { TrendingUp, Users, CheckCircle, Clock } from 'lucide-react';
import { apiService } from '../services/apiService';
import { DashboardStats, User } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [statsData, userData] = await Promise.all([
      apiService.getDashboardStats(),
      apiService.getCurrentUser(),
    ]);
    setStats(statsData);
    setUser(userData);
  };

  if (!stats || !user) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Active Posts',
      value: stats.activePosts,
      icon: TrendingUp,
      color: 'bg-blue-500',
    },
    {
      label: 'Proposed Matches',
      value: stats.matches.proposed,
      icon: Clock,
      color: 'bg-yellow-500',
    },
    {
      label: 'Accepted Matches',
      value: stats.matches.accepted,
      icon: Users,
      color: 'bg-green-500',
    },
    {
      label: 'Completed',
      value: stats.matches.completed,
      icon: CheckCircle,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div>
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl shadow-lg p-8 mb-8 text-white">
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user.name}!
        </h1>
        <p className="text-blue-100 text-lg">
          Your reputation: {typeof user.reputation === 'number' ? user.reputation.toFixed(1) : '0.0'} ⭐
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${card.color} p-3 rounded-xl`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-gray-600 text-sm font-medium mb-1">
                {card.label}
              </p>
              <p className="text-3xl font-bold text-gray-900">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Stats</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Posts Created</span>
            <span className="font-semibold text-gray-900">
              {user.postCount || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Total Matches</span>
            <span className="font-semibold text-gray-900">
              {user.matchCount || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Total Interactions</span>
            <span className="font-semibold text-gray-900">
              {stats.matches.proposed + stats.matches.accepted + stats.matches.completed}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
