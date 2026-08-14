"use client";

import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";

export default function Dashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Local storage se user data nikalna
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Username ka pehla letter nikalne ke liye function (e.g., Aman -> A)
  const getInitial = (name) => {
    if (!name) return "B";
    return name.charAt(0).toUpperCase();
  };

  const topCategories = [
    { id: "coding", name: "💻 Coding Lounge", route: "/room/coding" },
    { id: "masti-nonstop", name: "🤪 Masti Unplugged", route: "/room/masti-nonstop" },
    { id: "midnight-vibes", name: "🕯️ Midnight Confessions", route: "/room/midnight-vibes" },
  ];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-28 px-6 max-w-5xl mx-auto pb-16">
        
        {/* 🔥 1. Premium Welcome Banner with Avatar */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-purple-900/30 via-orange-900/10 to-zinc-950 border border-white/10 backdrop-blur-xl mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-2xl relative overflow-hidden group">
          <div className="absolute -right-16 -top-16 w-36 h-36 bg-gradient-to-br from-purple-600 to-orange-500 rounded-full blur-3xl opacity-20"></div>
          
          <div className="flex flex-col sm:flex-row items-center gap-5 relative z-10">
            {/* 🎯 AVATAR GENERATOR LAYER */}
            {user?.isGuest ? (
              // Guest Avatar (Funky Mask/Ghost Style)
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-zinc-700 to-zinc-900 border-2 border-orange-500/40 flex items-center justify-center text-3xl shadow-xl shadow-orange-500/5 select-none shrink-0">
                🎭
              </div>
            ) : (
              // Registered User Avatar (Premium Gradient Circle with Initial)
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 via-pink-600 to-orange-500 border-2 border-white/20 flex items-center justify-center text-2xl font-black text-white shadow-xl shadow-purple-600/20 select-none uppercase tracking-wider shrink-0 animate-fade-in">
                {getInitial(user?.username)}
              </div>
            )}

            <div className="text-center sm:text-left">
              <span className="text-[10px] font-black text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full uppercase tracking-wider border border-purple-500/20 inline-block">
                {user?.isGuest ? "🎭 Guest Mode" : "⚡ Verified Member"}
              </span>
              <h1 className="text-3xl font-black mt-2 bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                Hey, {user?.username || "BakBakiya"}! 🚀
              </h1>
              <p className="text-zinc-400 text-xs mt-1 font-medium">
                Aapka personal control center. Yahan se apni profile aur privileges manage karo.
              </p>
            </div>
          </div>
          
          <button 
            onClick={() => window.location.href = '/room'} 
            className="px-6 py-4 bg-gradient-to-r from-purple-600 to-orange-500 text-white font-black text-xs rounded-xl hover:scale-105 active:scale-95 transition shadow-lg shadow-purple-600/20 cursor-pointer whitespace-nowrap self-stretch md:self-auto text-center"
          >
            Explore All Rooms 🌐
          </button>
        </div>

        {/* 📊 2. User Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-md flex flex-col justify-between">
            <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Account Access</span>
            <h3 className={`text-lg font-black mt-2 ${user?.isGuest ? "text-orange-400" : "text-green-400"}`}>
              {user?.isGuest ? "Temporary Guest 🎭" : "Full Pro Member 🔥"}
            </h3>
          </div>
          
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-md flex flex-col justify-between">
            <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider">🎙️ Mic & Media Status</span>
            <h3 className={`text-lg font-black mt-2 ${user?.isGuest ? "text-zinc-500 line-through" : "text-purple-400"}`}>
              {user?.isGuest ? "Locked (Register Required)" : "Unlocked ✅"}
            </h3>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-md flex flex-col justify-between">
            <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Server Connection</span>
            <h3 className="text-lg font-black text-cyan-400 mt-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              Ultra-Speed Live ⚡
            </h3>
          </div>
        </div>

        {/* 📌 3. Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Shortcuts */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-md">
            <h2 className="text-lg font-black mb-1 text-zinc-200">Quick Teleport ⚡</h2>
            <p className="text-zinc-400 text-xs mb-6 font-medium">Saari list chodo, yahan se direct top rooms me jump karo:</p>
            
            <div className="space-y-3">
              {topCategories.map((cat) => (
                <div key={cat.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-purple-500/30 flex justify-between items-center transition group">
                  <span className="font-bold text-sm text-zinc-300 group-hover:text-white transition">{cat.name}</span>
                  <button 
                    onClick={() => window.location.href = cat.route}
                    className="text-[11px] bg-zinc-800 hover:bg-gradient-to-r hover:from-purple-600 hover:to-orange-500 text-zinc-300 hover:text-white font-black px-4 py-2 rounded-lg transition cursor-pointer"
                  >
                    Jump In →
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Perks Side Panel */}
          <div className="p-6 rounded-2xl bg-gradient-to-b from-purple-950/10 to-transparent border border-purple-500/10 relative overflow-hidden flex flex-col justify-between backdrop-blur-sm">
            <div>
              <h2 className="text-lg font-black mb-3 text-purple-300">Your Account Perks 💎</h2>
              <ul className="space-y-3 text-zinc-400 text-xs font-semibold">
                <li className={`flex items-center gap-2 ${user?.isGuest ? "text-zinc-600" : "text-zinc-300"}`}>
                  {user?.isGuest ? "❌" : "✔️"} Unlimited Voice Notes (Mic)
                </li>
                <li className="flex items-center gap-2 text-zinc-300">✔️ Real-time Room Switching</li>
                <li className="flex items-center gap-2 text-zinc-300">✔️ Instant File & Image Sharing</li>
                <li className="flex items-center gap-2 text-zinc-300">✔️ Permanent Chat History</li>
              </ul>
              
              {user?.isGuest && (
                <div className="mt-6 p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 text-[11px] text-orange-400 font-medium leading-relaxed">
                  📢 <strong>Note:</strong> Aap guest account par hain, isliye mic access temporarily band hai. Saare features kholne ke liye apna permanent account banao!
                </div>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-white/5 text-[10px] text-zinc-600 font-bold tracking-wider uppercase text-center break-all">
              Session ID: {user?._id || "No active session"}
            </div>
          </div>

        </div>

      </div>
    </>
  );
}