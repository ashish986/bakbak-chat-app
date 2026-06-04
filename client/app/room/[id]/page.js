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
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // 📥 1. PRIVATE CHAT MODAL POPUP STATES
  const [activeDMUser, setActiveDMUser] = useState(null); // Kis user se chat chal rahi hai
  const [dmMessages, setDmMessages] = useState([]);       // DM Messages array list
  const [dmInput, setDmInput] = useState("");             // DM Input field box hook
  const [currentDmRoomId, setCurrentDmRoomId] = useState(""); // Generated private DM room ID
  const dmMessagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // DM Auto-scroll layer
  useEffect(() => {
    dmMessagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [dmMessages]);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (!savedUser) {
      window.location.href = "/";
      return;
    }
    const currentUser = JSON.parse(savedUser);
    setUser(currentUser);

    socketRef.current = io(BACKEND_URL, { transports: ["websocket"] });

    socketRef.current.emit("join_room", { room: roomId, user: currentUser });

    socketRef.current.on("receive_message", (data) => {
      // Check if message is for the public room or a private DM
      if (data.isPrivate) {
        setDmMessages((prev) => [...prev, data]);
      } else {
        setMessages((prev) => [...prev, data]);
      }
    });

    socketRef.current.on("update_users_status", (updatedUsers) => {
      setUsersList(updatedUsers);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [roomId]);

  // ✉️ Send Public Room Message
  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    const msgData = {
      room: roomId,
      sender: user.username,
      text: input,
      isPrivate: false,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    socketRef.current.emit("send_message", msgData);
    setMessages((prev) => [...prev, msgData]);
    setInput("");
  };

  // 🎯 2. ACTIVATE SMALL PRIVATE CHAT WINDOW
  const openPrivateChatPopup = (targetUser) => {
    const myId = user?._id || user?.id;
    if (String(myId) === String(targetUser._id)) return;

    // Strict alphabetical unique room identification generation
    const sortedIds = [String(myId), String(targetUser._id)].sort();
    const generatedDmRoom = `dm-${sortedIds[0]}-${sortedIds[1]}`;
    
    setCurrentDmRoomId(generatedDmRoom);
    setActiveDMUser(targetUser);
    setDmMessages([]); // Room history initialization clean state

    // Socket system trigger for target secure payload lock
    socketRef.current.emit("join_room", { room: generatedDmRoom, user: user });
  };

  // ✉️ 3. SEND PRIVATE MESSAGE THROUGH MINI POPUP
  const sendPrivateMessage = (e) => {
    e.preventDefault();
    if (!dmInput.trim() || !user || !currentDmRoomId) return;

    const privateMsgData = {
      room: currentDmRoomId,
      sender: user.username,
      text: dmInput,
      isPrivate: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    socketRef.current.emit("send_message", privateMsgData);
    setDmMessages((prev) => [...prev, privateMsgData]);
    setDmInput("");
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-[#0b0b0f] text-white pt-24 px-4 pb-4 flex flex-col max-w-7xl mx-auto relative">
        
        {/* Room Header Banner */}
        <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 flex justify-between items-center backdrop-blur-md">
          <div>
            <h1 className="text-xl font-black text-purple-400 uppercase">#{roomId} Room</h1>
            <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">Click side users to launch overlay chats</p>
          </div>
          <button onClick={() => window.location.href = "/room"} className="text-xs bg-zinc-800 text-zinc-300 font-bold px-3 py-1.5 rounded-lg transition">
            ← Lobby
          </button>
        </div>

        {/* 📱 Layout Grid Setup */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 h-[72vh]">
          
          {/* Main Chat Box */}
          <div className="lg:col-span-3 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col justify-between overflow-hidden relative backdrop-blur-sm">
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map((msg, index) => {
                const isMe = msg.sender === user?.username;
                return (
                  <div key={index} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <span className="text-[10px] text-zinc-500 font-bold mb-0.5 px-1">{msg.sender}</span>
                    <div className={`p-3 rounded-2xl max-w-md break-words text-xs font-semibold ${isMe ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-tr-none" : "bg-zinc-800 text-zinc-200 rounded-tl-none"}`}>
                      {msg.text}
                      <span className="block text-[8px] text-white/40 mt-1 text-right">{msg.time}</span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-3 bg-zinc-950/40 border-t border-white/5 flex gap-2">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a group message..." className="flex-1 bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-xs font-semibold outline-none text-zinc-200 focus:border-purple-500/40" />
              <button type="submit" className="px-5 py-3 bg-gradient-to-r from-purple-600 to-orange-500 rounded-xl font-black text-xs text-white cursor-pointer">Send 🚀</button>
            </form>
          </div>

          {/* Directory Sidebar */}
          <div className="lg:col-span-1 bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col backdrop-blur-md">
            <div className="mb-3 pb-2 border-b border-white/5"><h2 className="text-xs font-black text-zinc-400 uppercase">👥 Room Directory</h2></div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {usersList.filter((u) => u.username !== user?.username).map((u) => (
                <div key={u._id} onClick={() => openPrivateChatPopup(u)} className="p-2.5 rounded-xl bg-white/[0.01] hover:bg-purple-950/10 border border-white/5 flex justify-between items-center transition cursor-pointer group">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="text-[12px] text-green-500">●</span>
                    <span className="text-xs font-bold text-zinc-400 group-hover:text-white truncate">{u.username}</span>
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-green-500/10 text-green-400">DM 💬</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* 🎯 FLOATING MINATURE FACEBOOK-STYLE PRIVATE POPUP WINDOW */}
        {/* ======================================================== */}
        {activeDMUser && (
          <div className="fixed bottom-4 right-4 w-72 h-96 bg-zinc-900 border border-purple-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 animate-fade-in animate-slide-up">
            
            {/* Mini Popup Header */}
            <div className="bg-gradient-to-r from-purple-900 to-indigo-950 p-3 border-b border-white/10 flex justify-between items-center">
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0"></span>
                <h3 className="text-xs font-black text-white truncate max-w-[160px]">{activeDMUser.username}</h3>
              </div>
              <button 
                onClick={() => setActiveDMUser(null)} 
                className="text-zinc-400 hover:text-white font-bold text-xs bg-black/20 hover:bg-black/40 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Mini Messages Feed Area */}
            <div className="flex-1 p-3 overflow-y-auto space-y-2 bg-zinc-950/40 custom-scrollbar">
              {dmMessages.map((msg, idx) => {
                const isMe = msg.sender === user?.username;
                return (
                  <div key={idx} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <div className={`p-2 rounded-xl max-w-[200px] break-words text-[11px] font-medium leading-normal shadow-sm ${isMe ? "bg-purple-600 text-white rounded-tr-none" : "bg-zinc-800 text-zinc-200 rounded-tl-none"}`}>
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              {dmMessages.length === 0 && (
                <div className="text-[10px] text-zinc-600 text-center font-bold pt-16">🔒 Messages are encrypted. Say hi!</div>
              )}
              <div ref={dmMessagesEndRef} />
            </div>

            {/* Mini Text Input Form Form */}
            <form onSubmit={sendPrivateMessage} className="p-2 border-t border-white/5 bg-zinc-900 flex gap-1">
              <input 
                type="text" 
                value={dmInput} 
                onChange={(e) => setDmInput(e.target.value)} 
                placeholder="Type a secret message..." 
                className="flex-1 bg-white/[0.03] border border-white/5 rounded-lg px-2.5 py-2 text-[11px] outline-none text-white focus:border-purple-500/40 font-medium"
              />
              <button type="submit" className="px-3 bg-purple-600 rounded-lg text-[10px] font-black text-white hover:bg-purple-500 transition">Send</button>
            </form>

          </div>
        )}
        {/* ======================================================== */}

      </div>
    </>
  );
}