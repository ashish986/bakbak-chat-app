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

export default function ChatRoom() {
  const { id: roomId } = useParams();
  const [user, setUser] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false); 
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]); 
  const [currentTheme, setCurrentTheme] = useState("midnight");
  
  const [activeMenuUser, setActiveMenuUser] = useState(null);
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
        const storageUser = localStorage.getItem("user");
        if (!storageUser) return;
        const myName = JSON.parse(storageUser).username?.trim().toLowerCase();
        
        // Main Room Filter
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

        // Separate Popup window logs
        const popupLogs = history.filter((msg) => msg.isPrivatePopup);
        setPvtMessages(popupLogs);
      }
    });

    // 🟢 BASE RECEIVER (Dono events ko safely read karega)
    const handleIncomingMessage = (data) => {
      const storageUser = localStorage.getItem("user");
      if (!storageUser) return;
      const myName = JSON.parse(storageUser).username?.trim().toLowerCase();

      const senderName = data.sender?.trim().toLowerCase();

      // 1. Private Popup Modals
      if (data.isPrivatePopup) {
        const targetName = data.pvtTarget?.trim().toLowerCase();
        if (targetName === myName || senderName === myName) {
          setPvtMessages((prev) => {
            if (prev.some((msg) => msg.id === data.id)) return prev;
            return [...prev, data];
          });
          if (targetName === myName) {
            setPvtChatTarget(data.sender); // Automatically open popup for receiver
          }
        }
        return;
      }

      // 2. Main Chat Whispers
      if (data.isWhisper) {
        const targetName = data.whisperTo?.trim().toLowerCase();
        if (targetName !== myName && senderName !== myName) {
          return; // Ignore if not meant for you
        }
      }

      setMessages((prev) => {
        if (prev.some((msg) => msg.id === data.id)) return prev;
        return [...prev, data];
      });
    };

    globalSocket.on("receive_message", handleIncomingMessage);
    globalSocket.on("receive_whisper", handleIncomingMessage);
    globalSocket.on("receive_pvt_popup", handleIncomingMessage);

    globalSocket.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      if (globalSocket) {
        globalSocket.off("receive_message");
        globalSocket.off("receive_whisper");
        globalSocket.off("receive_pvt_popup");
      }
    };
  }, [roomId]);

  const transmitMessage = (textToSend) => {
    const storageUser = localStorage.getItem("user");
    if (!storageUser) return;
    const currentLoggedUser = JSON.parse(storageUser);
    const uniqueHashId = `msg-${currentLoggedUser.username}-${Date.now()}`;

    let isWhisper = false;
    let whisperTo = null;
    let finalCleanText = textToSend;

    if (textToSend.startsWith("/whisper ")) {
      const parts = textToSend.split(" ");
      if (parts.length >= 3) {
        isWhisper = true;
        whisperTo = parts[1].trim();
        finalCleanText = parts.slice(2).join(" ");
      }
    }

    const msgData = {
      id: uniqueHashId,
      room: roomId,
      sender: currentLoggedUser.username,
      text: finalCleanText,
      isWhisper: isWhisper,
      whisperTo: whisperTo,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Send to both channels for compatibility fallback
    globalSocket?.emit("send_message", msgData);
    if (isWhisper) {
      globalSocket?.emit("send_whisper", msgData);
    }
  };

  const sendMessageForm = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    transmitMessage(input.trim());
    setInput("");
  };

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

    globalSocket?.emit("send_message", pvtData);
    globalSocket?.emit("send_pvt_popup", pvtData);
    setPvtInput("");
  };

  const handleMessageNameClickWhisper = (clickedUser) => {
    if (user && clickedUser === user.username) return; 
    setInput(`/whisper ${clickedUser} `);
    mainChatInputRef.current?.focus();
  };

  const handleSidebarOpenPvtWindow = (targetUser) => {
    setPvtChatTarget(targetUser);
    setActiveMenuUser(null); // Close dropdown
  };

  return (
    <>
      <Navbar />
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.01); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(147, 51, 234, 0.4); border-radius: 9999px; }
      `}</style>

      <div className={`min-h-screen ${theme.bg} text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto relative overflow-hidden`}>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[75vh]">
          <div className={`lg:col-span-3 ${theme.chatBg} border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm`}>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, idx) => {
                const isMe = msg.sender === user?.username;
                return (
                  <div key={msg.id || idx} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-1.5 mb-0.5 px-1">
                      <span onClick={() => handleMessageNameClickWhisper(msg.sender)} className="text-[10px] text-zinc-500 font-bold hover:text-purple-400 cursor-pointer border-b border-dotted border-zinc-700">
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

            <form onSubmit={sendMessageForm} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2 relative z-50">
              <input ref={mainChatInputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type message... (Click name to whisper 🤫)" className="flex-1 bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-xs font-semibold outline-none" />
              <button type="submit" className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs">Send 🚀</button>
            </form>
          </div>

          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col relative">
            <div className="mb-3 pb-2 border-b border-white/5">
              <h2 className="text-xs font-black text-zinc-400 uppercase">👥 Active Users</h2>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {usersList.map((u, idx) => {
                const isCurrentMenuOpen = activeMenuUser === u.username;
                const isUserSelf = u.username === user?.username;
                return (
                  <div key={idx} className="relative">
                    <div onClick={() => !isUserSelf && setActiveMenuUser(isCurrentMenuOpen ? null : u.username)} className="p-2.5 rounded-xl bg-white/[0.01] border border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/[0.04]">
                      <span className="text-xs font-bold text-zinc-400 truncate">{u.username} {isUserSelf && "(You)"}</span>
                      {!isUserSelf && <span className="text-[12px] text-zinc-500">⚙️</span>}
                    </div>
                    {isCurrentMenuOpen && (
                      <div ref={menuRef} className="absolute right-2 top-11 w-48 bg-[#0f0f14] border border-white/10 rounded-xl p-1.5 shadow-2xl z-50 space-y-1">
                        <button type="button" onClick={() => handleSidebarOpenPvtWindow(u.username)} className="w-full text-left px-3 py-2 text-[11px] font-bold text-zinc-300 hover:bg-white/5 rounded-lg block">💬 Chat Pvt (Whisper)</button>
                        <button type="button" onClick={() => alert("Profile coming soon!")} className="w-full text-left px-3 py-2 text-[11px] font-bold text-zinc-400 hover:bg-white/5 rounded-lg block">👤 User Profile</button>
                        <button type="button" onClick={() => alert("Blocked")} className="w-full text-left px-3 py-2 text-[11px] font-bold text-red-400 hover:bg-red-500/10 rounded-lg block border-t border-white/5">🚫 Blocked</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {pvtChatTarget && (
        <div className="fixed bottom-4 right-4 w-80 h-96 bg-zinc-950 border-2 border-purple-500/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50">
          <div className="bg-gradient-to-r from-purple-900 via-indigo-950 to-zinc-950 px-3 py-2.5 flex justify-between items-center">
            <span className="text-xs font-black text-zinc-200">🔒 Pvt Chat: {pvtChatTarget}</span>
            <button onClick={() => setPvtChatTarget(null)} className="text-xs text-zinc-400">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-black/40 custom-scrollbar">
            {pvtMessages
              .filter(m => (m.sender?.toLowerCase() === pvtChatTarget?.toLowerCase() && m.pvtTarget?.toLowerCase() === user?.username?.toLowerCase()) || (m.sender?.toLowerCase() === user?.username?.toLowerCase() && m.pvtTarget?.toLowerCase() === pvtChatTarget?.toLowerCase()))
              .map((pMsg, idx) => {
                const isPvtMe = pMsg.sender === user?.username;
                return (
                  <div key={idx} className={`flex flex-col ${isPvtMe ? "items-end" : "items-start"}`}>
                    <div className={`p-2.5 rounded-xl text-[11px] font-semibold max-w-[220px] break-words ${isPvtMe ? "bg-purple-600 text-white" : "bg-zinc-800 text-zinc-200"}`}>
                      {pMsg.text}
                    </div>
                  </div>
                );
              })}
            <div ref={pvtMessagesEndRef} />
          </div>
          <form onSubmit={sendPrivatePopupMessage} className="p-2 bg-zinc-900 flex gap-1.5">
            <input type="text" value={pvtInput} onChange={(e) => setPvtInput(e.target.value)} placeholder="Type private message..." className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-[11px] text-white" />
            <button type="submit" className="px-3 bg-purple-600 rounded-lg text-[11px] font-bold text-white">Send</button>
          </form>
        </div>
      )}
    </>
  );
}