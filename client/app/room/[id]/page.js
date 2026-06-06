"use client";

import { useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import Navbar from "../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";
let globalSocket = null;

export default function ChatPage() {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [usersList, setUsersList] = useState([]);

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

    if (!globalSocket) {
      globalSocket = io(BACKEND_URL, {
        transports: ["websocket", "polling"],
        withCredentials: true,
        autoConnect: true
      });
    }

    // Join main chat lounge
    globalSocket.emit("join_room", { room: "lounge", user: currentUser });

    const handleIncomingMessage = (data) => {
      setMessages((prev) => {
        const incomingId = data.id || `${data.sender}-${data.time}-${data.text}`;
        const exists = prev.some((msg) => (msg.id || `${msg.sender}-${msg.time}-${msg.text}`) === incomingId);
        if (exists) return prev;
        return [...prev, data];
      });
    };

    // 🥾 ADMIN KICK OUT RADAR - CLEAN FIX
    const handleAdminKickNotice = (data) => {
      const myUsername = currentUser?.username || JSON.parse(localStorage.getItem("user"))?.username || "Guest";
      if (data.targetUsername.toLowerCase() === myUsername.toLowerCase()) {
        alert(data.message || "🚨 ACCESS REVOKED: You have been kicked out by the Admin!");
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        window.location.href = "/";
      }
    };

    globalSocket.on("receive_message", handleIncomingMessage);
    globalSocket.on("user_got_kicked", handleAdminKickNotice);

    globalSocket.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    // ✅ CLEANUP BLOCK: Error solved here by closing brackets properly
    return () => {
      if (globalSocket) {
        globalSocket.off("receive_message", handleIncomingMessage);
        globalSocket.off("user_got_kicked", handleAdminKickNotice);
      }
    };
  }, []);

  const sendMessageForm = (e) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    const uniqueHashId = `msg-${user.username}-${Date.now()}`;
    const msgData = {
      id: uniqueHashId,
      room: "lounge",
      sender: user.username,
      text: input.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, msgData]);
    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", msgData);
    }
    setInput("");
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto overflow-hidden">
        
        {/* Lounge Header */}
        <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex justify-between items-center backdrop-blur-md">
          <div>
            <h1 className="text-xl font-black text-purple-400 uppercase">💬 Global Lounge</h1>
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">Welcome to the open discussion deck</p>
          </div>
        </div>

        {/* Chat Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[70vh] relative">
          
          {/* Main Feed Box */}
          <div className="lg:col-span-3 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm">
            
            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, index) => {
                const isMe = msg.sender === user?.username;
                return (
                  <div key={msg.id || index} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <span className="text-[10px] text-zinc-500 font-bold mb-0.5 px-1">{msg.sender}</span>
                    <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold shadow-md ${
                      isMe ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white" : "bg-zinc-800 text-zinc-200"
                    }`}>
                      {msg.text}
                      <span className="block text-[8px] opacity-50 mt-1 text-right">{msg.time}</span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Form Input Unlocked */}
            <form onSubmit={sendMessageForm} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2 relative z-50">
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                placeholder="Type your message here..." 
                className="flex-1 bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-xs font-semibold outline-none text-zinc-200" 
              />
              <button 
                type="submit" 
                className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white cursor-pointer active:scale-95 transition-transform"
              >
                Send 🚀
              </button>
            </form>
          </div>

          {/* Users Sidebar */}
          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col backdrop-blur-md">
            <div className="mb-3 pb-2 border-b border-white/5">
              <h2 className="text-xs font-black text-zinc-400 uppercase">👥 Online Users</h2>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {usersList.map((u, idx) => (
                <div key={u._id || u.username || idx} className="p-2.5 rounded-xl bg-white/[0.01] border border-white/5 flex items-center gap-2">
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