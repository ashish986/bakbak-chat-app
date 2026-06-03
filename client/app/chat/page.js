"use client";

import { useState, useEffect } from "react";
import io from "socket.io-client";

// 🔌 Socket Connection (Apne backend port ke hisab se badal sakte hain, default: 5000)
const socket = io("http://localhost:5000"); 

export default function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const roomId = "general"; // Default chat room name

  // 🟢 1. Page load hote hi LocalStorage aur Socket events setup karna
  useEffect(() => {
    // LocalStorage se user data nikalna
    const userJson = localStorage.getItem("user");
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }

    // Room join karne ka event bhejni
    socket.emit("join_room", roomId);

    // Jab koi doosra message bheje, toh use list me jodhna
    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    // Cleanup functions
    return () => {
      socket.off("receive_message");
    };
  }, []);

  // 🚀 2. YEH HAI MAIN SEND MESSAGE FUNCTION
  const sendMessage = () => {
    if (!message.trim()) return;

    // Data structure me username ko sath bhejna taaki ID na dikhe
    const messageData = {
      room: roomId,
      text: message,
      sender: {
        _id: currentUser?._id || currentUser?.id,
        username: currentUser?.username || "Me"
      }
    };

    // Socket server ko data emit karna
    socket.emit("send_message", messageData);
    
    // Apni screen par message ko turant append karna
    setMessages((prev) => [...prev, messageData]);
    
    // Input box ko khali karna
    setMessage("");
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white p-6 pt-24">
      <div className="max-w-2xl mx-auto flex flex-col h-[85vh]">
        
        {/* Header */}
        <h1 className="text-4xl font-black mb-6 bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
          BakBak Room 💬
        </h1>

        {/* Chat Messages Box */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2 custom-scrollbar">
          {messages.map((msg, index) => {
            
            // Logged in user aur message sender ki IDs nikalna
           // 🟢 PURE DYNAMIC LOGIC (BINA HARDCODE KE):

// 1. Local storage se dynamic ID nikalna (._id ya .id jo bhi available ho)
const myId = currentUser?._id || currentUser?.id;

// 2. Message ke sender ki ID nikalna (agar object hai toh ._id, varna direct string ID)
const senderId = typeof msg.sender === "object" ? (msg.sender?._id || msg.sender?.id) : msg.sender;

// 3. Dynamic comparison
const isMe = String(senderId) === String(myId);

// 4. Username display logic
let displayName = "Other User";
if (isMe) {
  // Agar aap hain, toh local storage se aapka dynamic username dikhega
  displayName = currentUser?.username || "Me";
} else if (typeof msg.sender === "object" && msg.sender?.username) {
  // Agar doosra user hai aur backend se populated data aaya hai
  displayName = msg.sender.username;
} else {
  // Agar backend se abhi sirf string ID aa rahi hai, toh safe side username dikhao
  displayName = msg.sender?.username || `User (${String(senderId).slice(-4)})`;
}

            return (
              <div 
                key={index} 
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                {/* ID gayab! Ab yahan sunder sa Username dikhega */}
                <span className="text-xs text-zinc-500 mb-1 px-1 font-semibold">
                  {displayName}
                </span>
                
                {/* Chat Bubble Layout */}
                <div
                  className={`p-4 max-w-[80%] rounded-2xl text-sm font-medium shadow-lg ${
                    isMe
                      ? "bg-gradient-to-r from-purple-600 to-orange-500 text-white rounded-tr-none"
                      : "bg-white/5 border border-white/10 text-zinc-200 rounded-tl-none"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}
        </div>

        {/* Input Bar */}
        <div className="flex gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-xl">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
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