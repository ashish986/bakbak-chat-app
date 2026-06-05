"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import io from "socket.io-client";

// 🔌 GLOBAL SOCKET INITIALIZATION
const SOCKET_URL = "https://bakbak-backend-j1o6.onrender.com";
let globalSocket = null;

export default function Chat() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const typingTimeoutRef = useRef(null);

  const roomId = "general";

  // 🧠 Strict Guest Check Flag
  const isGuest = currentUser?.username?.toLowerCase().startsWith("guest") || !currentUser;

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

    // 📩 STANDARD RECEIVER
    const handleIncomingMessage = (data) => {
      setMessages((prev) => {
        const incomingId = data.id || data._id || data.createdAt;
        
        const exists = prev.some((msg) => {
          const existingId = msg.id || msg._id || msg.createdAt;
          return String(existingId) === String(incomingId);
        });

        if (exists) return prev; 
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

    // 🥾 🔴 ADMIN KICK RADAR
    const handleAdminKickNotice = (data) => {
      const myUsername = userObj?.username || "Guest";
      if (data.targetUsername.toLowerCase() === myUsername.toLowerCase()) {
        alert(data.message || "🚨 You have been kicked from the server by Admin!");
        localStorage.removeItem("user"); 
        window.location.href = "/"; 
      }
    };

    // 🌟 LISTENERS RE-BIND
    globalSocket.removeAllListeners("receive_message");
    globalSocket.on("receive_message", handleIncomingMessage);

    globalSocket.removeAllListeners("user_got_kicked");
    globalSocket.on("user_got_kicked", handleAdminKickNotice);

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
        globalSocket.off("user_got_kicked",