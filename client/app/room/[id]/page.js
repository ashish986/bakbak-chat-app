"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Navbar from "../../../components/Navbar";

const BACKEND_URL = "https://bakbak-backend-j1o6.onrender.com";

// Socket ko abhi bahar initialization bina static query ke rakhenge
let socket;

export default function RoomPage() {
  const [roomId, setRoomId] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [onlineCount, setOnlineCount] = useState(0); 
  const [currentUser, setCurrentUser] = useState(null);
  
  // Voice Recording States
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  // 🕵️‍♂️ Step 1: Sabse pehle URL se exact Room ID nikalna bina kisi delay ke
  useEffect(() => {
    if (typeof window !== "undefined") {
      // URL split karke aakhri part nikalna (e.g., /room/tech -> tech)
      const pathParts = window.location.pathname.split("/");
      const actualRoomId = pathParts[pathParts.length - 1];
      
      console.log("Strictly detected room ID from URL:", actualRoomId);
      setRoomId(actualRoomId || "general");
    }
  }, []);

  // 🔌 Step 2: Socket connections tabhi initialize karna jab Room ID mil jaye
  useEffect(() => {
    if (!roomId) return; // Jab tak ID na mile, kuch mat karo

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setCurrentUser(user);

    // Dynamic socket connection with active query parameters
    socket = io(BACKEND_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"]
    });

    // Backend room join trigger
    socket.emit("join_room", roomId);

    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    socket.on("update_online_count", (count) => {
      setOnlineCount(count);
    });

    socket.on("user_typing", (username) => {
      setTypingUser(username);
      setTimeout(() => setTypingUser(""), 1500);
    });

    return () => {
      if (socket) {
        socket.off("receive_message");
        socket.off("update_online_count");
        socket.off("user_typing");
        socket.disconnect();
      }
    };
  }, [roomId]);

  // 🔄 Step 3: REST API Chat History API Call
  useEffect(() => {
    if (!roomId) return;

    const loadMessages = async () => {
      try {
        console.log(`Fetching history for room: ${roomId}`);
        const res = await fetch(`${BACKEND_URL}/api/messages/${roomId}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setMessages(data);
        }
      } catch (err) { 
        console.log("Error loading messages:", err); 
      }
    };
    loadMessages();
  }, [roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🚀 MESSAGE SEND LOGIC
  const sendMessage = async (extraData = {}) => {
    if (!message.trim() && !extraData.file && !extraData.audio) return;
    if (!socket) return;

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const messageData = {
      room: roomId, 
      text: message,
      sender: { 
        _id: user._id || user.id, 
        username: user.username || "Me" 
      },
      createdAt: new Date(),
      ...extraData 
    };

    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, messageData]);
    setMessage("");

    try {
      await fetch(`${BACKEND_URL}/api/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          room: roomId,
          text: messageData.text,
          sender: messageData.sender._id, 
          file: extraData.file || null,
          fileType: extraData.fileType || null,
          fileName: extraData.fileName || null,
          audio: extraData.audio || null
        }),
      });
    } catch (err) {
      console.error("Database save error:", err);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file); 
    reader.onloadend = () => {
      sendMessage({
        file: reader.result,
        fileType: file.type.startsWith("image/") ? "image" : "file",
        fileName: file.name
      });
    };
  };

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
          sendMessage({ audio: reader.result }); 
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
            <h1 className="text-2xl font-black bg-gradient-to-r from-purple-400 to-orange-400 bg-clip-text text-transparent">
              #{roomId || "loading..."}
            </h1>
          </div>
          <div className="text-green-400 text-sm font-semibold">● {onlineCount} Online</div>
        </div>

        {/* Messages Layout */}
        <div className="h-[65vh] overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {messages.map((m, i) => {
            const myId = currentUser?._id || currentUser?.id;
            const senderId = typeof m.sender === "object" ? m.sender?._id : m.sender;
            const isMe = String(senderId) === String(myId);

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
                  
                  {m.file && m.fileType === "image" && (
                    <img src={m.file} alt="attachment" className="max-w-full max-h-60 rounded-xl object-contain mt-1" />
                  )}

                  {m.file && m.fileType === "file" && (
                    <a href={m.file} download={m.fileName} className="text-cyan-400 underline flex items-center gap-1 mt-1 break-all">
                      📁 {m.fileName || "Download File"}
                    </a>
                  )}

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