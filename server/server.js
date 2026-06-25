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

app.get('/ads.txt', (req, res) => {
  res.type('text/plain');
  res.send("google.com, pub-1249623486151192, DIRECT, f08c47fec0942fa0");
});

// Health Check
app.get("/", (req, res) => {
  res.json({ app: "BakBak API", status: "Running" });
});

// Active Users State
let activeUsers = {}; 

// ========================================================
// 👑 📊 CRASH-FREE ADMIN DASHBOARD METRICS API
// ========================================================
app.get("/api/admin/dashboard-stats", async (req, res) => {
  try {
    let User;
    try {
      User = require("./models/User");
    } catch (e) {
      User = require("./models/user");
    }

    const totalRegistered = await User.countDocuments();
    
    const past24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const newUsersToday = await User.countDocuments({ createdAt: { $gte: past24Hours } });

    let totalMessages = 0;
    try {
      totalMessages = await Message.countDocuments();
    } catch(e) { 
      console.log("Message count skip"); 
    }

    const totalOnlineSockets = io?.sockets?.sockets?.size || 0;

    const allRooms = io?.sockets?.adapter?.rooms;
    let activeRoomsList = [];

    if (allRooms) {
      allRooms.forEach((v, k) => {
        if (io?.sockets?.sockets && !io.sockets.sockets.has(k)) {
          activeRoomsList.push({
            roomName: k,
            onlineCount: v.size
          });
        }
      });
    }

    res.json({
      status: "Success",
      metrics: {
        totalRegisteredUsers: totalRegistered || 0,
        newUsersRegisteredToday: newUsersToday || 0,
        currentOnlineUsers: totalOnlineSockets,
        totalActiveRoomsCount: activeRoomsList.length,
        totalGlobalMessagesCount: totalMessages
      },
      liveRooms: activeRoomsList,
      liveUsers: Object.values(activeUsers || {})
    });

  } catch (err) {
    console.error("❌ CRITICAL ADMIN API ERROR:", err.message);
    res.status(500).json({ error: "Dashboard data fetch crash", detail: err.message });
  }
});


