"use client";

import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]); // 👥 Registered/Online Users list hook
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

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
    // Current User Load data logic
    const savedUser = localStorage.getItem("user");
    if (savedUser) setCurrentUser(JSON.parse(savedUser));

    const fetchData = async () => {
      try {
        setRooms(funkyRoomsList);

        // 📡 API to fetch registered users list from Backend auth DB
        const usersRes = await fetch(`${BACKEND_URL}/api/users`); // Make sure backend has this GET route
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData);
        } else {
          // Mock data fallback if database connection has temporary latency
          setUsers([
            { _id: "user_1", username: "Aman_WebDev" },
            { _id: "user_2", username: "Riya_Vibes" },
            { _id: "user_3", username: "Dank_Rohan" },
            { _id: "user_4", username: "Gaming_Ankit" }
          ]);
        }
      } catch (err) {
        console.error("Fetch items breakdown:", err);
        setUsers([
          { _id: "user_1", username: "Aman_WebDev" },
          { _id: "user_2", username: "Riya_Vibes" },
          { _id: "user_3", username: "Dank_Rohan" },
          { _id: "user_4", username: "Gaming_Ankit" }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 🎯 PRIVATE CHAT ROOM GENERATOR HANDLER
  const startPrivateChat = (targetUser) => {
    if (!currentUser) {
      alert("Pehle account login karo ya guest bano bhai!");
      return;
    }
    
    const myId = currentUser._id || currentUser.id;
    const targetId = targetUser._id;

    if (String(myId) === String(targetId)) {
      alert("Khud se hi private chat karoge kya bhai? 😂");
      return;
    }

    // Ek unique clean private room key create karna (Choti ID hamesha pehle aayegi taaki dono sides se same room khule)
    const sortedIds = [String(myId), String(targetId)].sort();
    const privateRoomId = `dm-${sortedIds[0]}-${sortedIds[1]}`;

    console.log("Navigating to unique DM room:", privateRoomId);
    window.location.href = `/room/${privateRoomId}`;
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-28 px-4 max-w-7xl mx-auto pb-16">
        
        {/* Main 2 Column Desktop Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* 💬 Left Component Column: 12 Public Funky Rooms List (Spans 3 Columns) */}
          <div className="lg:col-span-3">
            <div className="mb-8">
              <h1 className="text-3xl font-black bg-gradient-to-r from-purple-400 via-pink-500 to-orange-400 bg-clip-text text-transparent mb-2">
                BakBak Rooms List 🔥
              </h1>
              <p className="text-zinc-500 text-xs font-semibold">Apna preferred public area select karke chat shuru karo.</p>
            </div>

            {loading ? (
              <div className="text-zinc-600 animate-pulse font-bold text-center py-12">Loading BakBak Hub...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rooms.map((room) => (
                  <div key={room.id} className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-purple-500/30 hover:bg-purple-950/5 transition duration-200 flex flex-col justify-between shadow-xl">
                    <div>
                      <h3 className="text-lg font-black text-zinc-200">#{room.name}</h3>
                      <p className="text-zinc-400 text-[11px] font-medium mt-1 mb-5 leading-relaxed">{room.desc}</p>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-white/5">
                      <span className="text-[10px] text-green-400 font-bold bg-green-500/10 px-2 py-0.5 rounded-md">● Public</span>
                      <button onClick={() => window.location.href = `/room/${room.id}`} className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 text-white text-xs font-black hover:scale-105 transition cursor-pointer">
                        Join Room
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 👥 Right Component Column: Active Users Panel for Private Chat */}
          <div className="lg:col-span-1 bg-white/[0.01] border border-white/5 rounded-2xl p-4 h-[75vh] flex flex-col backdrop-blur-md">
            <div className="mb-4 pb-3 border-b border-white/5">
              <h2 className="text-md font-black text-purple-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                Active Users 💬
              </h2>
              <p className="text-[10px] text-zinc-500 font-medium mt-0.5">Click any user to start Private Chat</p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
              {users
                .filter(u => u._id !== currentUser?._id && u.id !== currentUser?.id) // Khud ko chhode baaki sabko dikhana
                .map((u) => (
                  <div key={u._id} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-purple-500/20 flex justify-between items-center transition group">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-orange-500 text-white text-[11px] font-black flex items-center justify-center shrink-0 uppercase">
                        {u.username ? u.username.charAt(0) : "U"}
                      </div>
                      <span className="text-xs font-bold text-zinc-300 truncate group-hover:text-white transition">
                        {u.username}
                      </span>
                    </div>
                    
                    <button 
                      onClick={() => startPrivateChat(u)}
                      className="text-[10px] bg-zinc-800 hover:bg-purple-600 text-zinc-300 hover:text-white font-extrabold px-2.5 py-1 rounded-md border border-zinc-700/60 hover:border-transparent transition cursor-pointer"
                    >
                      Chat 💬
                    </button>
                  </div>
                ))
              }
              {users.length <= 1 && (
                <div className="text-[11px] text-zinc-600 font-bold text-center pt-8">Koi doosra user active nahi mila 😢</div>
              )}
            </div>
          </div>

        </div>

      </div>
    </>
  );
}