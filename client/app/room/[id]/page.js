"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Navbar from "../../../components/Navbar";

const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000");

export default function RoomPage({ params }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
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

    socket.emit("user_online", user._id || user.username);
    socket.emit("join_room", params.id);

    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    socket.on("online_users", (users) => {
      setOnlineUsers(users);
    });

    socket.on("user_typing", (username) => {
      setTypingUser(username);
      setTimeout(() => setTypingUser(""), 1500);
    });

    return () => {
      socket.emit("leave_room", params.id);
      socket.off("receive_message");
      socket.off("online_users");
      socket.off("user_typing");
    };
  }, [params.id]);

  useEffect(() => {
    const loadMessages = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/messages/${params.id}`);
        const data = await res.json();
        setMessages(data);
      } catch (err) { console.log(err); }
    };
    loadMessages();
  }, [params.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🚀 1. TEXT MESSAGE SEND LOGIC
  const sendMessage = (extraData = {}) => {
    if (!message.trim() && !extraData.file && !extraData.audio) return;

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const messageData = {
      room: params.id,
      text: message,
      sender: { _id: user._id || user.id, username: user.username || "Me" },
      createdAt: new Date(),
      ...extraData // file ya audio format isme jud jayega
    };

    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, messageData]);
    setMessage("");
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

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          sendMessage({ audio: reader.result }); // Base64 Audio sending
        };
        // Tracks off karna taaki mic icon browser se gayab ho jaye after recording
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
          <div className="text-green-400 text-sm font-semibold">● {onlineUsers.length} Online</div>
        </div>

        {/* Messages Layout */}
        <div className="h-[65vh] overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {messages.map((m, i) => {
            const myId = currentUser?._id || currentUser?.id;
            const senderId = typeof m.sender === "object" ? m.sender?._id : m.sender;
            const isMe = String(senderId) === String(myId);
            const displayName = isMe ? (currentUser?.username || "Me") : (m.sender?.username || "Other User");

            return (
              <div key={i} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <span className="text-xs text-zinc-500 mb-1 px-1 font-semibold">{displayName}</span>
                
                <div className={`p-4 max-w-[80%] rounded-2xl text-sm font-medium shadow-lg backdrop-blur-xl ${
                  isMe ? "bg-purple-600/30 border border-purple-500/40 text-purple-200 rounded-tr-none" : "bg-white/5 border border-white/10 text-zinc-200 rounded-tl-none"
                }`}>
                  {/* Dynamic Rendering Check */}
                  {m.text && <p className="mb-1">{m.text}</p>}
                  
                  {/* 🖼️ Agar Image attachment hai */}
                  {m.file && m.fileType === "image" && (
                    <img src={m.file} alt="attachment" className="max-w-full max-h-60 rounded-xl object-contain mt-1" />
                  )}

                  {/* 📄 Agar normal Koi Document file hai */}
                  {m.file && m.fileType === "file" && (
                    <a href={m.file} download={m.fileName} className="text-cyan-400 underline flex items-center gap-1 mt-1 break-all">
                      📁 {m.fileName || "Download File"}
                    </a>
                  )}

                  {/* 🎙️ Agar Voice Audio Message hai */}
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
          
          {/* Hidden File Input */}
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,application/pdf,text/plain" />
          
          {/* Attachment Button */}
          <button onClick={() => fileInputRef.current.click()} className="p-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition text-zinc-300 active:scale-95 cursor-pointer" title="Attach file">
            📎
          </button>

          {/* Text Input Box */}
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isRecording}
            placeholder={isRecording ? "Recording voice..." : "Type a message..."}
            className="flex-1 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 outline-none focus:border-purple-500/50 text-white placeholder-zinc-500 transition disabled:opacity-50"
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />

          {/* 🎙️ Voice Recorder Button */}
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-4 rounded-xl font-bold transition active:scale-95 cursor-pointer ${isRecording ? "bg-red-600 animate-pulse text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"}`}
            title={isRecording ? "Stop & Send Audio" : "Record Audio"}
          >
            {isRecording ? "🛑 Stop" : "🎙️ Mic"}
          </button>

          {/* Send Button */}
          <button onClick={() => sendMessage()} className="px-6 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-orange-500 font-bold hover:scale-[1.02] active:scale-95 transition text-white shadow-md cursor-pointer">
            Send 🚀
          </button>
        </div>
      </div>
    </>
  );
}