// ========================================================
// ⚡ SOCKET CONNECTIONS ENGINE
// ========================================================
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
        isOnline: true,
        violationCount: activeUsers[socket.id]?.violationCount || 0,
        lastViolationType: activeUsers[socket.id]?.lastViolationType || "None"
      };
    }

    const clientCount = io.sockets.adapter.rooms.get(roomId)?.size || 0;
    io.to(roomId).emit("update_online_count", clientCount);
    io.emit("update_users_status", Object.values(activeUsers));

    // DATABASE ENGINE: History Fetch
    try {
      const oldMessages = await Message.find({ room: String(roomId) })
                                       .sort({ createdAt: 1 }) 
                                       .limit(50);
      
      const historyData = oldMessages.map(m => {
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
    } catch (err) {
      console.error("❌ MongoDB history fetch failed:", err.message);
    }
  });

  // ⚡ 2. SECURE BROADCAST CHAT MESSAGE
  socket.on("send_message", async (data) => {
    const targetRoom = data.room || data.roomId;
    let cleanText = data.text;
    const senderName = String(data.sender || "Guest");

    if ((data.isSticker || data.isImage || data.isAudio) && senderName.toLowerCase().startsWith("guest")) {
      return; 
    }

    // Anti-Spam Link Checking
    const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9-]+\.(com|net|org|in|xyz|io|co|tk))/gi;
    if (cleanText && typeof cleanText === "string" && !data.isAudio && urlRegex.test(cleanText)) {
      if (activeUsers[socket.id]) {
        activeUsers[socket.id].violationCount += 1;
        activeUsers[socket.id].lastViolationType = "Link Posting";
        io.emit("update_users_status", Object.values(activeUsers));
      }
      socket.emit("receive_message", {
        ...data,
        sender: "SYSTEM",
        text: "⚠️ Warning: Chat ke andar koi bhi Links/URLs post karna sakht mana hai!",
        isSystemNotice: true
      });
      return; 
    }

    // Profanity Filter
    let containsSlang = false;
    if (cleanText && typeof cleanText === "string" && !data.isAudio && !cleanText.startsWith("data:audio")) {
      blacklistedSlangs.forEach((word) => {
        const escapedWord = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(escapedWord, "gi");
        if (regex.test(cleanText)) {
          containsSlang = true;
          cleanText = cleanText.replace(regex, "****");
        }
      });
    }

    if (containsSlang && activeUsers[socket.id]) {
      activeUsers[socket.id].violationCount += 1;
      activeUsers[socket.id].lastViolationType = "Abusive Words";
      io.emit("update_users_status", Object.values(activeUsers));
    }

    const finalData = {
      ...data,
      text: cleanText,
      isSticker: data.isSticker || false,
      isImage: data.isImage || false,
      isAudio: data.isAudio || false
    };

    try {
      await Message.create({
        room: String(targetRoom), 
        sender: senderName, 
        text: String(cleanText)
      });
    } catch (err) {
      console.error("❌ Mongoose create error:", err.message);
    }

    io.to(targetRoom).emit("receive_message", finalData);
  });

  // 🤫 3. DEDICATED ROOM WHISPER ENGINE (Case-Insensitive Fix)
  socket.on("send_whisper", (data) => {
    const senderName = String(data.sender || "Guest");
    const targetWhisperUser = String(data.whisperTo || "").trim().toLowerCase();

    console.log(`🔒 Whisper Command Route from [${senderName}] to [${data.whisperTo}]`);

    // Case-insensitive user search loop
    const targetUserSession = Object.values(activeUsers).find(
      (u) => u.username && u.username.trim().toLowerCase() === targetWhisperUser
    );

    // Sender ko hamesha wapas emit karo
    socket.emit("receive_whisper", data);

    // Receiver online hai toh usko bhi bhej do safely
    if (targetUserSession && targetUserSession.socketId) {
      io.to(targetUserSession.socketId).emit("receive_whisper", data);
    }
  });

  // 💻 4. DEDICATED ISOLATED PRIVATE POPUP CHAT ENGINE
  socket.on("send_pvt_popup", (data) => {
    const senderName = String(data.sender || "Guest");
    const targetPvtUser = String(data.pvtTarget || "").trim().toLowerCase();

    console.log(`📦 Isolated Popup Stream from [${senderName}] to [${data.pvtTarget}]`);

    const targetUserSession = Object.values(activeUsers).find(
      (u) => u.username && u.username.trim().toLowerCase() === targetPvtUser
    );

    socket.emit("receive_pvt_popup", data);

    if (targetUserSession && targetUserSession.socketId) {
      io.to(targetUserSession.socketId).emit("receive_pvt_popup", data);
    }
  });

  // 5. Mark As Read
  socket.on("mark_as_read", (data) => {
    const targetRoom = data.room || data.roomId;
    io.to(targetRoom).emit("messages_read");
  });

  // 6. Typing Status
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

  // 🥾 🔥 7. SAVAGE ENGLISH SLANGS & GLOBAL BAN ENGINE
  socket.on("admin_global_kick", (data) => {
    const { targetUsername, targetSocketId, adminName, room } = data;
    const targetRoom = room || "general"; 

    const roomEnglishSlangs = [
      `🚀 Admin just yeeted [${targetUsername}] out of the server!`,
      `🤫 GG WP! [${targetUsername}] got caught lacking and was permanently deleted.`,
      `🥾 [${targetUsername}] was acting sus and got hit by the ban hammer!`,
      `🧹 Clear the runway! [${targetUsername}] has left the chat... involuntarily.`,
      `🎭 [${targetUsername}] tried to cook but ended up getting cooked by the Admin.`,
      `🛑 Access denied! [${targetUsername}] was too toxic for this room.`
    ];

    const randomSlangMessage = roomEnglishSlangs[Math.floor(Math.random() * roomEnglishSlangs.length)];

    console.log(`🚨 GLOBAL NUKE: Admin [${adminName}] is kicking [${targetUsername}].`);

    if (targetSocketId) {
      io.to(targetSocketId).emit("user_got_kicked", {
        targetUsername: targetUsername,
        message: "🚨 SERVER BAN: You have been disconnected by the Admin for violating chat room rules!"
      });

      io.to(targetRoom).emit("receive_message", {
        id: "SYSTEM_BAN_" + Date.now(),
        room: targetRoom,
        sender: "👑 SYSTEM GUARD",
        text: randomSlangMessage,
        isSystemNotice: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      const badSocket = io.sockets.sockets.get(targetSocketId);
      if (badSocket) {
        badSocket.disconnect(true);
        console.log(`💥 Connection killed for: ${targetSocketId}`);
      }
    }
  });

  // 8. Disconnect Setup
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