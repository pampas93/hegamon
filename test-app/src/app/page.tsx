"use client";

import { useState } from "react";
import Link from "next/link";

function Toggle({
  label,
  defaultChecked = false,
}: {
  label: string;
  defaultChecked?: boolean;
}) {
  const [on, setOn] = useState(defaultChecked);
  return (
    <label className="flex items-center justify-between cursor-pointer">
      <span className="text-sm text-gray-300">{label}</span>
      <button
        role="switch"
        aria-checked={on}
        onClick={() => setOn(!on)}
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-blue-600" : "bg-gray-600"}`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${on ? "translate-x-4.5 ml-0" : "translate-x-0.5"}`}
        />
      </button>
    </label>
  );
}

function Sidebar() {
  const channels = [
    { name: "Home", icon: "🏠", active: true },
    { name: "Trending", icon: "🔥", active: false },
    { name: "Subscriptions", icon: "📺", active: false },
  ];

  return (
    <aside className="w-56 bg-gray-900 border-r border-gray-800 p-3 space-y-1 shrink-0 overflow-y-auto">
      {channels.map((ch) => (
        <button
          key={ch.name}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
            ch.active
              ? "bg-gray-800 text-white"
              : "text-gray-400 hover:bg-gray-800 hover:text-white"
          }`}
        >
          <span>{ch.icon}</span>
          <span>{ch.name}</span>
        </button>
      ))}
      <hr className="border-gray-800 my-3" />
      <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
        Subscriptions
      </p>
      {["TechVault", "CodeStream"].map(
        (name) => (
          <button
            key={name}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-[10px] font-bold text-white">
              {name[0]}
            </span>
            <span>{name}</span>
          </button>
        )
      )}
    </aside>
  );
}

function Header() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center px-4 gap-4 shrink-0">
      <button className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition-colors">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="flex items-center gap-1">
        <span className="text-lg font-bold text-red-500">▶</span>
        <span className="text-lg font-bold text-white">StreamHub</span>
      </div>

      <div className="flex-1 max-w-xl mx-auto flex">
        <input
          type="text"
          placeholder="Search videos, channels, and more..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-l-full px-4 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
        />
        <button className="bg-gray-700 border border-l-0 border-gray-700 rounded-r-full px-4 hover:bg-gray-600 transition-colors">
          <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </div>

      <button className="p-2 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white transition-colors">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </button>

      <div className="relative">
        <button
          onClick={() => setShowNotifications(!showNotifications)}
          className="p-2 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white transition-colors relative"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            3
          </span>
        </button>
        {showNotifications && (
          <div className="absolute right-0 top-12 w-80 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-50 p-4">
            <h3 className="font-semibold text-sm mb-3">Notifications</h3>
            {["TechVault uploaded: Building a CLI", "CodeStream is live now!", "New reply on your comment"].map((n, i) => (
              <div key={i} className="py-2 px-2 text-sm text-gray-300 hover:bg-gray-700 rounded-lg cursor-pointer">{n}</div>
            ))}
          </div>
        )}
      </div>

      <button className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-sm font-bold text-white">
        A
      </button>
    </header>
  );
}

function VideoCard({
  title,
  channel,
  views,
  time,
}: {
  title: string;
  channel: string;
  views: string;
  time: string;
}) {
  return (
    <div className="group cursor-pointer">
      <div className="aspect-video bg-gray-800 rounded-xl mb-2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
          <svg className="w-12 h-12 text-gray-600 group-hover:text-red-500 transition-colors" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">{time}</span>
      </div>
      <div className="flex gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-medium text-white line-clamp-2 group-hover:text-blue-400 transition-colors">
            {title}
          </h3>
          <p className="text-xs text-gray-400 mt-1">{channel}</p>
          <p className="text-xs text-gray-500">{views} views</p>
        </div>
      </div>
    </div>
  );
}

function SettingsPanel() {
  const [activeTab, setActiveTab] = useState<"general" | "notifications" | "privacy" | "playback">("general");

  return (
    <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4">Settings</h2>

      <div className="flex gap-1 mb-6 bg-gray-800 rounded-lg p-1">
        {(["general", "notifications", "privacy", "playback"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-3 py-1.5 rounded-md text-sm capitalize transition-colors ${
              activeTab === tab ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "general" && (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Display Name</label>
            <input
              type="text"
              defaultValue="Alex Morgan"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
            <input
              type="email"
              defaultValue="alex.morgan@example.com"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Bio</label>
            <textarea
              rows={3}
              defaultValue="Tech enthusiast and content creator. Love building things and sharing knowledge."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Language</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>English (US)</option>
              <option>English (UK)</option>
              <option>Spanish</option>
              <option>French</option>
              <option>German</option>
              <option>Japanese</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Theme</label>
            <div className="flex gap-3">
              {["Dark", "Light", "System"].map((theme) => (
                <label key={theme} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="theme"
                    defaultChecked={theme === "Dark"}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span className="text-sm text-gray-300">{theme}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
              Save Changes
            </button>
            <button className="px-4 py-2 bg-gray-700 text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-600 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="space-y-4">
          <Toggle label="Email notifications" defaultChecked />
          <Toggle label="Push notifications" defaultChecked />
          <Toggle label="New subscriber alerts" defaultChecked />
          <Toggle label="Comment replies" defaultChecked />
          <Toggle label="Mention notifications" />
          <Toggle label="Weekly digest email" defaultChecked />
          <Toggle label="Promotional offers" />
          <Toggle label="Community updates" defaultChecked />

          <div className="pt-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">Notification Sound</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>Default</option>
              <option>Chime</option>
              <option>Bell</option>
              <option>None</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Quiet Hours</label>
            <div className="flex items-center gap-2">
              <input type="time" defaultValue="22:00" className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500" />
              <span className="text-gray-500 text-sm">to</span>
              <input type="time" defaultValue="08:00" className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500" />
            </div>
          </div>
        </div>
      )}

      {activeTab === "privacy" && (
        <div className="space-y-4">
          <Toggle label="Keep my watch history private" />
          <Toggle label="Show my subscriptions to others" defaultChecked />
          <Toggle label="Allow others to find me by email" defaultChecked />
          <Toggle label="Show my liked videos" defaultChecked />
          <Toggle label="Enable personalized ads" />
          <Toggle label="Share usage data for improvements" defaultChecked />

          <div className="pt-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">Profile Visibility</label>
            <div className="space-y-2">
              {["Public", "Subscribers Only", "Private"].map((opt) => (
                <label key={opt} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="visibility" defaultChecked={opt === "Public"} className="w-4 h-4 accent-blue-600" />
                  <span className="text-sm text-gray-300">{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Change Password</label>
            <input
              type="password"
              placeholder="Current password"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 mb-2"
            />
            <input
              type="password"
              placeholder="New password"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 mb-2"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <button className="mt-3 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
              Update Password
            </button>
          </div>
        </div>
      )}

      {activeTab === "playback" && (
        <div className="space-y-4">
          <Toggle label="Autoplay next video" defaultChecked />
          <Toggle label="Autoplay on home page" />
          <Toggle label="Always show captions" />
          <Toggle label="Loop videos" />
          <Toggle label="HDR playback" defaultChecked />
          <Toggle label="Picture-in-picture" defaultChecked />

          <div className="pt-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">Default Quality</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>Auto</option>
              <option>2160p (4K)</option>
              <option>1440p</option>
              <option>1080p</option>
              <option>720p</option>
              <option>480p</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Default Playback Speed</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>0.25x</option>
              <option>0.5x</option>
              <option>0.75x</option>
              <option selected>1x (Normal)</option>
              <option>1.25x</option>
              <option>1.5x</option>
              <option>2x</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Preferred Caption Language</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>English</option>
              <option>Spanish</option>
              <option>French</option>
              <option>Auto-detect</option>
            </select>
          </div>
        </div>
      )}
    </section>
  );
}

function UploadPanel() {
  const [category, setCategory] = useState("education");

  return (
    <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4">Upload Video</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Video Title</label>
          <input
            type="text"
            placeholder="Enter a descriptive title for your video"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
          <textarea
            rows={4}
            placeholder="Tell viewers about your video. Include links, timestamps, and credits..."
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value="education">Education</option>
              <option value="entertainment">Entertainment</option>
              <option value="gaming">Gaming</option>
              <option value="music">Music</option>
              <option value="tech">Science & Technology</option>
              <option value="sports">Sports</option>
              <option value="news">News</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Visibility</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>Public</option>
              <option>Unlisted</option>
              <option>Private</option>
              <option>Scheduled</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Tags</label>
          <input
            type="text"
            placeholder="Add tags separated by commas"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Thumbnail URL</label>
          <input
            type="url"
            placeholder="https://example.com/thumbnail.jpg"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-3 pt-1">
          <p className="text-sm font-medium text-gray-300">Content Options</p>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Allow comments</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Allow embedding on other sites</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">This video is age-restricted</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">This video is a paid promotion</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Enable monetization</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Notify subscribers</span>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">License</label>
          <div className="space-y-2">
            {["Standard StreamHub License", "Creative Commons - Attribution"].map((lic) => (
              <label key={lic} className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="license" defaultChecked={lic.includes("Standard")} className="w-4 h-4 accent-blue-600" />
                <span className="text-sm text-gray-300">{lic}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Schedule Publish Date</label>
          <input
            type="datetime-local"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
            Publish
          </button>
          <button className="px-5 py-2 bg-gray-700 text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-600 transition-colors">
            Save Draft
          </button>
          <button className="px-5 py-2 text-red-400 text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors">
            Discard
          </button>
        </div>
      </div>
    </section>
  );
}

function CommentSection() {
  return (
    <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4">Comments</h2>
      <div className="flex gap-3 mb-6">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-blue-500 shrink-0 mt-1" />
        <div className="flex-1">
          <textarea
            rows={2}
            placeholder="Add a public comment..."
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
          />
          <div className="flex justify-end gap-2 mt-2">
            <button className="px-3 py-1.5 text-sm text-gray-400 rounded-lg hover:bg-gray-800 transition-colors">
              Cancel
            </button>
            <button className="px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
              Comment
            </button>
          </div>
        </div>
      </div>
      <div className="space-y-4">
        {[
          { user: "Sarah K.", text: "This is incredibly well explained! Subscribed instantly.", time: "2 hours ago", likes: 42 },
          { user: "DevMike", text: "Can you do a follow-up on the advanced patterns? This was a great intro.", time: "5 hours ago", likes: 18 },
          { user: "Jamie L.", text: "The production quality keeps getting better. Love it!", time: "1 day ago", likes: 95 },
        ].map((comment) => (
          <div key={comment.user} className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-red-500 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-white">{comment.user}</span>
                <span className="text-xs text-gray-500">{comment.time}</span>
              </div>
              <p className="text-sm text-gray-300 mt-1">{comment.text}</p>
              <div className="flex items-center gap-4 mt-2">
                <button className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-400 transition-colors">
                  <span>👍</span> {comment.likes}
                </button>
                <button className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-400 transition-colors">
                  <span>👎</span>
                </button>
                <button className="text-xs text-gray-500 hover:text-blue-400 transition-colors">
                  Reply
                </button>
                <button className="text-xs text-gray-500 hover:text-blue-400 transition-colors">
                  Report
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ChannelStudio() {
  const [monetization, setMonetization] = useState("standard");

  return (
    <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-8">
      <h2 className="text-lg font-semibold text-white">Channel Studio</h2>

      <div>
        <h3 className="text-sm font-semibold text-gray-200 mb-3">Channel Branding</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Channel Name</label>
            <input
              type="text"
              defaultValue="TechVault Official"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Channel Handle</label>
            <input
              type="text"
              defaultValue="@techvault"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Channel Description</label>
            <textarea
              rows={3}
              defaultValue="We build cool stuff and teach you how. New videos every Tuesday and Friday."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Contact Email</label>
            <input
              type="email"
              defaultValue="business@techvault.io"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Website</label>
            <input
              type="url"
              placeholder="https://yourwebsite.com"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      <hr className="border-gray-800" />

      <div>
        <h3 className="text-sm font-semibold text-gray-200 mb-3">Monetization</h3>
        <div className="space-y-3">
          {[
            { value: "standard", label: "Standard Ads", desc: "Display and video ads on your content" },
            { value: "premium", label: "Premium Revenue", desc: "Revenue from Premium subscribers watching your content" },
            { value: "memberships", label: "Channel Memberships", desc: "Monthly memberships with exclusive perks" },
          ].map((opt) => (
            <label key={opt.value} className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-750">
              <input
                type="radio"
                name="monetization"
                value={opt.value}
                checked={monetization === opt.value}
                onChange={(e) => setMonetization(e.target.value)}
                className="w-4 h-4 accent-blue-600 mt-0.5"
              />
              <div>
                <p className="text-sm text-white font-medium">{opt.label}</p>
                <p className="text-xs text-gray-400">{opt.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <hr className="border-gray-800" />

      <div>
        <h3 className="text-sm font-semibold text-gray-200 mb-3">Content Defaults</h3>
        <div className="space-y-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Auto-publish after processing</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Generate automatic captions</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Allow automatic translations</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Show in search results</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Restrict to specific regions</span>
          </label>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Default Category</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>Science & Technology</option>
              <option>Education</option>
              <option>Entertainment</option>
              <option>Gaming</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Default Tags</label>
            <input
              type="text"
              defaultValue="tech, programming, tutorial"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      <hr className="border-gray-800" />

      <div>
        <h3 className="text-sm font-semibold text-gray-200 mb-3">Community</h3>
        <div className="space-y-3">
          <Toggle label="Enable community posts" defaultChecked />
          <Toggle label="Allow polls in community" defaultChecked />
          <Toggle label="Moderate comments before publishing" />
          <Toggle label="Hold potentially inappropriate comments" defaultChecked />
          <Toggle label="Allow links in comments" defaultChecked />
          <Toggle label="Show subscriber count publicly" defaultChecked />
        </div>

        <div className="mt-4">
          <label className="block text-sm text-gray-300 mb-1">Blocked Words</label>
          <textarea
            rows={2}
            placeholder="Enter words separated by commas..."
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>
      </div>

      <hr className="border-gray-800" />

      <div>
        <h3 className="text-sm font-semibold text-gray-200 mb-3">Advanced</h3>
        <div className="space-y-3">
          <Toggle label="Enable live streaming" defaultChecked />
          <Toggle label="Enable Super Chat & Super Stickers" defaultChecked />
          <Toggle label="Enable merchandise shelf" />
          <Toggle label="Enable end screens" defaultChecked />
          <Toggle label="Enable info cards" defaultChecked />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Max Upload Size</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>256 GB</option>
              <option>128 GB</option>
              <option>64 GB</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Default Resolution</label>
            <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
              <option>4K (2160p)</option>
              <option>1080p</option>
              <option>720p</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm text-gray-300 mb-2">Content Rating</label>
          <div className="space-y-2">
            {["All Ages", "Teen (13+)", "Mature (18+)"].map((rating) => (
              <label key={rating} className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="rating" defaultChecked={rating === "All Ages"} className="w-4 h-4 accent-blue-600" />
                <span className="text-sm text-gray-300">{rating}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
          Save All Settings
        </button>
        <button className="px-5 py-2 bg-gray-700 text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-600 transition-colors">
          Reset to Defaults
        </button>
      </div>
    </section>
  );
}

function FilterBar() {
  const [activeFilter, setActiveFilter] = useState("All");
  const filters = ["All", "Live", "Music", "Gaming"];

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
      {filters.map((f) => (
        <button
          key={f}
          onClick={() => setActiveFilter(f)}
          className={`px-3 py-1 rounded-lg text-sm whitespace-nowrap transition-colors ${
            activeFilter === f
              ? "bg-white text-black"
              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
          }`}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

export default function Home() {
  const [showSettings, setShowSettings] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  const videos = [
    { title: "Build a Full-Stack App with Next.js 15 and Tailwind CSS", channel: "TechVault", views: "245K", time: "32:14" },
    { title: "Why Every Developer Should Learn Rust in 2026", channel: "CodeStream", views: "189K", time: "18:42" },
    { title: "UI Design Tips That Will Transform Your Projects", channel: "DesignDaily", views: "312K", time: "24:08" },
    { title: "The Future of AI-Powered Code Editors", channel: "TechVault", views: "567K", time: "41:33" },
    { title: "Complete Beginner's Guide to TypeScript", channel: "CodeStream", views: "892K", time: "1:12:45" },
    { title: "Creating Stunning Animations with Framer Motion", channel: "DesignDaily", views: "145K", time: "28:19" },
    { title: "10 VS Code Extensions You Need in 2026", channel: "TechVault", views: "423K", time: "15:27" },
    { title: "How to Ace Your Technical Interview", channel: "CodeStream", views: "1.2M", time: "52:08" },
  ];

  return (
    <div className="h-screen flex flex-col">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6">
          <FilterBar />

          <div className="flex gap-3 mb-6">
            <button
              onClick={() => { setShowSettings(!showSettings); setShowUpload(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${showSettings ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-300 hover:bg-gray-700"}`}
            >
              Settings
            </button>
            <button
              onClick={() => { setShowUpload(!showUpload); setShowSettings(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${showUpload ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-300 hover:bg-gray-700"}`}
            >
              Upload Video
            </button>
            <Link
              href="/live-stream"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              Go Live
            </Link>
          </div>

          {showSettings && <div className="mb-6"><SettingsPanel /></div>}
          {showUpload && <div className="mb-6"><UploadPanel /></div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
            {videos.map((v) => (
              <VideoCard key={v.title} {...v} />
            ))}
          </div>

          <CommentSection />

          <div className="mt-8">
            <ChannelStudio />
          </div>
        </main>
      </div>
    </div>
  );
}
