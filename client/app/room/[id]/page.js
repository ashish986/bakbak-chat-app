"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import io from "socket.io-client";
import Navbar from "../../../components/Navbar"; // ✅ Valid Path

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";
let globalSocket = null;

const THEMES = {
  midnight: { bg: "bg-[#0b0b0f]", chatBg: "bg-white/[0.01]", myBubble: "bg-gradient-to-r from-purple-600 to-indigo-600 text-white", otherBubble: "bg-zinc-800 text-zinc-200", name: "Midnight Violet" },
  cyberpunk: { bg: "bg-[#0f051d]", chatBg: "bg-fuchsia-950/10", myBubble: "bg-gradient-to-r from-pink-600 to-fuchsia-600 text-white border border-pink-400/30", otherBubble: "bg-zinc-900 text-cyan-400 border border-cyan-500/20", name: "Cyberpunk Neon" },
  forest: { bg: "bg-[#05140b]", chatBg: "bg-emerald-950/10", myBubble: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white", otherBubble: "bg-zinc-900 text-emerald-300 border border-emerald-500/10", name: "Deep Forest" },
  crimson: { bg: "bg-[#140505]", chatBg: "bg-rose-950/10", myBubble: "bg-gradient-to-r from-rose-600 to-orange-600 text-white", otherBubble: "bg-zinc-900 text-rose-300 border border-rose-500/10", name: "Crimson Rage" }
};

export default function ChatRoom() {
  const { id: roomId } = useParams();
  const [user, setUser] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false); 
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]); 
  const [currentTheme, setCurrentTheme] = useState("midnight");
  
  // Dropdown states for Sidebar active panel
  const [activeMenuUser, setActiveMenuUser] = useState(null);
  
  // Isolated Pvt Chat window settings
  const [pvtChatTarget, setPvtChatTarget] = useState(null);
  const [pvtMessages, setPvtMessages] = useState([]);
  const [pvtInput, setPvtInput] = useState("");

  const messagesEndRef = useRef(null);
  const pvtMessagesEndRef = useRef(null);
  const mainChatInputRef = useRef(null);
  const menuRef = useRef(null);
  const theme = THEMES[currentTheme] || THEMES.midnight;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    pvtMessagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [pvtMessages]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setActiveMenuUser(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!savedUser) {
      window.location.href = "/";
      return;
    }
    const currentUser = JSON.parse(savedUser);
    setUser(currentUser);

    if (token && !currentUser.username.toLowerCase().startsWith("guest")) {
      setIsRegistered(true);
    }

    if (!globalSocket) {
      globalSocket = io(BACKEND_URL, { 
        transports: ["websocket", "polling"],
        withCredentials: true
      });
    }

    globalSocket.emit("join_room", { room: roomId, user: currentUser });

    globalSocket.on("chat_history", (history) => {
      if (history && history.length > 0) {
        // Direct local storage extraction to bypass react rendering queues
        const storageUser = localStorage.getItem("user");
        if (!storageUser) return;
        const myName = JSON.parse(storageUser).username?.trim().toLowerCase();
        
        // 1. Room Level Filter (Regular and Whisper)
        const filteredRoomLogs = history.filter((msg) => {
          if (msg.isPrivatePopup) return false; 
          if (msg.isWhisper) {
            const senderName = msg.sender?.trim().toLowerCase();
            const targetName = msg.whisperTo?.trim().toLowerCase();
            return (targetName === myName || senderName === myName);
          }
          return true;
        });
        setMessages(filteredRoomLogs);

        // 2. Separate Sidebar Popup window logs
        const popupLogs = history.filter((msg) => msg.isPrivatePopup);
        setPvtMessages(popupLogs);
      }
    });

    globalSocket.on("receive_message", (data) => {
      // 🔥 BULLETPROOF FIX: State dependencies se chutkara, direct clean browser reference
      const storageUser = localStorage.getItem("user");
      if (!storageUser) return;
      const myName = JSON.parse(storageUser).username?.trim().toLowerCase();

      // 💻 CASE A: SIDEBAR LIST SE SEPARATE PRIVATE POPUP CHAT WINDOW
      if (data.isPrivatePopup) {
        const senderName = data.sender?.trim().toLowerCase();
        const targetName = data.pvtTarget?.trim().toLowerCase();

        if (targetName === myName || senderName === myName) {
          setPvtMessages((prev) => {
            const incomingId = data.id || `pvt-${data.sender}-${data.time}`;
            if (prev.some((msg) => msg.id === incomingId)) return prev;
            return [...prev, data];
          });
          
          if (targetName === myName && pvtChatTarget !== data.sender) {
            setPvtChatTarget(data.sender); 
          }
        }
        return; 
      }

      // 🤫 CASE B: MAIN ROOM CHAT WHISPER (Render fix for receiver)
      if (data.isWhisper) {
        const senderName = data.sender?.trim().toLowerCase();
        const targetName = data.whisperTo?.trim().toLowerCase();

        // Agar aap na sender hain aur na target user, toh message drop ho jayega (completely private)
        if (targetName !== myName && senderName !== myName) {
          return; 
        }
      }

      setMessages((prev) => {
        const incomingId = data.id || `${data.sender}-${data.time}`;
        if (prev.some((msg) => msg.id === incomingId)) return prev;
        return [...prev, data];
      });
    });

    globalSocket.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      if (globalSocket) {
        globalSocket.off("receive_message");
        globalSocket.off("chat_history");
      }
    };
  }, [roomId, pvtChatTarget]);

  // Main Room Transmit Core
  const transmitMessage = (textToSend) => {
    const storageUser = localStorage.getItem("user");
    if (!storageUser) return;
    const currentLoggedUser = JSON.parse(storageUser);

    const uniqueHashId = `msg-${currentLoggedUser.username}-${Date.now()}`;
    let isWhisper = false;
    let whisperTo = null;
    let finalCleanText = textToSend;

    // Command parser: `/whisper [username] [message]`
    if (textToSend.startsWith("/whisper ")) {
      const parts = textToSend.split(" ");
      if (parts.length >= 3) {
        isWhisper = true;
        whisperTo = parts[1].trim();
        finalCleanText = parts.slice(2).join(" ");
      }
    }

    let msgData = {
      id: uniqueHashId,
      room: roomId,
      sender: currentLoggedUser.username,
      text: finalCleanText,
      isWhisper: isWhisper,
      whisperTo: whisperTo,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", msgData);
    }
  };

  const sendMessageForm = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    transmitMessage(input.trim());
    setInput("");
  };

  // Popup Box Form Sender Module
  const sendPrivatePopupMessage = (e) => {
    e.preventDefault();
    const storageUser = localStorage.getItem("user");
    if (!pvtInput.trim() || !pvtChatTarget || !storageUser) return;
    
    const currentLoggedUser = JSON.parse(storageUser);

    const pvtData = {
      id: `pvt-${currentLoggedUser.username}-${Date.now()}`,
      room: roomId,
      sender: currentLoggedUser.username,
      pvtTarget: pvtChatTarget,
      text: pvtInput.trim(),
      isPrivatePopup: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", pvtData);
    }
    setPvtInput("");
  };

  const handleMessageNameClickWhisper = (clickedUser) => {
    if (user && clickedUser === user.username) return; 
    setInput(`/whisper ${clickedUser} `);
    mainChatInputRef.current?.focus();
  };

  const handleSidebarOpenPvtWindow = (targetUser) => {
    setPvtChatTarget(targetUser);
    setActiveMenuUser(null);
  };

  return (
    <>
      <Navbar />
      
      {/* Sleek Minimal Custom Scrollbar styles */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.01);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(147, 51, 234, 0.4);
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(147, 51, 234, 0.7);
        }
      `}</style>

      <div className={`min-h-screen ${theme.bg} text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto transition-all relative overflow-hidden`}>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[75vh]">
          {/* Main Feed Chat Box Layout */}
          <div className={`lg:col-span-3 ${theme.chatBg} border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm`}>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, idx) => {
                const isMe = msg.sender === user?.username;
                return (
                  <div key={msg.id || idx} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-1.5 mb-0.5 px-1">
                      <span 
                        onClick={() => handleMessageNameClickWhisper(msg.sender)}
                        className="text-[10px] text-zinc-500 font-bold hover:text-purple-400 cursor-pointer transition-colors border-b border-dotted border-zinc-700 hover:border-purple-400"
                        title="Click to whisper inside room"
                      >
                        {msg.sender}
                      </span>

                      {msg.isWhisper && (
                        <span className="text-[8px] bg-amber-500/20 text-amber-400 font-extrabold px-1.5 py-0.5 rounded border border-amber-500/30 uppercase tracking-wider animate-pulse">
                          🤫 Whisper {msg.sender === user?.username ? `(to ${msg.whisperTo})` : "(to You)"}
                        </span>
                      )}
                    </div>

                    <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold shadow-md ${
                      msg.isWhisper ? "bg-gradient-to-br from-zinc-900 to-amber-950/40 border border-amber-500/30 text-amber-200" : isMe ? theme.myBubble : theme.otherBubble
                    }`}>
                      {msg.text}
                      <span className="block text-[8px] opacity-50 mt-1 text-right">{msg.time}</span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar form for Room */}
            <form onSubmit={sendMessageForm} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2 relative z-50">
              <input 
                ref={mainChatInputRef}
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                placeholder="Type message... (Click anyone's name inside chat logs to whisper 🤫)" 
                className="flex-1 bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-xs font-semibold outline-none text-zinc-200" 
              />
              <button type="submit" className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white">Send 🚀</button>
            </form>
          </div>

          {/* Right Sidebar Active List Panel */}
          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col relative">
            <div className="mb-3 pb-2 border-b border-white/5">
              <h2 className="text-xs font-black text-zinc-400 uppercase">👥 Active Users</h2>
              <p className="text-[9px] text-zinc-600">Click username for special actions</p>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {usersList.map((u, idx) => {
                const isCurrentMenuOpen = activeMenuUser === u.username;
                const isUserSelf = u.username === user?.username;

                return (
                  <div key={idx} className="relative">
                    <div 
                      onClick={() => !isUserSelf && setActiveMenuUser(isCurrentMenuOpen ? null : u.username)}
                      className="p-2.5 rounded-xl bg-white/[0.01] border border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/[0.04] transition-all group"
                    >
                      <span className="text-xs font-bold text-zinc-400 truncate">
                        {u.username} {isUserSelf && <span className="text-zinc-500 text-[10px] font-normal">(You)</span>}
                      </span>
                      {!isUserSelf && <span className="text-[12px] text-zinc-500 group-hover:text-zinc-300 transition-colors">⚙️</span>}
                    </div>

                    {isCurrentMenuOpen && (
                      <div ref={menuRef} className="absolute right-2 top-11 w-48 bg-[#0f0f14] border border-white/10 rounded-xl p-1.5 shadow-2xl z-50 space-y-1">
                        <button 
                          onClick={() => handleSidebarOpenPvtWindow(u.username)}
                          className="w-full text-left px-3 py-2 text-[11px] font-bold text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2 transition"
                        >
                          💬 Chat Pvt (Whisper)
                        </button>
                        <button 
                          onClick={() => { alert("Profile system coming soon!"); setActiveMenuUser(null); }}
                          className="w-full text-left px-3 py-2 text-[11px] font-bold text-zinc-400 hover:bg-white/5 rounded-lg flex items-center gap-2 transition"
                        >
                          👤 User Profile
                        </button>
                        <button 
                          onClick={() => { alert(`${u.username} has been blocked.`); setActiveMenuUser(null); }}
                          className="w-full text-left px-3 py-2 text-[11px] font-bold text-red-400 hover:bg-red-500/10 rounded-lg flex items-center gap-2 transition border-t border-white/5"
                        >
                          🚫 Blocked
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 💻 INDEPENDENT POPUP MODAL WINDOW */}
      {pvtChatTarget && (
        <div className="fixed bottom-4 right-4 w-80 h-96 bg-zinc-950 border-2 border-purple-500/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50">
          <div className="bg-gradient-to-r from-purple-900 via-indigo-950 to-zinc-950 px-3 py-2.5 border-b border-white/10 flex justify-between items-center">
            <span className="text-xs font-black text-zinc-200">🔒 Pvt Chat Window: {pvtChatTarget}</span>
            <button onClick={() => setPvtChatTarget(null)} className="text-[11px] text-zinc-400 hover:text-red-400 bg-white/5 px-1.5 py-0.5 rounded">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-black/40 custom-scrollbar">
            {pvtMessages
              .filter(m => (m.sender === pvtChatTarget && m.pvtTarget === user?.username) || (m.sender === user?.username && m.pvtTarget === pvtChatTarget))
              .map((pMsg, idx) => {
                const isPvtMe = pMsg.sender === user?.username;
                return (
                  <div key={idx} className={`flex flex-col ${isPvtMe ? "items-end" : "items-start"}`}>
                    <div className={`p-2.5 rounded-xl text-[11px] font-semibold max-w-[220px] break-words shadow-sm ${
                      isPvtMe ? "bg-purple-600 text-white rounded-tr-none" : "bg-zinc-800 text-zinc-200 rounded-tl-none"
                    }`}>
                      {pMsg.text}
                      <span className="block text-[7px] opacity-40 text-right mt-0.5">{pMsg.time}</span>
                    </div>
                  </div>
                );
              })}
            <div ref={pvtMessagesEndRef} />
          </div>
          <form onSubmit={sendPrivatePopupMessage} className="p-2 bg-zinc-900/90 border-t border-white/10 flex gap-1.5">
            <input type="text" value={pvtInput} onChange={(e) => setPvtInput(e.target.value)} placeholder="Type isolated private message..." className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-[11px] text-white outline-none" />
            <button type="submit" className="px-3 bg-purple-600 hover:bg-purple-500 rounded-lg text-[11px] font-bold text-white">Send</button>
          </form>
        </div>
      )}
    </>
  );
}