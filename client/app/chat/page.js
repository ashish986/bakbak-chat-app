"use client";

import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";

export default function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  // 🔮 Typing aur Real-time states
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const typingTimeoutRef = useRef(null);
  
  // 🔌 Socket Connection Storage (Prevents duplicate connections on re-render)
  const socketRef = useRef(null);

  const roomId = "general"; // Default chat room name

  // 🟢 1. Setup LocalStorage, Sockets aur Read Receipts
  useEffect(() => {
    const userJson = localStorage.getItem("user");
    let userObj = null;
    if (userJson) {
      userObj = JSON.parse(userJson);
      setCurrentUser(userObj);
    }

    // 🌟 Initialize socket ONLY ONCE safely inside useRef
    if (!socketRef.current) {
      socketRef.current = io("https://bakbak-backend-j1o6.onrender.com", {
        withCredentials: true,
        transports: ["websocket", "polling"]
      });
    }

    const socket = socketRef.current;

    socket.emit("join_room", roomId);

    // 📩 Message Receive hona 
    socket.off("receive_message");
    socket.on("receive_message", (data) => {
      // 🔔 Sound Effect & Auto-Read Logic
      const myId = userObj?._id || userObj?.id;
      const senderId = typeof data.sender === "object" ? (data.sender?._id || data.sender?.id) : data.sender;

      // 🌟 ABSOLUTE BLOCK: State array update strict protection
      setMessages((prev) => {
        // Checking if message exact match is found
        const isDuplicate = prev.some((msg) => msg.id === data.id);
        if (isDuplicate) {
          return prev; // Agar pehle se array me hai, toh return original state (no double render!)
        }
        return [...prev, data];
      });

      if (String(senderId) !== String(myId)) {
        // Notification Sound play karo
        const audio = new Audio("/ping.mp3");
        audio.volume = 0.4;
        audio.play().catch((err) => console.log("Audio blocked:", err));

        // Mark as read execution
        socket.emit("mark_as_read", { room: roomId, messageId: data.id || data.createdAt });
      }
    });

    // ✔️✔️ Samne wale ne message read kar liya event listen karo
    socket.off("messages_read");
    socket.on("messages_read", () => {
      setMessages((prev) =>
        prev.map((msg) => ({ ...msg, status: "read" }))
      );
    });

    // ⌨️ Typing Indicators Listeners
    socket.off("user_typing");
    socket.on("user_typing", (data) => {
      const myId = userObj?._id || userObj?.id;
      if (String(data.senderId) !== String(myId)) {
        setIsTyping(true);
        setTypingUser(data.username);
      }
    });

    socket.off("user_stop_typing");
    socket.on("user_stop_typing", () => {
      setIsTyping(false);
    });

    return () => {
      // Clean up connection properly on exit
      socket.off("receive_message");
      socket.off("messages_read");
      socket.off("user_typing");
      socket.off("user_stop_typing");
    };
  }, []);

  // 🚀 2. SEND MESSAGE FUNCTION
  const sendMessage = () => {
    if (!message.trim()) return;

    const myId = currentUser?._id || currentUser?.id;
    const messageData = {
      id: `msg-${myId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Hyper unique generated ID
      room: roomId,
      text: message.trim(),
      status: "sent", 
      createdAt: new Date().toISOString(),
      sender: {
        _id: myId,
        username: currentUser?.username || "Me"
      }
    };

    // Emit using active socket ref
    socketRef.current.emit("send_message", messageData);
    setMessage("");

    // Typing handler reset instantly on dispatch
    socketRef.current.emit("stop_typing", { room: roomId });
  };

  // ⌨️ Handle Input Change & Typing Indicator Trigger
  const handleInputChange = (e) => {
    setMessage(e.target.value);

    socketRef.current.emit("typing", { 
      room: roomId, 
      username: currentUser?.username || "Someone",
      senderId: currentUser?._id || currentUser?.id 
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit("stop_typing", { room: roomId });
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white p-6 pt-24">
      <div className="max-w-2xl mx-auto flex flex-col h-[85vh]">
        
        {/* Header */}
        <h1 className="text-4xl font-black mb-6 bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
          BakBak Room 💬
        </h1>

        {/* Chat Messages Box */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
          {messages.map((msg) => {
            const myId = currentUser?._id || currentUser?.id;
            const senderId = typeof msg.sender === "object" ? (msg.sender?._id || msg.sender?.id) : msg.sender;
            const isMe = String(senderId) === String(myId);

            let displayName = "";
            if (!isMe) {
              if (typeof msg.sender === "object" && msg.sender?.username) {
                displayName = msg.sender.username;
              } else {
                displayName = msg.sender?.username || `User (${String(senderId).slice(-4)})`;
              }
            }

            return (
              <div 
                key={msg.id} 
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                {displayName && (
                  <span className="text-xs text-zinc-500 mb-1 px-1 font-semibold">
                    {displayName}
                  </span>
                )}
                
                {/* Chat Bubble Layout */}
                <div className="relative group max-w-[80%] flex flex-col items-end">
                  <div
                    className={`p-4 rounded-2xl text-sm font-medium shadow-lg ${
                      isMe
                        ? "bg-gradient-to-r from-purple-600 to-orange-500 text-white rounded-tr-none"
                        : "bg-white/5 border border-white/10 text-zinc-200 rounded-tl-none"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* WHATSAPP STYLE TICK SYSTEM UI */}
                  {isMe && (
                    <div className="text-[10px] text-zinc-500 mt-1 flex items-center gap-1 px-1">
                      {msg.status === "read" ? (
                        <span className="text-sky-400 font-bold flex">✓✓</span> 
                      ) : (
                        <span className="text-zinc-500">✓</span> 
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Typing Indicator Area */}
        <div className="h-6 mb-2">
          {isTyping && (
            <p className="text-xs text-purple-400 italic animate-pulse px-2">
              {typingUser} is typing...
            </p>
          )}
        </div>

        {/* Input Bar */}
        <div className="flex gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-xl">
          <input
            value={message}
            onChange={handleInputChange}
            placeholder="Type your bakbak here..."
            className="flex-1 p-4 rounded-xl bg-black/40 border border-white/5 outline-none focus:border-purple-500 text-white placeholder-zinc-500 transition-all"
            onKeyDown={(e) => e.key === "Enter" && sendMessage()} 
          />

          <button
            onClick={sendMessage}
            className="px-6 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold hover:scale-[1.02] active:scale-95 transition-all text-white shadow-md"
          >
            Send
          </button>
        </div>

      </div>
    </div>
  );
}