"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import io from "socket.io-client";
import Navbar from "../../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

// 🔌 GLOBAL INITIALIZATION: React lifecycle se baahar taaki memory leak na ho
let globalSocket = null;

export default function ChatRoom() {
  const { id: roomId } = useParams();
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]); 
  const [blockedUsers, setBlockedUsers] = useState([]); 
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

    // LocalStorage se blocks fetch karo safely
    const savedBlocks = localStorage.getItem(`blocks_${currentUser.username}`);
    if (savedBlocks) {
      setBlockedUsers(JSON.parse(savedBlocks));
    }

    // Singleton socket instance binding
    if (!globalSocket) {
      globalSocket = io(BACKEND_URL, { 
        transports: ["websocket", "polling"],
        withCredentials: true,
        autoConnect: true
      });
    }

    // Sync dynamic active room connection handshake
    globalSocket.emit("join_room", { room: roomId, user: currentUser });

    // 📩 🌟 NEW: DATABASE HISTORY LISTENER (Refresh Bug Fix)
    globalSocket.removeAllListeners("chat_history");
    globalSocket.on("chat_history", (history) => {
      console.log("📜 DB se aayi hui history:", history);
      if (history && history.length > 0) {
        setMessages(history);
      }
    });

    // 📩 SINGLE IMMUTABLE RECEIVER FUNCTION
    const handleIncomingMessage = (data) => {
      // Receiver block system check
      const activeBlocks = JSON.parse(localStorage.getItem(`blocks_${currentUser.username}`) || "[]");
      if (activeBlocks.includes(data.sender)) {
        return; // Drop packets from blocked users immediately
      }

      setMessages((prev) => {
        // Multi-layered unique mapping check using randomized hashes/timestamps
        const incomingId = data.id || `${data.sender}-${data.time}-${data.text}`;
        const exists = prev.some((msg) => {
          const existingId = msg.id || `${msg.sender}-${msg.time}-${msg.text}`;
          return String(existingId) === String(incomingId);
        });

        if (exists) {
          // Agar humne optimistic locally add kiya tha, toh server copy se update kar do (taaki profanity badwords transform ho saken)
          return prev.map((msg) => {
            const existingId = msg.id || `${msg.sender}-${msg.time}-${msg.text}`;
            if (String(existingId) === String(incomingId)) {
              return { ...msg, text: data.text }; 
            }
            return msg;
          });
        }
        return [...prev, data];
      });
    };

    // 🌟 RE-SUBSCRIPTION FORCE FLUSH (Deletes older listener loops instantly)
    globalSocket.removeAllListeners("receive_message");
    globalSocket.on("receive_message", handleIncomingMessage);

    globalSocket.removeAllListeners("update_users_status");
    globalSocket.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      // Cleanup custom sub listeners on tab lifecycle shift
      if (globalSocket) {
        globalSocket.off("receive_message", handleIncomingMessage);
      }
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

  // ✉️ Send Message Handler
  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    // Unique identification token string generate karna mandatory hai duplication kill karne ke liye
    const uniqueHashId = `msg-${user.username}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;

    let msgData = {
      id: uniqueHashId,
      room: roomId,
      sender: user.username,
      text: input.trim(),
      isWhisper: false,
      whisperTo: null,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Parse Whisper Command (/w @username message)
    if (input.startsWith("/w ")) {
      const match = input.match(/^\/w\s+@([^\s]+)\s+(.*)$/);
      if (match) {
        const targetUsername = match[1];
        const secretText = match[2];

        if (blockedUsers.includes(targetUsername)) {
          alert("Bhai, tumne is bande ko block kiya hua hai. Pehle unblock karo! 🧐");
          return;
        }

        msgData.text = secretText.trim();
        msgData.isWhisper = true;
        msgData.whisperTo = targetUsername;
      }
    }

    // 🌟 LOCAL OPTIMISTIC UPDATE: Message bhejte hi bina delay ke screen par add karo!
    setMessages((prev) => [...prev, msgData]);

    // 🔌 EMIT TRANSMISSION
    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", msgData);
    }
    
    setInput("");
  };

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
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">💡 Chat History Mode Syncing Active | Safe Cloud Database Storage Loaded ✅</p>
          </div>
          <button onClick={() => window.location.href = "/room"} className="text-xs bg-zinc-800 text-zinc-300 font-bold px-3 py-1.5 rounded-lg transition hover:bg-zinc-700">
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
                
                if (msg.isWhisper) {
                  const amITarget = msg.whisperTo === user?.username;
                  if (!isMe && !amITarget) return null;
                  if (amITarget && blockedUsers.includes(msg.sender)) return null;
                }

                const msgKey = msg.id || `idx-${index}`;

                return (
                  <div key={msgKey} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-1.5 mb-0.5 px-1">
                      <span 
                        onClick={() => handleUserClick(msg.sender)}
                        className="text-[10px] text-zinc-500 font-bold cursor-pointer hover:text-purple-400 hover:underline"
                      >
                        {msg.sender} {isMe && "(You)"}
                      </span>
                      {msg.isWhisper && (
                        <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1 rounded font-black uppercase">
                          🔒 Whisper to @{msg.whisperTo}
                        </span>
                      )}
                    </div>

                    <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold shadow-md ${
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
              <button type="submit" className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white cursor-pointer hover:opacity-90 active:scale-95 transition-all">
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
                    key={u._id || u.username}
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