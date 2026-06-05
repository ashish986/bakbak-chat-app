require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const roomRoutes = require("./routes/roomRoutes");
const messageRoutes = require("./routes/messageRoutes");
const Message = require("./models/Message");

const app = express();
const server = http.createServer(app);

// 🔒 STRICT PROFANITY FILTER LIST
const blacklistedSlangs = [
  "motherfucker", 
  "mother fucker",
  "mf", 
  "gaali1", 
  "gaali2"
];

// 🟢 Allowed Origins
const allowedOrigins = [
  "https://bakbakchat.vercel.app",
  "https://bakbak-chat-app.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000"
];

// 🟢 CORS Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 🟢 Preflight Handling
app.options("*", (req, res) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  return res.sendStatus(204);
});

app.use(express.json());

// 🟢 Socket.io Config
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"]
});

// Database
connectDB();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

// Health Check
app.get("/", (req, res) => {
  res.json({ app: "BakBak API", status: "Running" });
});

// Active Users State
let activeUsers = {}; 

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Join Room
  socket.on("join_room", async (data) => {
    const roomId = typeof data === "string" ? data : data.room;
    const userData = data?.user;

    socket.join(roomId);
    console.log(`User joined room: ${roomId}`);

    if (userData && userData.username) {
      activeUsers[socket.id] = {
        socketId: socket.id, 
        _id: userData._id || userData.id || socket.id,
        username: userData.username,
        isOnline: true
      };
    }

    const clientCount = io.sockets.adapter.rooms.get(roomId)?.size || 0;
    io.to(roomId).emit("update_online_count", clientCount);
    io.emit("update_users_status", Object.values(activeUsers));

    // 🕒 📑 DATABASE ENGINE: Load Past 50 Messages on Join
    try {
      const oldMessages = await Message.find({ room: String(roomId) })
                                       .sort({ createdAt: 1 }) 
                                       .limit(50);
      
      const historyData = oldMessages.map(m => {
        // Safe detection for stickers, images and voice notes in history
        const textStr = m.text || "";
        const isStickerCheck = textStr.includes("[") && textStr.includes("]");
        const isAudioCheck = textStr.startsWith("data:audio");
        const isImageCheck = textStr.startsWith("http") && !!textStr.match(/\.(jpeg|jpg|gif|png|webp)/i);

        return {
          id: m._id.toString(),
          room: m.room, 
          sender: m.sender || "Guest",
          text: textStr,
          isWhisper: false,
          whisperTo: null,
          isSticker: isStickerCheck,
          isAudio: isAudioCheck,
          isImage: isImageCheck,
          time: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
      });
      
      socket.emit("chat_history", historyData);
      console.log(`📜 DB Connect Success: Sent ${historyData.length} messages history to user: ${socket.id}`);
    } catch (err) {
      console.error("❌ MongoDB history fetch failed:", err.message);
    }
  });

  // ========================================================
  // ⚡ 2. SECURE SEND MESSAGE ENGINE (AUDIO & MEDIA EXTENSION) ⚡
  // ========================================================
  socket.on("send_message", async (data) => {
    const targetRoom = data.room || data.roomId;
    let cleanText = data.text;
    const senderName = String(data.sender || "Guest");

    // 🔒 BACKEND GUEST GUARD
    // Agar koi guest user direct console window se sticker, audio ya image bhejne ki koshish karega, toh yahi block ho jayega
    if ((data.isSticker || data.isImage || data.isAudio) && senderName.toLowerCase().startsWith("guest")) {
      console.log(`🚫 SECURITY GUARD: Guest [${senderName}] tried to bypass and send media. BLOCKED!`);
      return; 
    }

    // A. Profanity Filter Execution (Sirf normal text par chalega, heavy Base64 strings ko touch nahi karega)
    if (cleanText && typeof cleanText === "string" && !data.isAudio && !cleanText.startsWith("data:audio")) {
      blacklistedSlangs.forEach((word) => {
        const escapedWord = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(escapedWord, "gi");
        cleanText = cleanText.replace(regex, "****");
      });
    }

    // Saare parameters payload ke sath merge kiye taaki frontend seamlessly read kare
    const finalData = {
      ...data,
      text: cleanText,
      isSticker: data.isSticker || false,
      isImage: data.isImage || false,
      isAudio: data.isAudio || false
    };

    // 💾 B. SAVE TO MONGOOSE
    if (!data.isWhisper) {
      try {
        const savedMsg = await Message.create({
          room: String(targetRoom), 
          sender: senderName, 
          text: String(cleanText)
        });
        console.log("💾 MongoDB Save Confirmed! Generated ID:", savedMsg._id);
      } catch (err) {
        console.error("❌ Mongoose create tracking error:", err.message);
      }
    }

    // C. Check if it's a Whisper (Private Message)
    if (data.isWhisper && data.whisperTo) {
      console.log(`🔒 Whisper from [${senderName}] to [${data.whisperTo}]`);

      const targetUserSession = Object.values(activeUsers).find(
        (u) => u.username === data.whisperTo
      );

      socket.emit("receive_message", finalData);

      if (targetUserSession && targetUserSession.socketId) {
        io.to(targetUserSession.socketId).emit("receive_message", finalData);
      }
    } else {
      // D. Normal Public Broadcast (Room ke baki sabhi verified log audio/stickers sun/dekh payenge)
      console.log(`💬 Broadcast message/media to room [${targetRoom}] from [${senderName}]`);
      io.to(targetRoom).emit("receive_message", finalData);
    }
  });

  // 3. Mark As Read
  socket.on("mark_as_read", (data) => {
    const targetRoom = data.room || data.roomId;
    io.to(targetRoom).emit("messages_read");
  });

  // 4. Typing Status
  socket.on("typing", (data) => {
    const targetRoom = data.room || data.roomId;
    socket.to(targetRoom).emit("user_typing", {
      username: data.username,
      senderId: data.senderId
    });
  });

  socket.on("stop_typing", (data) => {
    const targetRoom = data.room || data.roomId;
    socket.to(targetRoom).emit("user_stop_typing");
  });

  // 5. Super Admin Kick
  socket.on("admin_kick_user", (data) => {
    const { targetUsername, adminName, room } = data;
    const targetRoom = room || "general";
    console.log(`🚫 Admin [${adminName}] is removing [${targetUsername}]`);

    io.to(targetRoom).emit("user_got_kicked", {
      targetUsername: targetUsername,
      message: `Action Required: You have been removed from the room by Admin (${adminName}).`
    });
  });

  // 6. Disconnect Setup
  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        const clientCount = (io.sockets.adapter.rooms.get(room)?.size || 1) - 1;
        socket.to(room).emit("update_online_count", clientCount);
      }
    }
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
    if (activeUsers[socket.id]) {
      delete activeUsers[socket.id];
    }
    io.emit("update_users_status", Object.values(activeUsers));
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server Running On Port ${PORT}`);
});