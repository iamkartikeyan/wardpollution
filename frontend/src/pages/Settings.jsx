import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Bell, User, Shield, Palette, Globe, Save, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../contexts/authStore';
import toast from 'react-hot-toast';

const SettingsPage = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [settings, setSettings] = useState({
    notifications: { email: true, push: true, alerts: true, reports: false },
    display: { theme: 'light', language: 'en', timezone: 'Asia/Kolkata', compactMode: false },
    privacy: { shareData: false, analytics: true }
  });

  const handleSave = () => {
    toast.success('Settings saved successfully!');
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'display', label: 'Display', icon: Palette },
    { id: 'privacy', label: 'Privacy', icon: Shield }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account and application preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-64 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 transition-colors">
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${activeTab === tab.id ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 transition-colors">
          {activeTab === 'profile' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Profile Settings</h2>
              <div className="space-y-6">
                <div className="flex items-center space-x-6">
                  <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                    <User className="w-10 h-10 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white rounded-lg transition-colors">Change Photo</button>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">JPG, PNG or GIF. Max 2MB.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Full Name</label>
                    <input type="text" defaultValue={user?.name || 'John Doe'} className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</label>
                    <input type="email" defaultValue={user?.email || 'john@example.com'} className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Role</label>
                    <input type="text" defaultValue={user?.role || 'Administrator'} disabled className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 text-gray-500 dark:text-gray-400 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Ward</label>
                    <input type="text" defaultValue={user?.wardName || 'All Wards'} disabled className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 text-gray-500 dark:text-gray-400 transition-colors" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'notifications' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Notification Preferences</h2>
              <div className="space-y-4">
                {[
                  { key: 'email', label: 'Email Notifications', desc: 'Receive updates via email' },
                  { key: 'push', label: 'Push Notifications', desc: 'Browser push notifications' },
                  { key: 'alerts', label: 'Air Quality Alerts', desc: 'Get notified when AQI exceeds threshold' },
                  { key: 'reports', label: 'Weekly Reports', desc: 'Receive weekly pollution summaries' }
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg transition-colors">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{item.label}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{item.desc}</p>
                    </div>
                    <button onClick={() => setSettings({ ...settings, notifications: { ...settings.notifications, [item.key]: !settings.notifications[item.key] } })} className={`relative w-12 h-6 rounded-full transition-colors ${settings.notifications[item.key] ? 'bg-blue-600 dark:bg-blue-700' : 'bg-gray-300 dark:bg-gray-600'}`}>
                      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.notifications[item.key] ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'display' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Display Settings</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Theme</label>
                  <select value={settings.display.theme} onChange={(e) => setSettings({ ...settings, display: { ...settings.display, theme: e.target.value } })} className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors">
                    <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Language</label>
                  <select value={settings.display.language} onChange={(e) => setSettings({ ...settings, display: { ...settings.display, language: e.target.value } })} className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors">
                    <option value="en">English</option><option value="hi">Hindi</option><option value="mr">Marathi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Timezone</label>
                  <select value={settings.display.timezone} onChange={(e) => setSettings({ ...settings, display: { ...settings.display, timezone: e.target.value } })} className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors">
                    <option value="Asia/Kolkata">India (IST)</option><option value="UTC">UTC</option><option value="America/New_York">New York (EST)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg transition-colors">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Compact Mode</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Reduce spacing for more data</p>
                  </div>
                  <button onClick={() => setSettings({ ...settings, display: { ...settings.display, compactMode: !settings.display.compactMode } })} className={`relative w-12 h-6 rounded-full transition-colors ${settings.display.compactMode ? 'bg-blue-600 dark:bg-blue-700' : 'bg-gray-300 dark:bg-gray-600'}`}>
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.display.compactMode ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'privacy' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Privacy Settings</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg transition-colors">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Share Pollution Data</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Allow others to see your ward data</p>
                  </div>
                  <button onClick={() => setSettings({ ...settings, privacy: { ...settings.privacy, shareData: !settings.privacy.shareData } })} className={`relative w-12 h-6 rounded-full transition-colors ${settings.privacy.shareData ? 'bg-blue-600 dark:bg-blue-700' : 'bg-gray-300 dark:bg-gray-600'}`}>
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.privacy.shareData ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg transition-colors">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Usage Analytics</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Help improve the app with anonymous data</p>
                  </div>
                  <button onClick={() => setSettings({ ...settings, privacy: { ...settings.privacy, analytics: !settings.privacy.analytics } })} className={`relative w-12 h-6 rounded-full transition-colors ${settings.privacy.analytics ? 'bg-blue-600 dark:bg-blue-700' : 'bg-gray-300 dark:bg-gray-600'}`}>
                    <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.privacy.analytics ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>
                <div className="pt-4 border-t border-gray-200 dark:border-gray-600">
                  <button className="px-4 py-2 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">Delete Account</button>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">This action cannot be undone.</p>
                </div>
              </div>
            </motion.div>
          )}

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600 flex items-center justify-end space-x-4">
            <button className="flex items-center space-x-2 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">
              <RefreshCw className="w-4 h-4" /><span>Reset</span>
            </button>
            <button onClick={handleSave} className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white rounded-lg transition-colors">
              <Save className="w-4 h-4" /><span>Save Changes</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;

