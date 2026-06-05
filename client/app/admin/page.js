"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import { io } from "socket.io-client";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";
const ALLOWED_ADMIN_USERNAME = "admin_boss86"; 

export default function AdminDashboard() {
  const router = useRouter();
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      alert("🚫 Access Denied!");
      router.push("/");
      return;
    }

    const currentUser = JSON.parse(savedUser);
    if (currentUser.username.toLowerCase() !== ALLOWED_ADMIN_USERNAME.toLowerCase()) {
      setIsAdminVerified(false);
      setLoading(false);
      setError("🔴 ACCESS DENIED");
      setTimeout(() => router.push("/"), 3000);
      return;
    }

    setIsAdminVerified(true);
    
    // Connect Admin Web Socket Engine
    const newSocket = io(BACKEND_URL, { transports: ["websocket"] });
    setSocket(newSocket);

    fetchAdminStats();
    // Auto sync statistics every 3 seconds
    const interval = setInterval(fetchAdminStats, 3000);

    return () => {
      clearInterval(interval);
      newSocket.disconnect();
    };
  }, []);

  const fetchAdminStats = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/dashboard-stats`);
      if (!res.ok) throw new Error("Failed to pull secure logs");
      const data = await res.json();
      setStats(data);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  // 🔥 ACTION: KICK TOXIC USER
  const handleKickUser = (username, targetSocketId) => {
    if (!socket) return;
    const confirmKick = confirm(`🚨 SYSTEM HAMMER: Kya aap [${username}] ko server se udaye?`);
    if (confirmKick) {
      socket.emit("admin_global_kick", {
        targetUsername: username,
        targetSocketId: targetSocketId,
        adminName: ALLOWED_ADMIN_USERNAME,
        room: "general" // Default broadcast route
      });
      alert(`💥 Ban hammer dropped on: ${username}`);
      fetchAdminStats();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0b0f] text-purple-400 flex items-center justify-center font-bold tracking-widest uppercase animate-pulse">
        ⚡ Syncing Command Core Operations...
      </div>
    );
  }

  if (!isAdminVerified || error) {
    return (
      <div className="min-h-screen bg-[#0b0b0f] text-red-500 flex flex-col items-center justify-center font-bold">
        <div className="text-sm uppercase font-black">{error}</div>
      </div>
    );
  }

  const { metrics, liveRooms, liveUsers } = stats;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-zinc-100 pt-24 px-4 pb-12 max-w-7xl mx-auto">
        
        {/* Title Control Block */}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-red-950/20 via-black/40 to-transparent border border-red-500/10 backdrop-blur-md flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black bg-gradient-to-r from-red-400 via-purple-400 to-orange-400 bg-clip-text text-transparent uppercase tracking-wider">
              👑 BAKBAK COMMAND CENTER
            </h1>
            <p className="text-xs text-zinc-500 font-semibold mt-1">Logged in as Boss Mode. Automatic link & abuse logs streaming live.</p>
          </div>
          <button onClick={fetchAdminStats} className="px-4 py-2 bg-red-600/10 hover:bg-red-600 border border-red-500/30 text-xs font-black rounded-xl text-red-400 hover:text-white transition-all uppercase">
            🔄 Force Sync
          </button>
        </div>

        {/* STATS MATRIX COUNTERS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-wider block">Total Registered Accounts</span>
            <div className="text-3xl font-black text-white mt-2 font-mono">{metrics.totalRegisteredUsers}</div>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-red-400 font-black uppercase tracking-wider block">Users Active Now</span>
            <div className="text-3xl font-black text-red-400 mt-2 font-mono">● {metrics.currentOnlineUsers}</div>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-orange-400 font-black uppercase tracking-wider block">Live Chat Rooms</span>
            <div className="text-3xl font-black text-orange-400 mt-2 font-mono">{metrics.totalActiveRoomsCount}</div>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/5 shadow-xl">
            <span className="text-[10px] text-zinc-500 font-black uppercase tracking-wider block">Global Messages Sent</span>
            <div className="text-3xl font-black text-white mt-2 font-mono">{metrics.totalGlobalMessagesCount}</div>
          </div>
        </div>

        {/* 🛑 LIVE MODERATION CONTROL BOARD */}
        <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-6 mb-8 shadow-2xl">
          <div className="mb-6 pb-3 border-b border-white/5 flex justify-between items-center">
            <h2 className="text-xs font-black text-red-400 uppercase tracking-widest">🚨 Live Activity & Abuse Watchdog</h2>
            <span className="text-[9px] bg-red-500/10 text-red-400 px-2 py-0.5 rounded font-bold uppercase animate-pulse">Secure Feed</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[10px] text-zinc-500 font-black uppercase tracking-wider">
                  <th className="pb-3">Username</th>
                  <th className="pb-3">Socket Connection ID</th>
                  <th className="pb-3 text-center">Warnings/Abuse Count</th>
                  <th className="pb-3 text-center">Last Offense Type</th>
                  <th className="pb-3 text-right">Moderation Strike</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {liveUsers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-xs text-zinc-600 font-bold italic text-center">
                      Koi bhi chat user abhi online nahi hai. Gaali dene walo par kadi nazar hai! 😉
                    </td>
                  </tr>
                ) : (
                  liveUsers.map((user, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 text-xs font-black text-zinc-200 flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full ${user.violationCount > 0 ? "bg-orange-500 animate-ping" : "bg-green-500"}`} />
                        {user.username}
                      </td>
                      <td className="py-3.5 text-xs font-mono text-zinc-500">{user.socketId || "N/A"}</td>
                      <td className="py-3.5 text-center text-xs font-mono font-bold">
                        <span className={`px-2 py-0.5 rounded text-[11px] ${user.violationCount > 0 ? "bg-red-500/15 text-red-400 font-black" : "bg-zinc-900 text-zinc-500"}`}>
                          {user.violationCount || 0} Strikes
                        </span>
                      </td>
                      <td className="py-3.5 text-center text-xs font-bold">
                        <span className={`text-[10px] uppercase font-black tracking-wide ${user.lastViolationType && user.lastViolationType !== "None" ? "text-amber-400" : "text-zinc-600"}`}>
                          ⚠️ {user.lastViolationType || "Clean Profile"}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          onClick={() => handleKickUser(user.username, user.socketId)}
                          className="px-3 py-1 bg-gradient-to-r from-red-600/20 to-orange-600/20 hover:from-red-600 hover:to-orange-600 border border-red-500/30 text-[10px] font-black rounded-lg text-red-400 hover:text-white transition-all uppercase"
                        >
                          🥾 Drop Hammer
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ACTIVE ROOMS LIST LOGS */}
        <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-5 flex flex-col h-[25vh]">
          <div className="mb-4 pb-2 border-b border-white/5 flex justify-between items-center">
            <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Active Server Rooms ({liveRooms.length})</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
            {liveRooms.length === 0 ? (
              <div className="text-xs text-zinc-600 font-bold italic py-4 text-center">No active chat rooms streaming right now.</div>
            ) : (
              liveRooms.map((room, idx) => (
                <div key={idx} className="p-3 bg-black/40 border border-white/5 rounded-xl flex justify-between items-center">
                  <span className="text-xs font-bold text-zinc-300">#{room.roomName}</span>
                  <span className="text-[10px] font-black bg-zinc-900 px-2.5 py-1 rounded-lg border border-white/5 text-purple-400">👥 {room.onlineCount} Active</span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </>
  );
}