"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import io from "socket.io-client";
import Navbar from "../../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";
let globalSocket = null;

const THEMES = {
  midnight: { bg: "bg-[#0b0b0f]", chatBg: "bg-white/[0.01]", myBubble: "bg-gradient-to-r from-purple-600 to-indigo-600 text-white", otherBubble: "bg-zinc-800 text-zinc-200", name: "Midnight Violet" },
  cyberpunk: { bg: "bg-[#0f051d]", chatBg: "bg-fuchsia-950/10", myBubble: "bg-gradient-to-r from-pink-600 to-fuchsia-600 text-white border border-pink-400/30", otherBubble: "bg-zinc-900 text-cyan-400 border border-cyan-500/20", name: "Cyberpunk Neon" },
  forest: { bg: "bg-[#05140b]", chatBg: "bg-emerald-950/10", myBubble: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white", otherBubble: "bg-zinc-900 text-emerald-300 border border-emerald-500/10", name: "Deep Forest" },
  crimson: { bg: "bg-[#140505]", chatBg: "bg-rose-950/10", myBubble: "bg-gradient-to-r from-rose-600 to-orange-600 text-white", otherBubble: "bg-zinc-900 text-rose-300 border border-rose-500/10", name: "Crimson Rage" }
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
  const [isRegistered, setIsRegistered] = useState(false); 
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]); 
  const [currentTheme, setCurrentTheme] = useState("midnight");
  const [showStickers, setShowStickers] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  // 🚫 Dropdown Menu & Mute States
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [activeMenuUser, setActiveMenuUser] = useState(null);

  // 🔔 Alerts Trigger
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const fileInputRef = useRef(null); 
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const messagesEndRef = useRef(null);
  const mainChatInputRef = useRef(null); // Autofill focus tracker
  const audioNotificationRef = useRef(null);
  const menuRef = useRef(null);
  const theme = THEMES[currentTheme] || THEMES.midnight;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Click outside sidebar popup listener to auto close dropdown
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
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission !== "granted" && Notification.permission !== "denied") {
        Notification.requestPermission();
      }
    }
  }, []);

  useEffect(() => {
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) New Mail | #${roomId}`;
    } else {
      document.title = `BakBak - #${roomId}`;
    }
  }, [unreadCount, roomId]);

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
      const savedTheme = localStorage.getItem(`theme_${roomId}`);
      if (savedTheme && THEMES[savedTheme]) {
        setCurrentTheme(savedTheme);
      }
    } else {
      setIsRegistered(false);
      setCurrentTheme("midnight");
    }

    if (!globalSocket) {
      globalSocket = io(BACKEND_URL, { 
        transports: ["websocket", "polling"],
        withCredentials: true,
        autoConnect: true
      });
    }

    globalSocket.emit("join_room", { room: roomId, user: currentUser });

    // History log logic integration
    globalSocket.removeAllListeners("chat_history");
    globalSocket.on("chat_history", (history) => {
      if (history && history.length > 0) {
        // 🔒 Room Feed Filter: Load only relevant logs for this specific client
        const safeFilteredHistory = history.filter((msg) => {
          if (!msg.isWhisper) return true;
          const myName = currentUser?.username?.trim().toLowerCase();
          const senderName = msg.sender?.trim().toLowerCase();
          const targetName = msg.whisperTo?.trim().toLowerCase();
          return (targetName === myName || senderName === myName);
        });
        setMessages(safeFilteredHistory);
      }
    });

    const handleIncomingMessage = (data) => {
      if (blockedUsers.includes(data.sender?.toLowerCase())) return;

      // 🔒 STRICT WHISPER FEED ROUTING
      if (data.isWhisper) {
        const myName = currentUser?.username?.trim().toLowerCase();
        const senderName = data.sender?.trim().toLowerCase();
        const targetName = data.whisperTo?.trim().toLowerCase();

        // Agar message na maine bheja hai aur na mujhe mila hai, toh feed mein block karo (kisiko show nahi hoga)
        if (targetName !== myName && senderName !== myName) {
          return;
        }
      }

      setMessages((prev) => {
        const incomingId = data.id || `${data.sender}-${data.time}-${data.text}`;
        const exists = prev.some((msg) => (msg.id || `${msg.sender}-${msg.time}-${msg.text}`) === incomingId);
        if (exists) return prev;

        // Alerts handler
        if (data.sender !== currentUser?.username) {
          if (audioNotificationRef.current && soundEnabled) {
            audioNotificationRef.current.play().catch(err => console.log(err));
          }

          if (document.hidden) {
            setUnreadCount((c) => c + 1);
            if ("Notification" in window && Notification.permission === "granted") {
              const notifTitle = data.isWhisper ? `🤫 Whisper from ${data.sender}` : `Message from ${data.sender}`;
              new Notification(notifTitle, {
                body: data.isSticker ? "🎭 Sent a sticker" : data.text,
                icon: "/favicon.ico"
              });
            }
          }
        }
        return [...prev, data];
      });
    };

    const handleAdminKickNotice = (data) => {
      const myUsername = currentUser?.username || "Guest";
      if (data.targetUsername.toLowerCase() === myUsername.toLowerCase()) {
        alert(data.message || "🚨 ACCESS REVOKED: You have been kicked out by the Admin!");
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        window.location.href = "/"; 
      }
    };

    globalSocket.removeAllListeners("receive_message");
    globalSocket.on("receive_message", handleIncomingMessage);

    globalSocket.removeAllListeners("user_got_kicked");
    globalSocket.on("user_got_kicked", handleAdminKickNotice);

    globalSocket.removeAllListeners("update_users_status");
    globalSocket.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      if (globalSocket) {
        globalSocket.off("receive_message", handleIncomingMessage);
        globalSocket.off("user_got_kicked", handleAdminKickNotice);
      }
    };
  }, [roomId, soundEnabled, blockedUsers]);

  const changeTheme = (themeKey) => {
    if (!isRegistered) return;
    setCurrentTheme(themeKey);
    localStorage.setItem(`theme_${roomId}`, themeKey);
  };

  // Transmission Core Module
  const transmitMessage = (textToSend, extraProps = {}) => {
    if (!user) return;
    const uniqueHashId = `msg-${user.username}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;

    let isWhisper = false;
    let whisperTo = null;
    let finalCleanText = textToSend;

    // Command parser: `/whisper targetMsg text...`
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
      sender: user.username,
      text: finalCleanText,
      isWhisper: isWhisper,
      whisperTo: whisperTo,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...extraProps
    };

    // Apne feed box layout par instantly append karein
    setMessages((prev) => [...prev, msgData]);
    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", msgData);
    }
  };

  const sendMessageForm = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    transmitMessage(input.trim(), { isSticker: false });
    setInput("");
  };

  const sendSticker = (stickerText) => {
    transmitMessage(stickerText, { isSticker: true });
    setShowStickers(false);
  };

  const appendEmoji = (emoji) => {
    setInput((prev) => prev + emoji);
  };

  // 💬 SIDEBAR ACTION: Autofill Whisper command into the Main Room Chat Input Box
  const handleWhisperClickTrigger = (targetUser) => {
    setInput(`/whisper ${targetUser} `);
    setActiveMenuUser(null);
    setTimeout(() => {
      mainChatInputRef.current?.focus(); // Focus cursor automatically
    }, 50);
  };

  const handleViewProfileAction = (targetUser) => {
    alert(`👤 User Profile: ${targetUser}\nStatus: Active Member`);
    setActiveMenuUser(null);
  };

  const handleBlockUserAction = (targetUser) => {
    const lowerName = targetUser.toLowerCase();
    if (!blockedUsers.includes(lowerName)) {
      setBlockedUsers([...blockedUsers, lowerName]);
      alert(`🚫 ${targetUser} has been muted on your screen successfully!`);
    }
    setActiveMenuUser(null);
  };

  const handleImageBrowse = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("❌ Please select an image file only!");
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      transmitMessage(reader.result, { isImage: true }); 
    };
    e.target.value = null;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          transmitMessage(reader.result, { isAudio: true });
        };
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <>
      <Navbar />
      <audio ref={audioNotificationRef} src="https://assets.mixkit.co/active_storage/sfx/2357/2357-84.wav" preload="auto" />

      <div className={`min-h-screen ${theme.bg} text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto transition-all duration-500 overflow-hidden`}>
        
        {/* Header Section */}
        <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 backdrop-blur-md">
          <div>
            <h1 className="text-xl font-black text-purple-400 uppercase">#{roomId} Room</h1>
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">
              {isRegistered ? "🌟 Premium Vibe Active ✅" : "👤 Guest Mode Open (Media Locked 🔒)"}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-xl border transition-all ${
                soundEnabled ? "bg-green-600/20 border-green-500 text-green-400" : "bg-zinc-800 border-zinc-700 text-zinc-500"
              }`}
            >
              {soundEnabled ? "🔊 Sound: On" : "🔇 Sound: Muted"}
            </button>

            <div className={`flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/5 ${!isRegistered && "opacity-30 pointer-events-none"}`}>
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
        </div>

        {/* Layout Panels Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[70vh] relative">
          <div className={`lg:col-span-3 ${theme.chatBg} border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm`}>
            
            {/* Main Unified Room Feed Canvas */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, index) => {
                const isSystem = msg.isSystemNotice;
                const isMe = msg.sender === user?.username && !isSystem;
                const msgKey = msg.id || `idx-${index}`;

                if (isSystem) {
                  return (
                    <div key={msgKey} className="w-full flex justify-center my-2">
                      <div className="bg-red-950/40 border border-red-500/20 text-red-400 text-[11px] font-black tracking-wide px-4 py-2 rounded-xl uppercase animate-pulse shadow-md">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msgKey} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    
                    {/* User and Whisper Indicator Text Badges */}
                    <div className="flex items-center gap-1.5 mb-0.5 px-1">
                      <span className="text-[10px] text-zinc-500 font-bold">{msg.sender}</span>
                      {msg.isWhisper && (
                        <span className="text-[8px] bg-amber-500/20 text-amber-400 font-extrabold px-1.5 py-0.5 rounded border border-amber-500/30 uppercase tracking-wider animate-pulse">
                          🤫 Whisper ({msg.sender === user?.username ? `to ${msg.whisperTo}` : "Private"})
                        </span>
                      )}
                    </div>

                    {msg.isSticker ? (
                      <div className="p-2 text-2xl font-black select-none animate-pulse">{msg.text}</div>
                    ) : msg.isImage || (msg.text && msg.text.startsWith("data:image")) || (msg.text && msg.text.startsWith("http") && msg.text.match(/\.(jpeg|jpg|gif|png|webp)/i)) ? (
                      <div className="p-1 rounded-xl bg-zinc-900 border border-white/10 max-w-sm overflow-hidden shadow-xl">
                        <img src={msg.text} alt="Shared Clip" className="w-full max-h-60 object-cover rounded-lg" />
                        <span className="block text-[8px] text-white/40 px-1 mt-1 text-right">{msg.time}</span>
                      </div>
                    ) : msg.isAudio || (msg.text && msg.text.startsWith("data:audio")) ? (
                      <div className="p-2 rounded-2xl bg-zinc-900/90 border border-purple-500/20 max-w-xs flex flex-col shadow-md">
                        <audio src={msg.text} controls className="h-8 max-w-[240px] custom-audio-player" />
                        <span className="block text-[7px] text-purple-400/60 text-right pr-1 font-bold">{msg.time} 🎙️ Voice Note</span>
                      </div>
                    ) : (
                      <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold shadow-md ${
                        msg.isWhisper ? "bg-gradient-to-br from-zinc-900 to-amber-950/40 border border-amber-500/30 text-amber-200" : isMe ? theme.myBubble : theme.otherBubble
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

            {/* Sticker Panel overlay */}
            <div className={`absolute bottom-[115px] left-0 right-0 h-28 bg-zinc-950/95 border-y border-white/10 backdrop-blur-md p-3 flex flex-col justify-center gap-2 transform transition-transform duration-300 ease-in-out z-40 ${
              showStickers ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
            }`}>
              <span className="text-[10px] font-black uppercase text-purple-400 tracking-wider">⚡ Premium Text Stickers Drawer</span>
              <div className="flex gap-2 overflow-x-auto custom-scrollbar py-1">
                {TEXT_STICKERS.map((st, i) => (
                  <button key={i} onClick={() => sendSticker(st.text)} className="px-3 py-2 rounded-xl bg-white/5 border border-white/5 text-xs font-bold hover:bg-purple-600/30 hover:border-purple-500/50 flex items-center gap-1.5 transition shrink-0">
                    <span>{st.icon}</span>
                    <span className="text-zinc-300 text-[11px]">{st.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <input type="file" ref={fileInputRef} onChange={handleImageBrowse} accept="image/*" className="hidden" />

            {/* Quick Actions Action bar */}
            <div className="px-3 py-1.5 bg-black/20 border-t border-white/5 flex items-center justify-between gap-2">
              <div className="flex gap-1 overflow-x-auto custom-scrollbar items-center">
                {isRegistered && (
                  <button type="button" onClick={() => fileInputRef.current.click()} className="text-xs bg-zinc-900 border border-white/5 p-2 rounded-lg hover:text-purple-400 transition" title="Browse and Upload Image">🔗</button>
                )}
                {QUICK_EMOJIS.map((em) => (
                  <button key={em} onClick={() => isRegistered && appendEmoji(em)} className={`text-sm p-1.5 rounded-lg hover:bg-white/5 transition ${!isRegistered && "opacity-20 pointer-events-none"}`}>{em}</button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {isRegistered && (
                  <button type="button" onMouseDown={startRecording} onMouseUp={stopRecording} onTouchStart={startRecording} onTouchEnd={stopRecording} className={`text-xs font-bold px-3 py-2 rounded-lg border transition select-none ${isRecording ? "bg-red-600 border-red-500" : "bg-zinc-900 border-white/5 hover:text-purple-400"}`}>
                    {isRecording ? "🔴 SLIDING..." : "🎙️ MIC"}
                  </button>
                )}
                <button type="button" onClick={() => isRegistered && setShowStickers(!showStickers)} className={`text-[10px] font-black px-2.5 py-2 rounded-lg border transition-all ${!isRegistered ? "opacity-20 pointer-events-none" : "bg-purple-600/20 text-purple-400 border-purple-500/30 hover:bg-purple-600 hover:text-white"}`}>🎭 STICKERS</button>
              </div>
            </div>

            {/* Main Input Form */}
            <form onSubmit={sendMessageForm} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2 relative z-50">
              <input 
                ref={mainChatInputRef}
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                placeholder={isRegistered ? "Type message... Tip: Use sidebar menu to autofill whisper instantly 🤫" : "Type message here as Guest... (Media functions locked 🔒)"} 
                className="flex-1 bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-xs font-semibold outline-none text-zinc-200" 
              />
              <button type="submit" className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white cursor-pointer active:scale-95 transition-transform">Send 🚀</button>
            </form>
          </div>

          {/* Directory Sidebar */}
          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col backdrop-blur-md relative">
            <div className="mb-3 pb-2 border-b border-white/5">
              <h2 className="text-xs font-black text-zinc-400 uppercase">👥 Active Users</h2>
              <p className="text-[9px] text-zinc-600 font-semibold mt-0.5">Click username for special actions</p>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar relative">
              {usersList.map((u, idx) => {
                const isCurrentMenuOpen = activeMenuUser === u.username;
                const isUserSelf = u.username === user?.username;

                return (
                  <div key={u._id || u.username || idx} className="relative">
                    <div 
                      onClick={() => !isUserSelf && setActiveMenuUser(isCurrentMenuOpen ? null : u.username)}
                      className={`p-2.5 rounded-xl bg-white/[0.01] border border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/[0.04] transition-all group ${isUserSelf ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-[12px] text-green-500 group-hover:animate-ping">●</span> 
                        <span className="text-xs font-bold text-zinc-400 truncate group-hover:text-purple-400 transition-colors">
                          {u.username} {isUserSelf && "(You)"}
                        </span>
                      </div>
                      {!isUserSelf && <span className="text-[10px] text-zinc-600 group-hover:text-zinc-400">⚙️</span>}
                    </div>

                    {/* 🛠️ Floating 3-Options Popup Menu */}
                    {isCurrentMenuOpen && (
                      <div 
                        ref={menuRef} 
                        className="absolute right-2 top-11 w-44 bg-zinc-950 border border-white/10 rounded-xl p-1.5 shadow-2xl z-50 space-y-1"
                      >
                        <button 
                          onClick={() => handleWhisperClickTrigger(u.username)}
                          className="w-full text-left px-3 py-2 text-[11px] font-bold text-zinc-300 hover:bg-purple-600 hover:text-white rounded-lg flex items-center gap-2 transition"
                        >
                          💬 Chat Pvt (Whisper)
                        </button>
                        <button 
                          onClick={() => handleViewProfileAction(u.username)}
                          className="w-full text-left px-3 py-2 text-[11px] font-bold text-zinc-300 hover:bg-purple-600 hover:text-white rounded-lg flex items-center gap-2 transition"
                        >
                          👤 User Profile
                        </button>
                        <button 
                          onClick={() => handleBlockUserAction(u.username)}
                          className="w-full text-left px-3 py-2 text-[11px] font-bold text-red-400 hover:bg-red-600 hover:text-white rounded-lg flex items-center gap-2 transition border-t border-white/5 pt-1.5"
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
    </>
  );
}