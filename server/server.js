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

// 🟢 1. Saare allowed domains ki list
const allowedOrigins = [
  "https://bakbakchat.vercel.app",
  "https://bakbak-chat-app.vercel.app",
  "http://localhost:5173"
];

// 🟢 2. Sabse solid aur crash-proof CORS setup
app.use(cors({
  origin: function (origin, callback) {
    // Agar direct link/Render check ho (!origin) ya allowed domains ho
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 🟢 3. Preflight (OPTIONS) requests ko har route ke liye globally handle karo (Sabse zaroori line)
app.options("*", cors());

app.use(express.json());

// Socket.io config
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  }
});

connectDB();

// Routes (Humesha CORS ke neeche hone chahiye)
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("🟢 User Connected:", socket.id);

  socket.on("user_online", (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit("online_users", Array.from(onlineUsers.keys()));
  });

  socket.on("join_room", (roomId) => {
    socket.join(roomId);
    console.log(`User joined room ${roomId}`);
  });

  socket.on("leave_room", (roomId) => {
    socket.leave(roomId);
  });

  socket.on("send_message", async (data) => {
    try {
      const savedMessage = await Message.create({
        sender: data.sender,
        room: data.room,
        text: data.text
      });
      io.to(data.room).emit("receive_message", savedMessage);
    } catch (err) {
      console.log(err);
    }
  });

  socket.on("typing", ({ roomId, username }) => {
    socket.to(roomId).emit("user_typing", username);
  });

  socket.on("disconnect", () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    io.emit("online_users", Array.from(onlineUsers.keys()));
    console.log("🔴 User Disconnected");
  });
});

app.get("/", (req, res) => {
  res.json({ app: "BakBak API", status: "Running" });
});

server.listen(process.env.PORT || 5000, () => {
  console.log(`🚀 Server Running On Port ${process.env.PORT || 5000}`);
});