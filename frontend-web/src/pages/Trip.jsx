import { useState } from 'react';
import { 
  MapPin, 
  Navigation, 
  Calendar,
  Clock,
  Search,
  Filter,
  ChevronDown,
  MoreVertical,
  Eye,
  Trash2,
  Download
} from 'lucide-react';

// Mock trip data
const mockTrips = [
  {
    id: 1,
    from: 'Home - 123 Main St',
    to: 'Office - Tech Park Building A',
    distance: '12.5 km',
    duration: '25 min',
    date: '2025-01-15',
    time: '08:30 AM',
    status: 'completed',
    fuelUsed: '1.2L',
    avgSpeed: '45 km/h',
  },
  {
    id: 2,
    from: 'Office - Tech Park Building A',
    to: 'Downtown Mall',
    distance: '8.3 km',
    duration: '18 min',
    date: '2025-01-15',
    time: '12:45 PM',
    status: 'completed',
    fuelUsed: '0.8L',
    avgSpeed: '38 km/h',
  },
  {
    id: 3,
    from: 'Downtown Mall',
    to: 'Restaurant - Italian Place',
    distance: '3.2 km',
    duration: '8 min',
    date: '2025-01-14',
    time: '07:00 PM',
    status: 'completed',
    fuelUsed: '0.3L',
    avgSpeed: '35 km/h',
  },
  {
    id: 4,
    from: 'Restaurant - Italian Place',
    to: 'Home - 123 Main St',
    distance: '15.1 km',
    duration: '32 min',
    date: '2025-01-14',
    time: '09:30 PM',
    status: 'completed',
    fuelUsed: '1.5L',
    avgSpeed: '42 km/h',
  },
  {
    id: 5,
    from: 'Home - 123 Main St',
    to: 'Gym - Fitness Center',
    distance: '5.8 km',
    duration: '12 min',
    date: '2025-01-13',
    time: '06:00 AM',
    status: 'completed',
    fuelUsed: '0.6L',
    avgSpeed: '40 km/h',
  },
];

function Trip() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const filteredTrips = mockTrips.filter(
    (trip) =>
      trip.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trip.to.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Trip History</h1>
          <p className="text-gray-400 mt-1">View and manage your past trips</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Download className="w-4 h-4" />
          Export Trips
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search trips..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="relative">
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white hover:bg-gray-700 transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Total Trips</p>
          <p className="text-xl font-bold text-white mt-1">{mockTrips.length}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Total Distance</p>
          <p className="text-xl font-bold text-white mt-1">44.9 km</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Total Duration</p>
          <p className="text-xl font-bold text-white mt-1">1h 35m</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Avg. Speed</p>
          <p className="text-xl font-bold text-white mt-1">40 km/h</p>
        </div>
      </div>

      {/* Trips Table */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-gray-400 text-sm font-medium p-4">Route</th>
                <th className="text-left text-gray-400 text-sm font-medium p-4">Date & Time</th>
                <th className="text-left text-gray-400 text-sm font-medium p-4">Distance</th>
                <th className="text-left text-gray-400 text-sm font-medium p-4">Duration</th>
                <th className="text-left text-gray-400 text-sm font-medium p-4">Status</th>
                <th className="text-right text-gray-400 text-sm font-medium p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrips.map((trip) => (
                <tr
                  key={trip.id}
                  className="border-b border-gray-700 hover:bg-gray-700/50 transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                        <Navigation className="w-4 h-4 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-white font-medium text-sm">{trip.from}</p>
                        <div className="flex items-center gap-1 text-gray-500 text-xs my-1">
                          <div className="w-0.5 h-4 bg-gray-600 ml-1"></div>
                        </div>
                        <p className="text-gray-400 text-sm">{trip.to}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2 text-gray-300">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <span className="text-sm">{trip.date}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400 mt-1">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <span className="text-sm">{trip.time}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-white">{trip.distance}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-white">{trip.duration}</span>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                      {trip.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedTrip(trip)}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors"
                        title="Delete trip"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTrips.length === 0 && (
          <div className="p-8 text-center">
            <MapPin className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No trips found</p>
          </div>
        )}
      </div>

      {/* Trip Detail Modal */}
      {selectedTrip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-2xl max-w-lg w-full border border-gray-700 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-start justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Trip Details</h3>
                <button
                  onClick={() => setSelectedTrip(null)}
                  className="text-gray-400 hover:text-white"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <p className="text-gray-400 text-sm mb-2">Route</p>
                  <p className="text-white font-medium">{selectedTrip.from}</p>
                  <div className="flex items-center gap-2 my-2">
                    <div className="w-0.5 h-6 bg-blue-500 ml-1"></div>
                    <span className="text-gray-500 text-sm">{selectedTrip.distance}</span>
                  </div>
                  <p className="text-white font-medium">{selectedTrip.to}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Date</p>
                    <p className="text-white font-medium mt-1">{selectedTrip.date}</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Time</p>
                    <p className="text-white font-medium mt-1">{selectedTrip.time}</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Duration</p>
                    <p className="text-white font-medium mt-1">{selectedTrip.duration}</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Avg. Speed</p>
                    <p className="text-white font-medium mt-1">{selectedTrip.avgSpeed}</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Fuel Used</p>
                    <p className="text-white font-medium mt-1">{selectedTrip.fuelUsed}</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Status</p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400 mt-1">
                      {selectedTrip.status}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedTrip(null)}
                className="w-full mt-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Trip;