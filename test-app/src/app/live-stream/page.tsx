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

export default function LiveStream() {
  const [streamType, setStreamType] = useState<"webcam" | "screen" | "encoder">("webcam");
  const [latency, setLatency] = useState("normal");
  const [chatMode, setChatMode] = useState("everyone");

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center px-6 gap-4">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-red-500">▶</span>
          <span className="text-lg font-bold text-white">StreamHub</span>
          <span className="text-sm text-gray-500">/ Live Stream</span>
        </div>
        <div className="flex-1" />
        <span className="flex items-center gap-1.5 text-sm text-gray-400">
          <span className="w-2 h-2 rounded-full bg-gray-600" />
          Offline
        </span>
      </header>

      <div className="max-w-5xl mx-auto p-6 space-y-8">
        {/* Stream Preview */}
        <div className="aspect-video bg-gray-900 border border-gray-800 rounded-2xl flex items-center justify-center">
          <div className="text-center">
            <svg className="w-16 h-16 text-gray-700 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-500 text-sm">Stream preview will appear here</p>
          </div>
        </div>

        {/* Stream Info */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Stream Details</h2>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Stream Title</label>
            <input
              type="text"
              placeholder="What are you streaming today?"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
            <textarea
              rows={3}
              placeholder="Tell your audience what this stream is about..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Category</label>
              <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                <option>Science & Technology</option>
                <option>Gaming</option>
                <option>Music</option>
                <option>Education</option>
                <option>Entertainment</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Visibility</label>
              <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                <option>Public</option>
                <option>Unlisted</option>
                <option>Private</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Tags</label>
            <input
              type="text"
              placeholder="coding, live, tutorial"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </section>

        {/* Source */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Stream Source</h2>
          <div className="grid grid-cols-3 gap-3">
            {([
              { key: "webcam", label: "Webcam", icon: "🎥" },
              { key: "screen", label: "Screen Share", icon: "🖥" },
              { key: "encoder", label: "External Encoder", icon: "📡" },
            ] as const).map((src) => (
              <button
                key={src.key}
                onClick={() => setStreamType(src.key)}
                className={`p-4 rounded-xl border text-center transition-colors ${
                  streamType === src.key
                    ? "border-blue-500 bg-blue-600/10 text-white"
                    : "border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600"
                }`}
              >
                <span className="text-2xl block mb-1">{src.icon}</span>
                <span className="text-sm">{src.label}</span>
              </button>
            ))}
          </div>

          {streamType === "encoder" && (
            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Stream Key</label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    defaultValue="rtmp-sk-xxxx-xxxx-xxxx"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                  <button className="px-3 py-2 bg-gray-700 text-gray-300 text-sm rounded-lg hover:bg-gray-600 transition-colors">
                    Copy
                  </button>
                  <button className="px-3 py-2 bg-gray-700 text-gray-300 text-sm rounded-lg hover:bg-gray-600 transition-colors">
                    Reset
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Stream URL</label>
                <input
                  type="text"
                  readOnly
                  defaultValue="rtmp://live.streamhub.io/app"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Latency</label>
            <div className="space-y-2">
              {[
                { value: "ultra-low", label: "Ultra Low Latency", desc: "Near real-time, best for interactive streams" },
                { value: "low", label: "Low Latency", desc: "Reduced delay with good quality balance" },
                { value: "normal", label: "Normal Latency", desc: "Best video quality, higher delay" },
              ].map((opt) => (
                <label key={opt.value} className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-750">
                  <input
                    type="radio"
                    name="latency"
                    value={opt.value}
                    checked={latency === opt.value}
                    onChange={(e) => setLatency(e.target.value)}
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
        </section>

        {/* Stream Settings */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Stream Settings</h2>

          <div className="space-y-3">
            <Toggle label="Enable DVR (viewers can rewind)" defaultChecked />
            <Toggle label="Record stream automatically" defaultChecked />
            <Toggle label="Enable low-latency mode" />
            <Toggle label="Show live viewer count" defaultChecked />
            <Toggle label="Enable stream delay (60s)" />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Max Resolution</label>
              <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                <option>1080p 60fps</option>
                <option>1080p 30fps</option>
                <option>720p 60fps</option>
                <option>720p 30fps</option>
                <option>480p 30fps</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Bitrate</label>
              <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                <option>Auto</option>
                <option>6000 kbps</option>
                <option>4500 kbps</option>
                <option>3000 kbps</option>
                <option>1500 kbps</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Age Restriction</label>
            <div className="flex gap-4">
              {["No restriction", "13+", "18+"].map((age) => (
                <label key={age} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="age" defaultChecked={age === "No restriction"} className="w-4 h-4 accent-blue-600" />
                  <span className="text-sm text-gray-300">{age}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Chat & Interaction */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Chat & Interaction</h2>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Who can chat?</label>
            <div className="space-y-2">
              {[
                { value: "everyone", label: "Everyone" },
                { value: "subscribers", label: "Subscribers only" },
                { value: "members", label: "Channel members only" },
              ].map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="chat-mode"
                    value={opt.value}
                    checked={chatMode === opt.value}
                    onChange={(e) => setChatMode(e.target.value)}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span className="text-sm text-gray-300">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Toggle label="Enable Super Chat" defaultChecked />
            <Toggle label="Enable Super Stickers" defaultChecked />
            <Toggle label="Slow mode (30s between messages)" />
            <Toggle label="Subscribers-only emoji" />
            <Toggle label="Auto-moderate chat" defaultChecked />
            <Toggle label="Show pinned message" defaultChecked />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Chat Welcome Message</label>
            <textarea
              rows={2}
              placeholder="Welcome to the stream! Be respectful and have fun."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Blocked Words</label>
            <input
              type="text"
              placeholder="Enter words separated by commas..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-300">Moderation</p>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
              <span className="text-sm text-gray-300">Hold potentially inappropriate messages for review</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
              <span className="text-sm text-gray-300">Block messages with links</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
              <span className="text-sm text-gray-300">Require account to be at least 24 hours old</span>
            </label>
          </div>
        </section>

        {/* Schedule & Actions */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Schedule</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Start Date & Time</label>
              <input
                type="datetime-local"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Estimated Duration</label>
              <select className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                <option>30 minutes</option>
                <option>1 hour</option>
                <option>2 hours</option>
                <option>3 hours</option>
                <option>4+ hours</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600 rounded" />
            <span className="text-sm text-gray-300">Send notification to subscribers when going live</span>
          </label>
        </section>

        {/* Action Buttons */}
        <div className="flex gap-3 pb-8">
          <button className="px-6 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors">
            Go Live Now
          </button>
          <button className="px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
            Schedule Stream
          </button>
          <Link
            href="/"
            className="px-6 py-2.5 bg-gray-700 text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-600 transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
