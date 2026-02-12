import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MapPin, 
  User, 
  Settings, 
  HelpCircle,
  X,
  Car
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/trips', label: 'Trips', icon: MapPin },
  { path: '/profile', label: 'Profile', icon: User },
  { path: '/preferences', label: 'Preferences', icon: Settings },
  { path: '/help', label: 'Help', icon: HelpCircle },
];

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-64 bg-gray-800 border-r border-gray-700
          transform transition-transform duration-300 ease-in-out
          lg:transform-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo Section */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Car className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">NavexaAI</h1>
              <p className="text-xs text-gray-400">AI Vehicle Companion</p>
            </div>
          </div>
          
          {/* Mobile close button */}
          <button
            className="lg:hidden p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Section */}
        <div className="p-4 border-t border-gray-700">
          <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-lg p-4">
            <p className="text-sm text-gray-300">
              <span className="font-medium text-white">Pro Tip:</span> Use voice commands "Hey Navexa" in the mobile app for hands-free control!
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
