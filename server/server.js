// ========================================================
// ⚡ UPDATED SOCKET.IO LIVE EVENTS LOGIC HERE ⚡
// ========================================================

// 👥 Global object: Jo poore server par online bando ka record rakhega
// Format: { "socket_id": { _id: "123", username: "Aman", isOnline: true } }
let activeUsers = {};

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Frontend jab "join_room" emit karega (Ab hum sirf roomId nahi, poora data lenge)
  socket.on("join_room", (data) => {
    // Handling both: string format (purana) and object format (naya data)
    const roomId = typeof data === "string" ? data : data.room;
    const userData = data?.user;

    socket.join(roomId);
    console.log(`User joined room: ${roomId}`);

    // Agar frontend se user ka real data aaya hai, toh use global online list me add karo
    if (userData && userData.username) {
      activeUsers[socket.id] = {
        _id: userData._id || userData.id || socket.id,
        username: userData.username,
        isOnline: true
      };
    }

    // 🅰️ Pehle ki tarah numeric count bhejte raho safety ke liye
    const clientCount = io.sockets.adapter.rooms.get(roomId)?.size || 0;
    io.to(roomId).emit("update_online_count", clientCount);

    // 🅱️ 🔥 NEW: Poore server par sabhi ko Online Users ki list bhej do
    io.emit("update_users_status", Object.values(activeUsers));
  });

  // 2. Frontend jab "send_message" karega
  socket.on("send_message", (data) => {
    // Mere alawa baaki sabhi room members ko message pass karna
    socket.to(data.room).emit("receive_message", data);
  });

  // 3. Jab koi user tab band kare ya browser leave kare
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
    
    // 🔥 NEW: Jaise hi user disconnect ho, use global active list se delete maro
    if (activeUsers[socket.id]) {
      delete activeUsers[socket.id];
    }

    // 🔥 NEW: Sabhi bache hue bando ko refreshed online list broadcast karo
    io.emit("update_users_status", Object.values(activeUsers));
  });
});
// ========================================================