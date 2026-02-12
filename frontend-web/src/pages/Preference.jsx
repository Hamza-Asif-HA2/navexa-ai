import { useState } from 'react';
import { 
  Volume2, 
  Mic, 
  Globe, 
  Moon, 
  Sun,
  Bell,
  Shield,
  Save,
  Loader2,
  Music,
  Navigation,
  MessageSquare
} from 'lucide-react';

function Preference() {
  const [isLoading, setIsLoading] = useState(false);
  const [preferences, setPreferences] = useState({
    // Voice Settings
    voiceEnabled: true,
    wakeWord: 'Hey Navexa',
    voiceSpeed: 1.0,
    voiceVolume: 80,
    
    // Navigation Settings
    avoidTolls: false,
    avoidHighways: false,
    preferFastest: true,
    units: 'metric',
    
    // Media Settings
    autoPlayMusic: true,
    defaultMusicService: 'spotify',
    volumeNormalization: true,
    
    // Notifications
    pushNotifications: true,
    emailNotifications: false,
    tripSummaries: true,
    
    // Appearance
    theme: 'dark',
    language: 'en',
  });

  const handleToggle = (key) => {
    setPreferences(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChange = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsLoading(false);
  };

  const ToggleSwitch = ({ enabled, onToggle }) => (
    <button
      onClick={onToggle}
      className={`relative w-12 h-6 rounded-full transition-colors ${
        enabled ? 'bg-blue-600' : 'bg-gray-600'
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
          enabled ? 'translate-x-6' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Preferences</h1>
          <p className="text-gray-400 mt-1">Customize your NavexaAI experience</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>

      {/* Voice Settings */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center">
            <Mic className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Voice Settings</h3>
            <p className="text-gray-400 text-sm">Configure voice assistant behavior</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Voice Assistant</p>
              <p className="text-gray-400 text-sm">Enable voice commands and responses</p>
            </div>
            <ToggleSwitch
              enabled={preferences.voiceEnabled}
              onToggle={() => handleToggle('voiceEnabled')}
            />
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg">
            <label className="block text-white font-medium mb-2">Wake Word</label>
            <select
              value={preferences.wakeWord}
              onChange={(e) => handleChange('wakeWord', e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="Hey Navexa">Hey Navexa</option>
              <option value="OK Navexa">OK Navexa</option>
              <option value="Navexa">Navexa</option>
            </select>
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <label className="text-white font-medium">Voice Volume</label>
              <span className="text-gray-400">{preferences.voiceVolume}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={preferences.voiceVolume}
              onChange={(e) => handleChange('voiceVolume', parseInt(e.target.value))}
              className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Navigation Settings */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-600/20 rounded-lg flex items-center justify-center">
            <Navigation className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Navigation Settings</h3>
            <p className="text-gray-400 text-sm">Configure routing preferences</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Avoid Tolls</p>
              <p className="text-gray-400 text-sm">Prefer routes without toll roads</p>
            </div>
            <ToggleSwitch
              enabled={preferences.avoidTolls}
              onToggle={() => handleToggle('avoidTolls')}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Avoid Highways</p>
              <p className="text-gray-400 text-sm">Prefer local roads over highways</p>
            </div>
            <ToggleSwitch
              enabled={preferences.avoidHighways}
              onToggle={() => handleToggle('avoidHighways')}
            />
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg">
            <label className="block text-white font-medium mb-2">Distance Units</label>
            <select
              value={preferences.units}
              onChange={(e) => handleChange('units', e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="metric">Metric (km)</option>
              <option value="imperial">Imperial (miles)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Media Settings */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-green-600/20 rounded-lg flex items-center justify-center">
            <Music className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Media Settings</h3>
            <p className="text-gray-400 text-sm">Configure music and media playback</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Auto-Play Music</p>
              <p className="text-gray-400 text-sm">Start music when trip begins</p>
            </div>
            <ToggleSwitch
              enabled={preferences.autoPlayMusic}
              onToggle={() => handleToggle('autoPlayMusic')}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Volume Normalization</p>
              <p className="text-gray-400 text-sm">Keep consistent volume across tracks</p>
            </div>
            <ToggleSwitch
              enabled={preferences.volumeNormalization}
              onToggle={() => handleToggle('volumeNormalization')}
            />
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-orange-600/20 rounded-lg flex items-center justify-center">
            <Bell className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Notifications</h3>
            <p className="text-gray-400 text-sm">Manage notification preferences</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Push Notifications</p>
              <p className="text-gray-400 text-sm">Receive real-time notifications</p>
            </div>
            <ToggleSwitch
              enabled={preferences.pushNotifications}
              onToggle={() => handleToggle('pushNotifications')}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Email Notifications</p>
              <p className="text-gray-400 text-sm">Receive updates via email</p>
            </div>
            <ToggleSwitch
              enabled={preferences.emailNotifications}
              onToggle={() => handleToggle('emailNotifications')}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
            <div>
              <p className="text-white font-medium">Trip Summaries</p>
              <p className="text-gray-400 text-sm">Daily and weekly trip reports</p>
            </div>
            <ToggleSwitch
              enabled={preferences.tripSummaries}
              onToggle={() => handleToggle('tripSummaries')}
            />
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-lg flex items-center justify-center">
            <Moon className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Appearance</h3>
            <p className="text-gray-400 text-sm">Customize the look and feel</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-gray-700/50 rounded-lg">
            <label className="block text-white font-medium mb-3">Theme</label>
            <div className="flex gap-3">
              <button
                onClick={() => handleChange('theme', 'dark')}
                className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
                  preferences.theme === 'dark'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
                }`}
              >
                <Moon className="w-5 h-5" />
                Dark
              </button>
              <button
                onClick={() => handleChange('theme', 'light')}
                className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
                  preferences.theme === 'light'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
                }`}
              >
                <Sun className="w-5 h-5" />
                Light
              </button>
            </div>
          </div>

          <div className="p-4 bg-gray-700/50 rounded-lg">
            <label className="block text-white font-medium mb-2">Language</label>
            <select
              value={preferences.language}
              onChange={(e) => handleChange('language', e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="ur">Urdu</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Preference;