"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation"; 
import Navbar from "../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // 🔥 Humare Full Funky, Masti aur Midnight Late Night Vibes wale 12 Rooms
  const funkyRoomsList = [
    { id: "general", name: "BakBak Central 💬", desc: "Aao beitho aur shuru ho jao, bina kisi filter ke raw bakchodi." },
    { id: "masti-nonstop", name: "Masti Unplugged 🤪", desc: "Faltu ke jokes, leg-pulling aur full-on time pass zone." },
    { id: "midnight-vibes", name: "18+ Midnight Confessions 🕯️", desc: "Late night deep talks, dark secrets aur mature discussions. (Strictly 18+)" },
    { id: "single-launde", name: "Nibbz & Nibbiza 💔", desc: "Relationship rona-dhona, single laundon ki saba aur dating tips." },
    { id: "dank-shitpost", name: "Dank Launde & Shitposts 💀", desc: "Dank memes aur unfiltered content, kamzor dil wale door rahein!" },
    { id: "confessions", name: "Gumnaam Sach (Anonymous) 🎭", desc: "Apne dil ke sabse chupe hue sach ugalo, koi judge nahi karega." },
    { id: "secret-talks", name: "Gossip & Chai ☕", desc: "Kisne kiska kaata? Kaun kahan chakkar chala raha hai? Full chugli room." },
    { id: "gaming-rage", name: "Rage Room 🎮", desc: "BGMI/Valorant me marne ke baad ki gaali-galoch aur toxic squad hunting." },
    { id: "shayari-dard", name: "Dard-e-Dil 💔", desc: "Bewafaon ki yaad me shayari, sad status aur kavi sammelan." },
    { id: "paranormal", name: "Horror Nights 👻", desc: "Bhootiya kisse, chudail ki kahaniyaan aur horror experiences." },
    { id: "rap-battle", name: "Cypher & Hip-Hop 🎤", desc: "Emiway vs King, rap lines, voice note dissing aur freestyle battles." },
    { id: "unpopular-opinion", name: "Lafda Zone (Hot Takes) 🔥", desc: "Controversial baatein bolo aur aag lagao. Full kalesh guaranteed." }
  ];

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/rooms`);
        const data = await res.json();
        // Agar backend me array hai toh use karo, warna funky list bypass karo
        if (Array.isArray(data) && data.length > 2) {
          setRooms(data);
        } else {
          setRooms(funkyRoomsList);
        }
      } catch (err) {
        console.error("Rooms fetch fail:", err);
        setRooms(funkyRoomsList);
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-28 px-6 max-w-6xl mx-auto pb-16">
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-4xl font-black bg-gradient-to-r from-purple-400 via-pink-500 to-orange-400 bg-clip-text text-transparent mb-3">
            Select Your BakBak Room 🔥
          </h1>
          <p className="text-zinc-400 text-sm font-medium">
            Apna mood chuno, room me ghuso aur unfiltered 'BakBak' shuru karo!
          </p>
        </div>

        {loading ? (
          <div className="text-zinc-500 text-center py-10 animate-pulse font-bold tracking-wider">
            Loading funky spaces... 🤪
          </div>
        ) : (
          /* 🔥 3 Column responsive responsive layout mesh for premium UI */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => {
              const roomId = room.id || room._id;
              const displayName = room.name;
              const description = room.desc || "No description provided for this premium room.";

              return (
                <div 
                  key={roomId} 
                  className="p-6 rounded-2xl bg-gradient-to-br from-white/[0.04] to-transparent border border-white/5 hover:border-purple-500/40 hover:bg-purple-950/10 transition duration-300 relative overflow-hidden group flex flex-col justify-between shadow-2xl backdrop-blur-md"
                >
                  {/* Subtle hover background accent glow */}
                  <div className="absolute -right-10 -top-10 w-24 h-24 bg-gradient-to-br from-purple-600 to-orange-500 rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition duration-500"></div>

                  <div className="relative z-10">
                    <h3 className="text-xl font-black text-zinc-100 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-purple-400 group-hover:to-orange-400 transition duration-200 mb-2">
                      #{displayName}
                    </h3>
                    <p className="text-zinc-400 text-xs leading-relaxed font-medium mb-6 min-h-[36px]">
                      {description}
                    </p>
                  </div>
                  
                  <div className="flex justify-between items-center mt-auto pt-3 border-t border-white/5 relative z-10">
                    {/* Visual 18+ badge check if id contains adult elements */}
                    {roomId === "midnight-vibes" ? (
                      <span className="text-[10px] text-red-400 font-extrabold uppercase tracking-wider bg-red-500/10 px-2 py-1 rounded-lg border border-red-500/20 animate-pulse">
                        🔞 Mature 18+
                      </span>
                    ) : (
                      <span className="text-[10px] text-green-400 font-bold uppercase tracking-wider bg-green-500/10 px-2.5 py-1 rounded-lg">
                        ● Live Active
                      </span>
                    )}
                    
                    <button
                      onClick={() => {
                        console.log("Redirecting to funky room:", roomId);
                        window.location.href = `/room/${roomId}`;
                      }}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 text-white text-xs font-black shadow-lg hover:scale-105 active:scale-95 transition duration-200 cursor-pointer"
                    >
                      Enter Room 🚀
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}