"use client";

import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";

export default function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const typingTimeoutRef = useRef(null);

  const socketRef = useRef(null);
  const roomId = "general"; // Aapka jo bhi dynamic ya general room chal raha ho

  useEffect(() => {
    // Local storage se user load karo safely
    const userJson = localStorage.getItem("user");
    let userObj = null;
    if (userJson) {
      userObj = JSON.parse(userJson);
      setCurrentUser(userObj);
    }

    // 🔌 SINGLETON CONNECTION: Double socket instances pooling se bachaega
    if (!socketRef.current) {
      socketRef.current = io("https://bakbak-backend-j1o6.onrender.com", {
        withCredentials: true,
        transports: ["websocket", "polling"],
        forceNew: false
      });
    }

    const socket = socketRef.current;

    // Join room pipeline trigger
    socket.emit("join_room", { room: roomId, user: userObj });

    // 🔥 HIGH-STRICT DUPLICATE DROPPING RECEIVER
    const handleIncomingMessage = (data) => {
      setMessages((prev) => {
        // Multi-level dynamic key trace checks
        const incomingId = data.id || data._id || data.createdAt;
        
        // Agar same unique ID ka ya same exactly duplicate text-timestamp ka message array mein hai, toh use block kar do
        const isDuplicate = prev.some((msg) => {
          const existingId = msg.id || msg._id || msg.createdAt;
          return String(existingId) === String(incomingId);
        });

        if (isDuplicate) {
          return prev; // Kuch mat badlo, drop the duplicate packet!
        }
        
        return [...prev, data];
      });

      // Sound notifications handler
      const myId = userObj?._id || userObj?.id;
      const senderId = typeof data.sender === "object" ? (data.sender?._id || data.sender?.id) : data.sender;

      if (String(senderId) !== String(myId)) {
        const audio = new Audio("/ping.mp3");
        audio.volume = 0.4;
        audio.play().catch((err) => console.log("Audio alert blocked:", err));
        socket.emit("mark_as_read", { room: roomId, messageId: data.id || data._id || data.createdAt });
      }
    };

    // 🌟 SUPER AGGRESIVE FLUSH: Naya listener lagane se pehle purane saare listeners ko destroy karo!
    socket.off("receive_message");
    socket.on("receive_message", handleIncomingMessage);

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

    // Component unmount lifecycle par clean up call
    return () => {
      socket.off("receive_message", handleIncomingMessage);
      socket.off("messages_read");
      socket.off("user_typing");
      socket.off("user_stop_typing");
    };
  }, []);

  // 🚀 BULLETPROOF SENDER ENGINE
  const sendMessage = (e) => {
    if (e && e.preventDefault) e.preventDefault(); // Default page behavior submission reload roko
    if (!message.trim()) return;

    const myId = currentUser?._id || currentUser?.id;
    // Strong unique hash identity tag
    const uniqueMsgId = `msg-${myId}-${Date.now()}-${Math.floor(Math.random() * 99999)}`;

    const messageData = {
      id: uniqueMsgId, 
      room: roomId,
      text: message.trim(), 
      status: "sent", 
      createdAt: new Date().toISOString(),
      sender: {
        _id: myId,
        username: currentUser?.username || "Guest"
      }
    };

    // 🌟 DIRECT EMIT: Frontend array pe locally kuch push nahi hoga, strictly wait for backend return.
    if (socketRef.current) {
      socketRef.current.emit("send_message", messageData);
    }
    
    setMessage("");
    if (socketRef.current) {
      socketRef.current.emit("stop_typing", { room: roomId });
    }
  };

  const handleInputChange = (e) => {
    setMessage(e.target.value);

    if (socketRef.current) {
      socketRef.current.emit("typing", { 
        room: roomId, 
        username: currentUser?.username || "Someone",
        senderId: currentUser?._id || currentUser?.id 
      });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      if (socketRef.current) {
        socketRef.current.emit("stop_typing", { room: roomId });
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white p-6 pt-24">
      <div className="max-w-2xl mx-auto flex flex-col h-[85vh]">
        
        <h1 className="text-4xl font-black mb-6 bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
          BakBak Room 💬
        </h1>

        {/* Chats Interface Container Frame */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
          {messages.map((msg, index) => {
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

            const renderKey = msg.id || msg._id || `msg-key-${index}`;

            return (
              <div 
                key={renderKey} 
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                {displayName && (
                  <span className="text-xs text-zinc-500 mb-1 px-1 font-semibold">
                    {displayName}
                  </span>
                )}
                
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

        <div className="h-6 mb-2">
          {isTyping && (
            <p className="text-xs text-purple-400 italic animate-pulse px-2">
              {typingUser} is typing...
            </p>
          )}
        </div>

        {/* Pure HTML Form Element Binding */}
        <form onSubmit={sendMessage} className="flex gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-xl">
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