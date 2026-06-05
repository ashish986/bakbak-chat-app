"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import io from "socket.io-client";
import Navbar from "../../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";
let globalSocket = null;

// 🎨 THEME PRESETS DATABASE
const THEMES = {
  midnight: {
    bg: "bg-[#0b0b0f]",
    chatBg: "bg-white/[0.01]",
    myBubble: "bg-gradient-to-r from-purple-600 to-indigo-600 text-white",
    otherBubble: "bg-zinc-800 text-zinc-200",
    name: "Midnight Violet"
  },
  cyberpunk: {
    bg: "bg-[#0f051d]",
    chatBg: "bg-fuchsia-950/10",
    myBubble: "bg-gradient-to-r from-pink-600 to-fuchsia-600 text-white border border-pink-400/30",
    otherBubble: "bg-zinc-900 text-cyan-400 border border-cyan-500/20",
    name: "Cyberpunk Neon"
  },
  forest: {
    bg: "bg-[#05140b]",
    chatBg: "bg-emerald-950/10",
    myBubble: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white",
    otherBubble: "bg-zinc-900 text-emerald-300 border border-emerald-500/10",
    name: "Deep Forest"
  },
  crimson: {
    bg: "bg-[#140505]",
    chatBg: "bg-rose-950/10",
    myBubble: "bg-gradient-to-r from-rose-600 to-orange-600 text-white",
    otherBubble: "bg-zinc-900 text-rose-300 border border-rose-500/10",
    name: "Crimson Rage"
  }
};

const QUICK_EMOJIS = ["😂", "🔥", "❤️", "👍", "😮", "👑", "💀", "💯"];
const TEXT_STICKERS = [
  { icon: "🤣", label: "HEHE", text: "🤣 [ HEHE BOI ] 🤣" },
  { icon: "🔥", label: "OP", text: "💥 [ O.P IN THE CHAT ] 💥" },
  { icon: "🫡", label: "SALUTE", text: "🫡 [ RESPECT + ] 🫡" },
  { icon: "😎", label: "ATTITUDE", text: "😎 [ SWAG LEVEL 100 ] 😎" },
  { icon: "💔", label: "SAD", text: "😭 [ MOYE MOYE ] 😭" },
  { icon: "🛑", label: "STOP", text: "✋ [ BAS KAR BHAI ! ] ✋" }
];

