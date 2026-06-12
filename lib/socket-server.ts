import { createServer } from "http";
import { Server, Socket } from "socket.io";

const httpServer = createServer();

const io = new Server(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket: Socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Join an org room
  socket.on("join:org", (orgId: string) => {
    socket.join(`org:${orgId}`);
    console.log(`[Socket] ${socket.id} joined org:${orgId}`);
  });

  // Join a group room
  socket.on("join:group", (groupId: string) => {
    socket.join(`group:${groupId}`);
    console.log(`[Socket] ${socket.id} joined group:${groupId}`);
  });

  // Join a sprint room
  socket.on("join:sprint", (sprintId: string) => {
    socket.join(`sprint:${sprintId}`);
    console.log(`[Socket] ${socket.id} joined sprint:${sprintId}`);
  });

  // Forward task:updated event to relevant rooms
  socket.on(
    "task:updated",
    (payload: { orgId?: string; groupId?: string; sprintId?: string; task: unknown }) => {
      if (payload.orgId) {
        socket.to(`org:${payload.orgId}`).emit("task:updated", payload);
      }
      if (payload.groupId) {
        socket.to(`group:${payload.groupId}`).emit("task:updated", payload);
      }
      if (payload.sprintId) {
        socket.to(`sprint:${payload.sprintId}`).emit("task:updated", payload);
      }
    }
  );

  // Forward bug:updated event to relevant rooms
  socket.on(
    "bug:updated",
    (payload: { orgId?: string; groupId?: string; bug: unknown }) => {
      if (payload.orgId) {
        socket.to(`org:${payload.orgId}`).emit("bug:updated", payload);
      }
      if (payload.groupId) {
        socket.to(`group:${payload.groupId}`).emit("bug:updated", payload);
      }
    }
  );

  // Forward message:new event to relevant rooms
  socket.on(
    "message:new",
    (payload: { orgId?: string; groupId?: string; message: unknown }) => {
      if (payload.orgId) {
        socket.to(`org:${payload.orgId}`).emit("message:new", payload);
      }
      if (payload.groupId) {
        socket.to(`group:${payload.groupId}`).emit("message:new", payload);
      }
    }
  );

  // Forward bug:status_changed event
  socket.on(
    "bug:status_changed",
    (payload: {
      orgId?: string;
      groupId?: string;
      bugId: string;
      oldStatus: string;
      newStatus: string;
    }) => {
      if (payload.orgId) {
        socket.to(`org:${payload.orgId}`).emit("bug:status_changed", payload);
      }
      if (payload.groupId) {
        socket.to(`group:${payload.groupId}`).emit("bug:status_changed", payload);
      }
    }
  );

  socket.on("disconnect", () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

const PORT = parseInt(process.env.SOCKET_PORT || "3001", 10);

httpServer.listen(PORT, () => {
  console.log(`[Socket] Server listening on port ${PORT}`);
});

export { io };
