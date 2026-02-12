import { useState, useEffect } from 'react';
import { 
  MapPin, 
  Car, 
  Clock, 
  TrendingUp, 
  Activity,
  Navigation,
  Music,
  Mic
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { useAuth } from '../context/AuthContext';

// Mock data for demo
const tripData = [
  { name: 'Mon', trips: 4, distance: 45 },
  { name: 'Tue', trips: 3, distance: 32 },
  { name: 'Wed', trips: 6, distance: 78 },
  { name: 'Thu', trips: 4, distance: 52 },
  { name: 'Fri', trips: 8, distance: 95 },
  { name: 'Sat', trips: 5, distance: 68 },
  { name: 'Sun', trips: 2, distance: 24 },
];

const recentTrips = [
  { id: 1, from: 'Home', to: 'Office', distance: '12.5 km', duration: '25 min', time: '2 hours ago' },
  { id: 2, from: 'Office', to: 'Mall', distance: '8.3 km', duration: '18 min', time: '5 hours ago' },
  { id: 3, from: 'Mall', to: 'Restaurant', distance: '3.2 km', duration: '8 min', time: 'Yesterday' },
  { id: 4, from: 'Restaurant', to: 'Home', distance: '15.1 km', duration: '32 min', time: 'Yesterday' },
];

function StatCard({ icon: Icon, label, value, change, color }) {
  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {change && (
            <p className={`text-sm mt-2 ${change > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change > 0 ? '+' : ''}{change}% from last week
            </p>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalTrips: 156,
    totalDistance: '2,345 km',
    avgDuration: '28 min',
    voiceCommands: 423,
  });

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Welcome back, {user?.name?.split(' ')[0] || 'User'}!
          </h1>
          <p className="text-gray-400 mt-1">Here's what's happening with your trips today.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-green-500/20 text-green-400">
            <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
            System Active
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Car}
          label="Total Trips"
          value={stats.totalTrips}
          change={12}
          color="bg-blue-600"
        />
        <StatCard
          icon={MapPin}
          label="Distance Traveled"
          value={stats.totalDistance}
          change={8}
          color="bg-purple-600"
        />
        <StatCard
          icon={Clock}
          label="Avg. Trip Duration"
          value={stats.avgDuration}
          change={-3}
          color="bg-orange-600"
        />
        <StatCard
          icon={Mic}
          label="Voice Commands"
          value={stats.voiceCommands}
          change={24}
          color="bg-green-600"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trip Chart */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4">Weekly Trips</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={tripData}>
                <defs>
                  <linearGradient id="tripGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="trips"
                  stroke="#3B82F6"
                  fill="url(#tripGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distance Chart */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4">Distance Traveled (km)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tripData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="distance"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  dot={{ fill: '#8B5CF6', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Trips */}
        <div className="lg:col-span-2 bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Recent Trips</h3>
            <button className="text-blue-400 hover:text-blue-300 text-sm">View all</button>
          </div>
          <div className="space-y-3">
            {recentTrips.map((trip) => (
              <div
                key={trip.id}
                className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center">
                    <Navigation className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">
                      {trip.from} → {trip.to}
                    </p>
                    <p className="text-gray-400 text-sm">
                      {trip.distance} • {trip.duration}
                    </p>
                  </div>
                </div>
                <span className="text-gray-500 text-sm">{trip.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-blue-600/20 to-blue-600/10 rounded-lg border border-blue-600/30 hover:border-blue-500 transition-colors">
              <Navigation className="w-5 h-5 text-blue-400" />
              <span className="text-white">Start Navigation</span>
            </button>
            <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-purple-600/20 to-purple-600/10 rounded-lg border border-purple-600/30 hover:border-purple-500 transition-colors">
              <Music className="w-5 h-5 text-purple-400" />
              <span className="text-white">Play Music</span>
            </button>
            <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-green-600/20 to-green-600/10 rounded-lg border border-green-600/30 hover:border-green-500 transition-colors">
              <Mic className="w-5 h-5 text-green-400" />
              <span className="text-white">Voice Command</span>
            </button>
            <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-orange-600/20 to-orange-600/10 rounded-lg border border-orange-600/30 hover:border-orange-500 transition-colors">
              <Activity className="w-5 h-5 text-orange-400" />
              <span className="text-white">View Analytics</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;