export default function ChatRoom() {
  const { id: roomId } = useParams();
  const [user, setUser] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false); // 🔒 TRACKING REGISTERED USER STATUS
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]); 
  const [blockedUsers, setBlockedUsers] = useState([]); 
  const [currentTheme, setCurrentTheme] = useState("midnight");
  const [showStickers, setShowStickers] = useState(false);
  const messagesEndRef = useRef(null);

  const theme = THEMES[currentTheme] || THEMES.midnight;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token"); // Token validation verify karne ke liye

    if (!savedUser) {
      window.location.href = "/";
      return;
    }
    const currentUser = JSON.parse(savedUser);
    setUser(currentUser);

    // 🔒 CHECKS: Agar user login/register karke aaya hoga toh uske paas token hoga aur username guest se shuru nahi hoga
    if (token && !currentUser.username.toLowerCase().startsWith("guest")) {
      setIsRegistered(true);
      
      // Khali registered users ke liye hi saved theme pull karo
      const savedTheme = localStorage.getItem(`theme_${roomId}`);
      if (savedTheme && THEMES[savedTheme]) {
        setCurrentTheme(savedTheme);
      }
    } else {
      setIsRegistered(false);
      setCurrentTheme("midnight"); // Guests strictly midnight theme par rahenge
    }

    const savedBlocks = localStorage.getItem(`blocks_${currentUser.username}`);
    if (savedBlocks) {
      setBlockedUsers(JSON.parse(savedBlocks));
    }

    if (!globalSocket) {
      globalSocket = io(BACKEND_URL, { 
        transports: ["websocket", "polling"],
        withCredentials: true,
        autoConnect: true
      });
    }

    globalSocket.emit("join_room", { room: roomId, user: currentUser });

    globalSocket.removeAllListeners("chat_history");
    globalSocket.on("chat_history", (history) => {
      if (history && history.length > 0) {
        setMessages(history);
      }
    });

    const handleIncomingMessage = (data) => {
      const activeBlocks = JSON.parse(localStorage.getItem(`blocks_${currentUser.username}`) || "[]");
      if (activeBlocks.includes(data.sender)) return;

      setMessages((prev) => {
        const incomingId = data.id || `${data.sender}-${data.time}-${data.text}`;
        const exists = prev.some((msg) => {
          const existingId = msg.id || `${msg.sender}-${msg.time}-${msg.text}`;
          return String(existingId) === String(incomingId);
        });

        if (exists) {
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

    globalSocket.removeAllListeners("receive_message");
    globalSocket.on("receive_message", handleIncomingMessage);

    globalSocket.removeAllListeners("update_users_status");
    globalSocket.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      if (globalSocket) {
        globalSocket.off("receive_message", handleIncomingMessage);
      }
    };
  }, [roomId]);

  // 🎨 CONTROL RESTRICTION: Theme changer lock for guests
  const changeTheme = (themeKey) => {
    if (!isRegistered) {
      alert("🚨 Premium Feature: Bhai, custom themes badalne ke liye pehle account Register ya Login karo! 😊");
      return;
    }
    setCurrentTheme(themeKey);
    localStorage.setItem(`theme_${roomId}`, themeKey);
  };

  const transmitMessage = (textToSend, isStickerFlag = false) => {
    if (!user) return;
    const uniqueHashId = `msg-${user.username}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;

    let msgData = {
      id: uniqueHashId,
      room: roomId,
      sender: user.username,
      text: textToSend,
      isWhisper: false,
      whisperTo: null,
      isSticker: isStickerFlag,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, msgData]);
    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", msgData);
    }
  };

  const sendMessageForm = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    transmitMessage(input.trim(), false);
    setInput("");
  };

  // 🎭 CONTROL RESTRICTION: Stickers lock for guests
  const sendSticker = (stickerText) => {
    if (!isRegistered) {
      alert("🔒 Restricted: Stickers bhejna sirf registered users ke liye allowed hai!");
      return;
    }
    transmitMessage(stickerText, true);
    setShowStickers(false);
  };

  // 🎭 CONTROL RESTRICTION: Emojis block for guests
  const appendEmoji = (emoji) => {
    if (!isRegistered) {
      alert("🔒 Restricted: Quick Emoji shortcut pane ke liye please register karein!");
      return;
    }
    setInput((prev) => prev + emoji);
  };

  return (
    <>
      <Navbar />
      <div className={`min-h-screen ${theme.bg} text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto transition-all duration-500`}>
        
        {/* Room Header */}
        <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 backdrop-blur-md">
          <div>
            <h1 className="text-xl font-black text-purple-400 uppercase">#{roomId} Room</h1>
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">
              {isRegistered ? "🌟 Premium Mode Active (Registered User) ✅" : "👤 Guest Account Mode (Features Restricted) 🔒"}
            </p>
          </div>
          
          {/* Theme Selector Pill Bar (Blur layout visually to create curiosity for guests) */}
          <div className={`flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/5 ${!isRegistered && "opacity-60 cursor-not-allowed"}`}>
            {Object.keys(THEMES).map((key) => (
              <button
                key={key}
                onClick={() => changeTheme(key)}
                className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all uppercase ${
                  currentTheme === key ? "bg-purple-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[70vh]">
          
          {/* Main Chat Feed Box */}
          <div className={`lg:col-span-3 ${theme.chatBg} border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm`}>
            
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, index) => {
                const isMe = msg.sender === user?.username;
                const msgKey = msg.id || `idx-${index}`;

                return (
                  <div key={msgKey} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <span className="text-[10px] text-zinc-500 font-bold mb-0.5 px-1">
                      {msg.sender} {isMe && "(You)"}
                    </span>

                    {msg.isSticker ? (
                      <div className="p-2 text-2xl font-black select-none">
                        {msg.text}
                        <span className="block text-[8px] text-zinc-600 font-normal mt-0.5 text-center">{msg.time}</span>
                      </div>
                    ) : (
                      <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold shadow-md ${
                        isMe ? theme.myBubble : theme.otherBubble
                      }`}>
                        {msg.text}
                        <span className="block text-[8px] opacity-50 mt-1 text-right">{msg.time}</span>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Sticker Drawer Box */}
            {showStickers && (
              <div className="absolute bottom-32 left-4 right-4 p-4 bg-zinc-950/95 border border-white/10 rounded-xl grid grid-cols-2 sm:grid-cols-3 gap-2 shadow-2xl z-50 animate-fade-in">
                <div className="col-span-full flex justify-between items-center mb-2">
                  <span className="text-[11px] font-black uppercase text-zinc-400">🔥 Premium Stickers Menu</span>
                  <button onClick={() => setShowStickers(false)} className="text-xs text-red-400 font-bold">Close ✖</button>
                </div>
                {TEXT_STICKERS.map((st, i) => (
                  <button
                    key={i}
                    onClick={() => sendSticker(st.text)}
                    className="p-3 rounded-lg bg-white/5 border border-white/5 text-left text-xs font-bold hover:bg-purple-600/20 hover:border-purple-500/50 flex items-center gap-2 transition"
                  >
                    <span>{st.icon}</span>
                    <span className="text-zinc-300">{st.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Footer Toolbar */}
            <div className="px-3 py-1.5 bg-black/20 border-t border-white/5 flex items-center justify-between gap-2">
              <div className="flex gap-1 overflow-x-auto custom-scrollbar">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    onClick={() => {
                      if (!isRegistered) {
                        alert("🔒 Feature Locked: Emojis panel registered users ke liye hai!");
                        return;
                      }
                      appendEmoji(em);
                    }}
                    className="text-sm p-1.5 rounded-lg hover:bg-white/5 active:scale-90 transition select-none"
                  >
                    {em}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isRegistered) {
                    alert("🚨 Stickers use karne ke liye please registered account se login karein!");
                    return;
                  }
                  setShowStickers(!showStickers);
                }}
                className="text-[10px] bg-purple-600/20 text-purple-400 border border-purple-500/30 font-black px-2.5 py-1 rounded-lg hover:bg-purple-600 hover:text-white transition"
              >
                🎭 STICKERS {!isRegistered && "🔒"}
              </button>
            </div>

            {/* Input Form Box */}
            <form onSubmit={sendMessageForm} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2">
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                placeholder={isRegistered ? "Type message here..." : "Type here... (Sign up to unlock custom themes & stickers!)"} 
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
              <h2 className="text-xs font-black text-zinc-400 uppercase">👥 Active Room</h2>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {usersList.map((u) => (
                <div key={u._id || u.username} className="p-2.5 rounded-xl bg-white/[0.01] border border-white/5 flex items-center gap-2">
                  <span className="text-[12px] text-green-500">●</span>
                  <span className="text-xs font-bold text-zinc-400 truncate">{u.username}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}