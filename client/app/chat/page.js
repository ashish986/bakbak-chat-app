"use client";

import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";

// 🔌 GLOBAL SOCKET INITIALIZATION (Component ke baahar)
// Taaki React StrictMode ya re-renders ki wajah se multiple duplicate connections na banein.
const SOCKET_URL = "https://bakbak-backend-j1o6.onrender.com";
let globalSocket = null;

export default function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const typingTimeoutRef = useRef(null);

  const roomId = "general";

  useEffect(() => {
    // 1. LocalStorage se user safely load karo
    const userJson = localStorage.getItem("user");
    let userObj = null;
    if (userJson) {
      userObj = JSON.parse(userJson);
      setCurrentUser(userObj);
    }

    // 2. Single Connection Initialize karo
    if (!globalSocket) {
      globalSocket = io(SOCKET_URL, {
        withCredentials: true,
        transports: ["websocket", "polling"],
        autoConnect: true
      });
    }

    // Handshake room connect trigger
    globalSocket.emit("join_room", { room: roomId, user: userObj });

    // 📩 STANDARD RECEIVER: Jo server se aayega, use list me daalega
    const handleIncomingMessage = (data) => {
      setMessages((prev) => {
        const incomingId = data.id || data._id || data.createdAt;
        
        // ID check duplicate prevention (safeguard)
        const exists = prev.some((msg) => {
          const existingId = msg.id || msg._id || msg.createdAt;
          return String(existingId) === String(incomingId);
        });

        if (exists) return prev; // Agar same ID ka message pehle se hai, toh drop kar do
        
        return [...prev, data];
      });

      // Sound notification logic
      const myId = userObj?._id || userObj?.id;
      const senderId = typeof data.sender === "object" ? (data.sender?._id || data.sender?.id) : data.sender;

      if (String(senderId) !== String(myId)) {
        const audio = new Audio("/ping.mp3");
        audio.volume = 0.4;
        audio.play().catch((err) => console.log("Sound alert deferred:", err));
        globalSocket.emit("mark_as_read", { room: roomId, messageId: data.id || data._id || data.createdAt });
      }
    };

    // 🌟 LISTENERS FLUSH: Lagane se pehle purane saare listeners completely uda do
    globalSocket.removeAllListeners("receive_message");
    globalSocket.on("receive_message", handleIncomingMessage);

    globalSocket.removeAllListeners("messages_read");
    globalSocket.on("messages_read", () => {
      setMessages((prev) => prev.map((msg) => ({ ...msg, status: "read" })));
    });

    globalSocket.removeAllListeners("user_typing");
    globalSocket.on("user_typing", (data) => {
      const myId = userObj?._id || userObj?.id;
      if (String(data.senderId) !== String(myId)) {
        setIsTyping(true);
        setTypingUser(data.username);
      }
    });

    globalSocket.removeAllListeners("user_stop_typing");
    globalSocket.on("user_stop_typing", () => {
      setIsTyping(false);
    });

    return () => {
      if (globalSocket) {
        globalSocket.off("receive_message", handleIncomingMessage);
      }
    };
  }, []);

  // 🚀 SEND MESSAGE METHOD
  const sendMessage = (e) => {
    if (e && e.preventDefault) e.preventDefault(); // Stop raw form submission browser refresh
    if (!message.trim()) return;

    const myId = currentUser?._id || currentUser?.id;
    // Standard unique unique identity string creation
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

    // Server pipeline ko directly emit karo (No local array pushing!)
    if (globalSocket && globalSocket.connected) {
      globalSocket.emit("send_message", messageData);
    }
    
    setMessage("");
    if (globalSocket) {
      globalSocket.emit("stop_typing", { room: roomId });
    }
  };

  const handleInputChange = (e) => {
    setMessage(e.target.value);

    if (globalSocket) {
      globalSocket.emit("typing", { 
        room: roomId, 
        username: currentUser?.username || "Someone",
        senderId: currentUser?._id || currentUser?.id 
      });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      if (globalSocket) {
        globalSocket.emit("stop_typing", { room: roomId });
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white p-6 pt-24">
      <div className="max-w-2xl mx-auto flex flex-col h-[85vh]">
        
        <h1 className="text-4xl font-black mb-6 bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
          BakBak Room 💬 (Normal Plain Mode)
        </h1>

        {/* Chat Messages Render List Container Frame */}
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

            const uniqueKey = msg.id || msg._id || `idx-fallback-${index}`;

            return (
              <div key={uniqueKey} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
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

        {/* Input Text Form Wrapping layout */}
        <form onSubmit={sendMessage} className="flex gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-xl">
          <input
            value={message}
            onChange={handleInputChange}
            placeholder="Type normal message..."
            className="flex-1 p-4 rounded-xl bg-black/40 border border-white/5 outline-none focus:border-purple-500 text-white transition-all"
          />

          <button
            type="submit"
            className="px-6 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold hover:scale-[1.02] text-white shadow-md"
          >
            Send
          </button>
        </form>

      </div>
    </div>
  );
}