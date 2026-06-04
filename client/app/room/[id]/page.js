"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import io from "socket.io-client";
import Navbar from "../../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

export default function ChatRoom() {
  const { id: roomId } = useParams();
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]); 
  const [blockedUsers, setBlockedUsers] = useState([]); // 🚫 Block list maintain karne ke liye state
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      window.location.href = "/";
      return;
    }
    const currentUser = JSON.parse(savedUser);
    setUser(currentUser);

    // 🔒 LocalStorage se purani block list fetch karo (safari/security safeguard)
    const savedBlocks = localStorage.getItem(`blocks_${currentUser.username}`);
    if (savedBlocks) {
      setBlockedUsers(JSON.parse(savedBlocks));
    }

    socketRef.current = io(BACKEND_URL, { transports: ["websocket"] });

    socketRef.current.emit("join_room", { room: roomId, user: currentUser });

    // 📩 Message Receive Handling
    socketRef.current.on("receive_message", (data) => {
      // 🚫 Dynamic Blocking Check on Receiver's End
      // Agar bhejti wala user is receiver ki block list me hai, toh message drop kar do
      const activeBlocks = JSON.parse(localStorage.getItem(`blocks_${currentUser.username}`) || "[]");
      if (data.isWhisper && activeBlocks.includes(data.sender)) {
        return; // System drop: Blocked user ka whisper handle nahi hoga
      }
      setMessages((prev) => [...prev, data]);
    });

    socketRef.current.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [roomId]);

  // 🚫 Toggle Block/Unblock Handler
  const toggleBlockUser = (targetUsername) => {
    if (!user || targetUsername === user.username) return;

    let updatedBlocks = [...blockedUsers];
    if (updatedBlocks.includes(targetUsername)) {
      updatedBlocks = updatedBlocks.filter((u) => u !== targetUsername);
      alert(`Bhai, ${targetUsername} ko unblock kar diya hai! ✅`);
    } else {
      updatedBlocks.push(targetUsername);
      alert(`Bhai, ${targetUsername} ko block maar diya hai! 🚫`);
    }

    setBlockedUsers(updatedBlocks);
    localStorage.setItem(`blocks_${user.username}`, JSON.stringify(updatedBlocks));
  };

  // ✉️ Send Message Handler (With Blocking System Check)
  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    let msgData = {
      room: roomId,
      sender: user.username,
      text: input,
      isWhisper: false,
      whisperTo: null,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // 🕵️‍♂️ Parse Whisper Command (/w @username message)
    if (input.startsWith("/w ")) {
      const match = input.match(/^\/w\s+@([^\s]+)\s+(.*)$/);
      if (match) {
        const targetUsername = match[1];
        const secretText = match[2];

        // 🛑 Rule 1: Apni side se check karo ki tumne use block toh nahi kiya
        if (blockedUsers.includes(targetUsername)) {
          alert("Bhai, tumne is bande ko block kiya hua hai. Pehle unblock karo! 🧐");
          return;
        }

        msgData.text = secretText;
        msgData.isWhisper = true;
        msgData.whisperTo = targetUsername;
      }
    }

    // Emit message to backend socket
    socketRef.current.emit("send_message", msgData);
    
    setMessages((prev) => [...prev, msgData]);
    setInput("");
  };

  // Whisper tag trigger helper
  const handleUserClick = (targetUsername) => {
    if (targetUsername === user?.username) return;
    
    if (blockedUsers.includes(targetUsername)) {
      alert("Bhai, yeh user blocked hai. Isko whisper nahi bhej sakte! 🛑");
      return;
    }
    setInput(`/w @${targetUsername} `);
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto">
        
        {/* Room Header */}
        <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex justify-between items-center backdrop-blur-md">
          <div>
            <h1 className="text-xl font-black text-purple-400 uppercase">#{roomId} Room</h1>
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">💡 Click user to tag/whisper | Use block option to instantly stop private mentions!</p>
          </div>
          <button onClick={() => window.location.href = "/room"} className="text-xs bg-zinc-800 text-zinc-300 font-bold px-3 py-1.5 rounded-lg transition">
            ← Lobby
          </button>
        </div>

        {/* Chat Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[72vh]">
          
          {/* Main Chat Feed Box */}
          <div className="lg:col-span-3 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm">
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              
              {messages.map((msg, index) => {
                const isMe = msg.sender === user?.username;
                
                // 🔒 Strict Whisper Visibility & Block Filter
                if (msg.isWhisper) {
                  const amITarget = msg.whisperTo === user?.username;
                  
                  // Agar main sender ya receiver nahi hu, toh hide karo
                  if (!isMe && !amITarget) return null;
                  
                  // Rule 2: Agar message mujhe aaya hai par bhejti wala meri block list me hai, toh display mat karo
                  if (amITarget && blockedUsers.includes(msg.sender)) return null;
                }

                return (
                  <div key={index} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-1.5 mb-0.5 px-1">
                      <span 
                        onClick={() => handleUserClick(msg.sender)}
                        className="text-[10px] text-zinc-500 font-bold cursor-pointer hover:text-purple-400 hover:underline"
                      >
                        {msg.sender}
                      </span>
                      {msg.isWhisper && (
                        <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1 rounded font-black uppercase">
                          🔒 Whisper to @{msg.whisperTo}
                        </span>
                      )}
                    </div>

                    <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold ${
                      msg.isWhisper 
                        ? "bg-gradient-to-br from-zinc-900 to-red-950/40 border border-red-500/30 text-red-200" 
                        : isMe 
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-tr-none" 
                        : "bg-zinc-800 text-zinc-200 rounded-tl-none"
                    }`}>
                      {msg.text}
                      <span className="block text-[8px] text-white/40 mt-1 text-right">{msg.time}</span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form Box */}
            <form onSubmit={sendMessage} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2">
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                placeholder="Message... (or click user to whisper)" 
                className="flex-1 bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-xs font-semibold outline-none text-zinc-200 focus:border-purple-500/40" 
              />
              <button type="submit" className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white cursor-pointer">
                Send 🚀
              </button>
            </form>
          </div>

          {/* Directory Sidebar */}
          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col backdrop-blur-md">
            <div className="mb-3 pb-2 border-b border-white/5">
              <h2 className="text-xs font-black text-zinc-400 uppercase">👥 Room Directory</h2>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {usersList.map((u) => {
                const isBlocked = blockedUsers.includes(u.username);
                return (
                  <div 
                    key={u._id}
                    className="p-2.5 rounded-xl bg-white/[0.01] border border-white/5 flex justify-between items-center transition group"
                  >
                    <div 
                      onClick={() => handleUserClick(u.username)}
                      className="flex items-center gap-2 overflow-hidden flex-1 cursor-pointer"
                    >
                      <span className={`text-[12px] ${isBlocked ? "text-red-500" : "text-green-500"}`}>●</span>
                      <span className={`text-xs font-bold truncate ${isBlocked ? "text-zinc-600 line-through" : "text-zinc-400 group-hover:text-white"}`}>
                        {u.username} {u.username === user?.username && "(You)"}
                      </span>
                    </div>
                    
                    {u.username !== user?.username && (
                      <button
                        type="button"
                        onClick={() => toggleBlockUser(u.username)}
                        className={`text-[9px] font-bold px-2 py-1 rounded transition border cursor-pointer ${
                          isBlocked 
                            ? "bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500 hover:text-white" 
                            : "bg-zinc-900 text-zinc-500 border-zinc-700/50 hover:bg-zinc-800 hover:text-red-400"
                        }`}
                      >
                        {isBlocked ? "Unblock" : "Block 🛑"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}