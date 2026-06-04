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
  const [usersList, setUsersList] = useState([]); // 👥 Online/Offline Users list state
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom on new messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // 1. Fetch User from Local Storage
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      window.location.href = "/";
      return;
    }
    const currentUser = JSON.parse(savedUser);
    setUser(currentUser);

    // 2. Initialize Socket Connection
    socketRef.current = io(BACKEND_URL, {
      transports: ["websocket"],
    });

    // 3. Join the specific chat room
    socketRef.current.emit("join_room", { 
      room: roomId, 
      user: currentUser 
    });

    // 4. Listen for incoming messages
    socketRef.current.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    // 5. 📡 LISTEN FOR REALTIME USER LIST UPDATES FROM BACKEND
    // Backend should emit "update_users_status" whenever someone connects/disconnects
    socketRef.current.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    // Fallback API / Mock Users if backend socket emit isn't ready yet
    const fetchUsersFallback = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/users`);
        if (res.ok) {
          const data = await res.json();
          // Adding dummy status field (In production, manage via socket/DB)
          const statusMapped = data.map((u, index) => ({
            ...u,
            isOnline: index % 2 === 0, // Mocking alternate online/offline
          }));
          setUsersList(statusMapped);
        }
      } catch (err) {
        // Ultimate Dummy Data to test visual styling immediately
        setUsersList([
          { _id: "u1", username: "Aman_Dev", isOnline: true },
          { _id: "u2", username: "Riya_Vibes", isOnline: true },
          { _id: "u3", username: "Dank_Rohan", isOnline: false },
          { _id: "u4", username: "Shayari_King", isOnline: false },
        ]);
      }
    };
    fetchUsersFallback();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [roomId]);

  // ✉️ Send Message Handler
  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    const msgData = {
      room: roomId,
      sender: user.username,
      text: input,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    socketRef.current.emit("send_message", msgData);
    setMessages((prev) => [...prev, msgData]);
    setInput("");
  };

  // 🎯 Private Chat Redirect Handler
  const startPrivateChat = (targetUser) => {
    const myId = user?._id || user?.id;
    if (String(myId) === String(targetUser._id)) return;

    const sortedIds = [String(myId), String(targetUser._id)].sort();
    const privateRoomId = `dm-${sortedIds[0]}-${sortedIds[1]}`;
    window.location.href = `/room/${privateRoomId}`;
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto">
        
        {/* Room Header Banner */}
        <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex justify-between items-center backdrop-blur-md">
          <div>
            <h1 className="text-xl font-black tracking-wide text-purple-400 uppercase">
              #{roomId.includes("dm-") ? "🔐 Private Chat Room" : `${roomId} Room`}
            </h1>
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">
              Keep it real, keep it clean. Welcome to the chat line.
            </p>
          </div>
          <button 
            onClick={() => window.location.href = "/room"} 
            className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold px-3 py-1.5 rounded-lg transition"
          >
            ← Back to Lobby
          </button>
        </div>

        {/* 📱 2-Column Responsive Layout for Chat & Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[72vh]">
          
          {/* 💬 LEFT SECTION: Realtime Chat box layout (Spans 3 Columns) */}
          <div className="lg:col-span-3 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm">
            
            {/* Messages Container Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, index) => {
                const isMe = msg.sender === user?.username;
                return (
                  <div key={index} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <span className="text-[10px] text-zinc-500 font-bold mb-0.5 px-1">{msg.sender}</span>
                    <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold leading-relaxed shadow-md ${
                      isMe 
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-tr-none" 
                        : "bg-zinc-800/80 text-zinc-200 rounded-tl-none"
                    }`}>
                      {msg.text}
                      <span className="block text-[8px] text-white/40 mt-1 text-right font-medium">{msg.time}</span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form Bar */}
            <form onSubmit={sendMessage} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2 items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message here..."
                className="flex-1 bg-white/[0.03] border border-white/5 focus:border-purple-500/30 rounded-xl px-4 py-3 text-xs font-semibold outline-none transition text-zinc-200"
              />
              <button 
                type="submit" 
                className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white hover:scale-105 transition shadow-lg cursor-pointer"
              >
                Send 🚀
              </button>
            </form>
          </div>

          {/* 👥 RIGHT SECTION: Live Online/Offline Users Sidebar (1 Column) */}
          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col backdrop-blur-md overflow-hidden">
            <div className="mb-3 pb-2 border-b border-white/5">
              <h2 className="text-xs font-black text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
                👥 Room Directory
              </h2>
              <p className="text-[10px] text-zinc-500 font-medium mt-0.5">Click an active user to DM</p>
            </div>

            {/* Users Scrollbar List */}
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-0.5">
              {usersList
                .filter((u) => u.username !== user?.username) // List me se khud ko hide karna
                .map((u) => (
                  <div 
                    key={u._id} 
                    onClick={() => startPrivateChat(u)}
                    className="p-2.5 rounded-xl bg-white/[0.01] hover:bg-purple-950/10 border border-white/5 hover:border-purple-500/20 flex justify-between items-center transition group cursor-pointer"
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      {/* Colored Status Light Dot Indicator */}
                      <span className={`text-[12px] select-none ${u.isOnline ? "text-green-500" : "text-zinc-600"}`}>
                        ●
                      </span>
                      <span className="text-xs font-bold text-zinc-400 group-hover:text-white transition truncate">
                        {u.username}
                      </span>
                    </div>

                    {/* Miniature Pill Badge representing Status */}
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      u.isOnline 
                        ? "bg-green-500/10 text-green-400" 
                        : "bg-zinc-800/50 text-zinc-500"
                    }`}>
                      {u.isOnline ? "Online" : "Offline"}
                    </span>
                  </div>
                ))}

              {usersList.length <= 1 && (
                <div className="text-[10px] text-zinc-600 font-bold text-center pt-6">No users found 😢</div>
              )}
            </div>
          </div>

        </div>

      </div>
    </>
  );
}