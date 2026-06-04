"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation"; // 🚀 Redirection ke liye use karenge
import Navbar from "../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // 🔄 Backend se saare rooms fetch karna (general, tech, etc.)
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/rooms`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setRooms(data);
        } else {
          // Fallback static data agar backend route setup na ho tab bhi crash nahi hoga
          setRooms([
            { id: "general", name: "General Chat" },
            { id: "tech", name: "Tech Talk" }
          ]);
        }
      } catch (err) {
        console.error("Rooms fetch fail:", err);
        // Fallback fallback array status handles locally
        setRooms([
          { id: "general", name: "General Chat" },
          { id: "tech", name: "Tech Talk" }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-28 px-8 max-w-4xl mx-auto">
        <h1 className="text-3xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent mb-6">
          Chat Rooms List 💬
        </h1>

        {loading ? (
          <div className="text-zinc-500 animate-pulse">Rooms load ho rahe hain...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rooms.map((room) => {
              // Mongo ID hai ya custom static string handle karne ke liye safe fallback unique room handle string
              const roomId = room.id || room.name || room._id;
              const displayName = room.name || `Room #${roomId}`;

              return (
                <div key={roomId} className="p-5 rounded-2xl bg-white/5 border border-white/10 flex justify-between items-center transition backdrop-blur-md">
                  <div>
                    <h3 className="text-lg font-bold text-zinc-200">#{displayName}</h3>
                    <span className="text-xs text-green-400 font-medium">● Active Room</span>
                  </div>
                  {/* 🎯 Next.js ka dynamic navigation push method */}
                  <button
                    onClick={() => router.push(`/room/${roomId}`)}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-purple-600/30 hover:text-purple-300 border border-transparent hover:border-purple-500/40 text-sm font-bold transition active:scale-95 cursor-pointer"
                  >
                    Join Room →
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}