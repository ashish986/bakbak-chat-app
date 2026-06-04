"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Navbar from "../../../components/Navbar";

// 🔌 Render Backend URL Set Kar Diya Hai Taaki Localhost Ka Kissa Khatam Ho Jaye
const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

const socket = io(BACKEND_URL, {
  withCredentials: true,
  transports: ["websocket", "polling"]
});

export default function RoomPage({ params }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [onlineCount, setOnlineCount] = useState(0); // 🟢 Simple Online Count State
  const [currentUser, setCurrentUser] = useState(null);
  
  // Voice Recording States
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setCurrentUser(user);

    // Backend listeners ke mutabik events trigger karna
    socket.emit("join_room", params.id);

    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    // 🟢 Backend se update_online_count sun-na
    socket.on("update_online_count", (count) => {
      setOnlineCount(count);
    });

    socket.on("user_typing", (username) => {
      setTypingUser(username);
      setTimeout(() => setTypingUser(""), 1500);
    });

    return () => {
      socket.off("receive_message");
      socket.off("update_online_count");
      socket.off("user_typing");
    };
  }, [params.id]);

  // 🔄 REST API Call Se Purane Messages Load Karna
  useEffect(() => {
    const loadMessages = async () => {
      try {
        // 🚀 Localhost hata kar BACKEND_URL lagaya
        const res = await fetch(`${BACKEND_URL}/api/messages/${params.id}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setMessages(data);
        }
      } catch (err) { 
        console.log("Error loading messages:", err); 
      }
    };
    loadMessages();
  }, [params.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🚀 1. TEXT MESSAGE SEND LOGIC
  // 🚀 UPDATED SEND MESSAGE FUNCTION WITH DATABASE STORAGE
const sendMessage = async (extraData = {}) => {
  if (!message.trim() && !extraData.file && !extraData.audio) return;

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const messageData = {
    room: params.id,
    text: message,
    sender: { 
      _id: user._id || user.id, 
      username: user.username || "Me" 
    },
    createdAt: new Date(),
    ...extraData // file ya audio features
  };

  // 1. Live users ko turant dikhane ke liye socket emit (Real-time)
  socket.emit("send_message", messageData);
  setMessages((prev) => [...prev, messageData]);
  setMessage("");

  // 2. 🟢 DATABASE ME SAVE KARNE KE LIYE BACKEND KO REQUEST BHEJO
  try {
    await fetch(`${BACKEND_URL}/api/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        room: params.id,
        text: messageData.text,
        sender: messageData.sender._id, // Backend sirf user ki ID mangta hai saving ke liye
        file: extraData.file || null,
        fileType: extraData.fileType || null,
        fileName: extraData.fileName || null,
        audio: extraData.audio || null
      }),
    });
    console.log("Message database me safe ho gaya! 💾");
  } catch (err) {
    console.error("Database me save nahi ho paya:", err);
  }
};

  // 📂 2. IMAGE / ATTACHMENT HANDLER
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file); // File ko base64 string me badalna
    reader.onloadend = () => {
      sendMessage({
        file: reader.result,
        fileType: file.type.startsWith("image/") ? "image" : "file",
        fileName: file.name
      });
    };
  };

  // 🎙️ 3. VOICE MESSAGE AUDIO HANDLER
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          sendMessage({ audio: reader.result }); // Base64 Audio sending
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      alert("Mic permission nahi mili bhai!");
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
      <div className="min-h-screen bg-[#0b0b0f] text-white">
        {/* Header */}
        <div className="border-b border-zinc-800 p-5 flex justify-between items-center bg-black/20 backdrop-blur-md sticky top-0 z-10 pt-24">
          <div>
            <h1 className="text-2xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">#{params.id}</h1>
          </div>
          {/* 🟢 Live Count State Link Kar Diya */}
          <div className="text-green-400 text-sm font-semibold">● {onlineCount} Online</div>
        </div>

        {/* Messages Layout */}
        <div className="h-[65vh] overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {messages.map((m, i) => {
            const myId = currentUser?._id || currentUser?.id;
            const senderId = typeof m.sender === "object" ? m.sender?._id : m.sender;
            const isMe = String(senderId) === String(myId);

            // Clean Display Name logic (Hamara WhatsApp Style "Me")
            let displayName = "";
            if (!isMe) {
              displayName = typeof m.sender === "object" ? m.sender?.username : "Other User";
            }

            return (
              <div key={i} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                {displayName && (
                  <span className="text-xs text-zinc-500 mb-1 px-1 font-semibold">{displayName}</span>
                )}
                
                <div className={`p-4 max-w-[80%] rounded-2xl text-sm font-medium shadow-lg backdrop-blur-xl ${
                  isMe ? "bg-gradient-to-r from-purple-600 to-orange-500 text-white rounded-tr-none" : "bg-white/5 border border-white/10 text-zinc-200 rounded-tl-none"
                }`}>
                  {m.text && <p className="mb-1">{m.text}</p>}
                  
                  {/* 🖼️ Image attachment */}
                  {m.file && m.fileType === "image" && (
                    <img src={m.file} alt="attachment" className="max-w-full max-h-60 rounded-xl object-contain mt-1" />
                  )}

                  {/* 📄 Document file */}
                  {m.file && m.fileType === "file" && (
                    <a href={m.file} download={m.fileName} className="text-cyan-400 underline flex items-center gap-1 mt-1 break-all">
                      📁 {m.fileName || "Download File"}
                    </a>
                  )}

                  {/* 🎙️ Voice Audio Message */}
                  {m.audio && (
                    <audio src={m.audio} controls className="mt-1 max-w-full custom-audio-player filter invert brightness-200" />
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input Controls Bar */}
        <div className="border-t border-zinc-900 p-5 bg-black/40 backdrop-blur-md sticky bottom-0 flex gap-3 items-center">
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,application/pdf,text/plain" />
          
          <button onClick={() => fileInputRef.current.click()} className="p-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition text-zinc-300 active:scale-95 cursor-pointer" title="Attach file">
            📎
          </button>

          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isRecording}
            placeholder={isRecording ? "Recording voice..." : "Type a message..."}
            className="flex-1 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 outline-none focus:border-purple-500/50 text-white placeholder-zinc-500 transition disabled:opacity-50"
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />

          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-4 rounded-xl font-bold transition active:scale-95 cursor-pointer ${isRecording ? "bg-red-600 animate-pulse text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"}`}
            title={isRecording ? "Stop & Send Audio" : "Record Audio"}
          >
            {isRecording ? "🛑 Stop" : "🎙️ Mic"}
          </button>

          <button onClick={() => sendMessage()} className="px-6 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold hover:scale-[1.02] active:scale-95 transition text-white shadow-md cursor-pointer">
            Send 🚀
          </button>
        </div>
      </div>
    </>
  );
}