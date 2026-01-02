const socketIo = require('socket.io');
const { pool } = require('./config/db');

let io;

const initSocket = (server) => {
    io = socketIo(server, {
        cors: {
            origin: "*", // allow all for dev, restrict in prod
            methods: ["GET", "POST"]
        }
    });

    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);

        // Join specific chat room
        socket.on('join_room', (room) => {
            socket.join(room);
            console.log(`User ${socket.id} joined room ${room}`);
        });

        // Register user and auto-join all their group rooms
        socket.on('register_user', async (userId) => {
            // Join personal user room for targeted updates
            const userRoom = `user_${userId}`;
            socket.join(userRoom);
            console.log(`Socket ${socket.id} joined personal room ${userRoom}`);

            try {
                const [memberships] = await pool.query('SELECT group_id FROM chat_members WHERE user_id = ?', [userId]);
                memberships.forEach(m => {
                    const room = `group_${m.group_id}`;
                    socket.join(room);
                    console.log(`User ${socket.id} (ID: ${userId}) auto-joined ${room}`);
                });
            } catch (e) {
                console.error("Error auto-joining rooms", e);
            }
        });

        // Handle sending message
        socket.on('send_message', async (data) => {
            // data: { groupId, senderId, content, fileUrl, fileType }
            console.log('Message received:', data);

            try {
                // Save to DB
                const [result] = await pool.query(
                    'INSERT INTO messages (group_id, sender_id, content, file_url, file_type) VALUES (?, ?, ?, ?, ?)',
                    [data.groupId, data.senderId, data.content, data.fileUrl, data.fileType]
                );

                const messageId = result.insertId;

                // Fetch full message with sender info to broadcast
                const [rows] = await pool.query(
                    `SELECT m.*, u.full_name as sender_name 
                     FROM messages m 
                     JOIN users u ON m.sender_id = u.id 
                     WHERE m.id = ?`,
                    [messageId]
                );

                const fullMessage = rows[0];

                // Broadcast to room
                io.to(`group_${data.groupId}`).emit('receive_message', fullMessage);

            } catch (error) {
                console.error("Error saving message", error);
            }
        });

        socket.on('disconnect', () => {
            console.log('Client disconnected');
        });
    });

    return io;
};

const getIo = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

const joinUserToRoom = (userId, roomId) => {
    if (!io) return;
    io.in(`user_${userId}`).socketsJoin(roomId);
    console.log(`Forced user_${userId} to join ${roomId}`);
};

module.exports = { initSocket, getIo, joinUserToRoom };
