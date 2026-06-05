"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

// 🔐 ADMIN USERNAME CONFIGURATION
// Yahan apna admin ka exact username likho (jaise tumne register kiya hai)
const ALLOWED_ADMIN_USERNAME = "admin_boss86"; 

export default function AdminDashboard() {
  const router = useRouter();
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // 🛡️ SECURITY CHECK: Check if logged in user is the real admin
    const savedUser = localStorage.getItem("user");
    
    if (!savedUser) {
      alert("🚫 Access Denied: Pehle Admin Account se Login karo!");
      router.push("/");
      return;
    }

    const currentUser = JSON.parse(savedUser);

    // Agar username 'admin' se match nahi khata, toh block mardo
    if (currentUser.username.toLowerCase() !== ALLOWED_ADMIN_USERNAME.toLowerCase()) {
      setIsAdminVerified(false);
      setLoading(false);
      setError("🔴 ACCESS DENIED: Aap is page ko dekhne ke liye authorized nahi hain!");
      
      // 3 second mein user ko wapas normal home par fenk do
      setTimeout(() => {
        router.push("/");
      }, 3000);
      return;
    }

    // Agar pass ho gaya toh dashboard data fetch engine start karo
    setIsAdminVerified(true);
    fetchAdminStats();

    // Live sync loop every 5 seconds
    const interval = setInterval(fetchAdminStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchAdminStats = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/dashboard-stats`);
      if (!res.ok) throw new Error("Failed to pull secure logs from server");
      const data = await res.json();
      setStats(data);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0b0f] text-white flex items-center justify-center font-bold text-sm tracking-widest uppercase animate-pulse">
        ⚡ Verifying Admin Credentials & Loading Control Core...
      </div>
    );
  }

  // Agar unauthorized user hai toh ye red screen dikhegi aur redirect ho jayega
  if (!isAdminVerified || error) {
    return (
      <div className="min-h-screen bg-[#0b0b0f] text-red-500 flex flex-col items-center justify-center font-bold text-center p-4 space-y-3">
        <div className="text-5xl">🛑</div>
        <div className="text-sm uppercase tracking-widest font-black">{error || "Unauthorized Session"}</div>
        <p className="text-[11px] text-zinc-500 font-medium">Redirecting you back safely...</p>
      </div>
    );
  }

  const { metrics, liveRooms, liveUsers } = stats;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-zinc-100 pt-24 px-4 pb-12 max-w-7xl mx-auto">
        
        {/* Dashboard Title Panel */}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-purple-900/40 via-black/40 to-transparent border border-purple-500/10 backdrop-blur-md flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent uppercase tracking-wider">
              👑 BakBak Command Center
            </h1>
            <p className="text-xs text-zinc-500 font-semibold mt-1">
              Welcome back, Admin! Real-time server metrics are now unlocked.
            </p>
          </div>
          <button 
            onClick={fetchAdminStats}
            className="px-4 py-2 bg-purple-600/20 hover:bg-purple-600 border border-purple-500/30 text-xs font-black rounded-xl text-purple-300 hover:text-white transition-all uppercase"
          >
            🔄 Force Sync
          </button>
        </div>

        {/* 📊 METRICS COUNTER GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-wider block">Total Registered Accounts</span>
            <div className="text-3xl font-black text-white mt-2 font-mono">{metrics.totalRegisteredUsers}</div>
            <span className="text-[9px] text-green-400 font-bold block mt-1">+{metrics.newUsersRegisteredToday} created past 24h</span>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-purple-400 font-black uppercase tracking-wider block">Users Active Now</span>
            <div className="text-3xl font-black text-purple-400 mt-2 font-mono animate-pulse">● {metrics.currentOnlineUsers}</div>
            <span className="text-[9px] text-zinc-500 font-bold block mt-1">Live web sockets established</span>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-orange-400 font-black uppercase tracking-wider block">Live Chat Rooms</span>
            <div className="text-3xl font-black text-orange-400 mt-2 font-mono">{metrics.totalActiveRoomsCount}</div>
            <span className="text-[9px] text-zinc-500 font-bold block mt-1">Rooms with ongoing streaming</span>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-wider block">Global Messages Sent</span>
            <div className="text-3xl font-black text-white mt-2 font-mono">{metrics.totalGlobalMessagesCount}</div>
            <span className="text-[9px] text-zinc-600 font-bold block mt-1">Saved records inside Database</span>
          </div>
        </div>

        {/* ROOMS & USERS SPLIT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Rooms */}
          <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-5 flex flex-col h-[45vh]">
            <div className="mb-4 pb-2 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Active Chat Rooms ({liveRooms.length})</h2>
              <span className="text-[9px] bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded font-bold uppercase">Live</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
              {liveRooms.length === 0 ? (
                <div className="text-xs text-zinc-600 font-bold italic py-4 text-center">No active chat rooms.</div>
              ) : (
                liveRooms.map((room, idx) => (
                  <div key={idx} className="p-3 bg-black/40 border border-white/5 rounded-xl flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-300">#{room.roomName}</span>
                    <span className="text-[10px] font-black bg-zinc-900 px-2.5 py-1 rounded-lg border border-white/5 text-purple-400">👥 {room.onlineCount} Online</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Online Users */}
          <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-5 flex flex-col h-[45vh]">
            <div className="mb-4 pb-2 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Online Users Details ({liveUsers.length})</h2>
              <span className="text-[9px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded font-bold uppercase">Sockets</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
              {liveUsers.length === 0 ? (
                <div className="text-xs text-zinc-600 font-bold italic py-4 text-center">Server Empty.</div>
              ) : (
                liveUsers.map((user, idx) => (
                  <div key={idx} className="p-3 bg-black/40 border border-white/5 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
                      <span className="text-xs font-bold text-zinc-300">{user.username}</span>
                    </div>
                    <span className="text-[9px] font-mono text-zinc-600 truncate max-w-[150px]">ID: {user._id}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}