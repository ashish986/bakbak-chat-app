"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";

export default function Dashboard() {
  const [currentUser, setCurrentUser] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const userJson = localStorage.getItem("user");
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
  }, []);

  // 🚀 YEH RAHI AAPKI 5 PREMIUM ROOMS KI LIST UNQIUE URL IDs KE SATH
  const chatRooms = [
    { 
      id: "general", 
      name: "General Room", 
      desc: "Sab ke liye open room. Karo jitni bakbak karni hai!", 
      icon: "💬", 
      color: "from-blue-500 to-cyan-400" 
    },
    { 
      id: "gaming", 
      name: "Gaming Zone", 
      desc: "BGMI, Valorant, GTA V ke teammates dhoondo aur squad banao.", 
      icon: "🎮", 
      color: "from-purple-500 to-pink-500" 
    },
    { 
      id: "coding", 
      name: "Devs Lounge", 
      desc: "Bugs, errors aur coding projects par charcha karne ki jagah.", 
      icon: "💻", 
      color: "from-green-500 to-emerald-400" 
    },
    { 
      id: "memes", 
      name: "Meme Adda", 
      desc: "Din bhar ke best memes aur hassi-mazaak ka adda.", 
      icon: "🤣", 
      color: "from-yellow-500 to-orange-500" 
    },
    { 
      id: "crypto", 
      name: "Crypto & Stock", 
      desc: "Market kab upar jayega aur kab neeche, yahan discuss karo.", 
      icon: "📈", 
      color: "from-red-500 to-rose-400" 
    }
  ];

  return (
    <>
      {/* Original Navbar wapas apni jagah par */}
      <Navbar />

      <div className="min-h-screen bg-[#0b0b0f] text-white pt-28 px-6 md:px-12 relative overflow-hidden">
        
        {/* Decorative Neon Background Blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full -z-10" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-orange-500/10 blur-[120px] rounded-full -z-10" />

        <div className="max-w-6xl mx-auto">
          
          {/* Top Profile Welcome Section */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-xl p-6 md:p-8 rounded-3xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl mb-12">
            <div>
              <h1 className="text-3xl md:text-5xl font-black mb-2 flex items-center gap-3">
                Hey, <span className="bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
                  {currentUser?.username || "BakBaki"}
                </span> 🚀
              </h1>
              <p className="text-zinc-400 font-medium">Welcome back to BakBak. Select a room and start chatting!</p>
            </div>
            
            <div className="bg-black/40 border border-white/5 px-4 py-2 rounded-2xl text-center">
              <span className="text-zinc-500 text-xs block font-bold uppercase tracking-wider">Status</span>
              <span className="text-green-400 text-sm font-black flex items-center gap-1.5 justify-center mt-0.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> Connected
              </span>
            </div>
          </div>

          {/* Section Heading */}
          <div className="mb-8">
            <h2 className="text-2xl font-black">Chose Your BakBak Room</h2>
            <p className="text-zinc-500 text-sm">Jis topic me interest hai, us room me ghuso aur shuru ho jao</p>
          </div>

          {/* 🎴 GRID LIST OF ROOMS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {chatRooms.map((room) => (
              <div 
                key={room.id}
                className="group bg-white/5 hover:bg-white/[0.08] border border-white/10 hover:border-purple-500/30 rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 shadow-lg hover:shadow-purple-500/5 hover:-translate-y-1.5"
              >
                <div>
                  {/* Styled Icon */}
                  <div className="text-3xl mb-4 bg-black/40 w-14 h-14 rounded-xl flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform shadow-inner">
                    {room.icon}
                  </div>
                  
                  {/* Room Name with Dynamic Hover Glow */}
                  <h3 className="text-xl font-bold mb-2 group-hover:text-purple-400 transition-colors">
                    #{room.name}
                  </h3>
                  
                  {/* Description */}
                  <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                    {room.desc}
                  </p>
                </div>

                {/* Action Area */}
                <div className="flex justify-between items-center pt-4 border-t border-white/5">
                  <span className="text-xs text-zinc-500 font-semibold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Active Now
                  </span>
                  
                  {/* 🟢 CLICK KARTE HI EXACT ROOM ID PAR REDIRECT KAREGA */}
                  <button 
                    onClick={() => router.push(`/room/${room.id}`)}
                    className="bg-gradient-to-r from-purple-600 to-orange-500 px-5 py-2.5 rounded-xl text-xs font-bold text-white transition-all hover:scale-[1.03] active:scale-95 shadow-lg shadow-purple-600/10 cursor-pointer"
                  >
                    Enter Chat →
                  </button>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </>
  );
}