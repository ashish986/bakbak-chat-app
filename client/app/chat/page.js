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
  
  // 🔥 Strict Lock State (Double sending rokne ke liye)
  const isSendingRef = useRef(false);
  const socketRef = useRef(null);

  const roomId = "general"; 

  useEffect(() => {
    const userJson = localStorage.getItem("user");
    let userObj = null;
    if (userJson) {
      userObj = JSON.parse(userJson);
      setCurrentUser(userObj);
    }

    if (!socketRef.current) {
      socketRef.current = io("https://bakbak-backend-j1o6.onrender.com", {
        withCredentials: true,
        transports: ["websocket", "polling"]
      });
    }

    const socket = socketRef.current;
    socket.emit("join_room", roomId);

    // 📩 Receive Message Listener
    socket.off("receive_message");
    socket.on("receive_message", (data) => {
      const myId = userObj?._id || userObj?.id;
      const senderId = typeof data.sender === "object" ? (data.sender?._id || data.sender?.id) : data.sender;

      setMessages((prev) => {
        // Strict mapping over ID strings
        const isDuplicate = prev.some((msg) => String(msg.id) === String(data.id));
        if (isDuplicate) return prev; 
        return [...prev, data];
      });

      if (String(senderId) !== String(myId)) {
        const audio = new Audio("/ping.mp3");
        audio.volume = 0.4;
        audio.play().catch((err) => console.log("Audio blocked:", err));

        socket.emit("mark_as_read", { room: roomId, messageId: data.id || data.createdAt });
      }
    });

    socket.off("messages_read");
    socket.on("messages_read", () => {
      setMessages((prev) => prev.map((msg) => ({ ...msg, status: "read" })));
    });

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
      socket.off("receive_message");
      socket.off("messages_read");
      socket.off("user_typing");
      socket.off("user_stop_typing");
    };
  }, []);

  // 🚀 2. SEND MESSAGE FUNCTION WITH LOCK SYSTEM
  const sendMessage = (e) => {
    if (e) {
      e.preventDefault(); // Browser ke default Enter key behaviour ko roko
      e.stopPropagation();
    }

    // Check if input is empty OR already sending process is on
    if (!message.trim() || isSendingRef.current) return;

    // 🔒 Lock Lagao
    isSendingRef.current = true;

    const myId = currentUser?._id || currentUser?.id;
    const uniqueMessageId = `msg-${myId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const messageData = {
      id: uniqueMessageId, 
      room: roomId,
      text: message.trim(),
      status: "sent", 
      createdAt: new Date().toISOString(),
      sender: {
        _id: myId,
        username: currentUser?.username || "Me"
      }
    };

    socketRef.current.emit("send_message", messageData);
    setMessage("");
    socketRef.current.emit("stop_typing", { room: roomId });

    // 🔓 Lock kholo 300ms baad taaki double click fail ho jaye
    setTimeout(() => {
      isSendingRef.current = false;
    }, 300);
  };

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

                  {/* TICK UI */}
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

        {/* Input Bar Layer Wrapped inside safe Form tag */}
        <form 
          onSubmit={sendMessage}
          className="flex gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-xl"
        >
          <input
            value={message}
            onChange={handleInputChange}
            placeholder="Type your bakbak here..."
            className="flex-1 p-4 rounded-xl bg-black/40 border border-white/5 outline-none focus:border-purple-500 text-white placeholder-zinc-500 transition-all"
          />

          <button
            type="submit"
            className="px-6 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold hover:scale-[1.02] active:scale-95 transition-all text-white shadow-md"
          >
            Send
          </button>
        </form>

      </div>
    </div>
  );
}