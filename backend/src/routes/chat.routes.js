const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const multer = require('multer');
const path = require('path');

// Configure Multer for chat files
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, 'chat-' + Date.now() + path.extname(file.originalname))
    }
});
const upload = multer({ storage: storage });

// GET /groups?user_id=123
router.get('/groups', async (req, res) => {
    const { user_id } = req.query;
    try {
        const [groups] = await pool.query(`
            SELECT cg.*, cm.last_read_at
            FROM chat_groups cg
            JOIN chat_members cm ON cg.id = cm.group_id
            WHERE cm.user_id = ?
            ORDER BY cg.created_at DESC
        `, [user_id]);

        const enhancedGroups = await Promise.all(groups.map(async (group) => {
            // Calculate unread count (messages aimed at this user)
            const [unread] = await pool.query(`
                SELECT COUNT(*) as count 
                FROM messages 
                WHERE group_id = ? AND created_at > ? AND sender_id != ?
            `, [group.id, group.last_read_at, user_id]);

            let groupData = { ...group, unread_count: unread[0].count };

            if (group.type === 'individual') {
                const [members] = await pool.query(`
                    SELECT u.full_name, u.role_id 
                    FROM chat_members cm
                    JOIN users u ON cm.user_id = u.id
                    WHERE cm.group_id = ? AND cm.user_id != ?
                `, [group.id, user_id]);
                if (members.length > 0) {
                    groupData.name = members[0].full_name;
                    // Optional: Add avatar or other user info
                }
            }
            return groupData;
        }));

        // Sort by unread count (optional) or just keep recent
        // enhancedGroups.sort((a, b) => b.unread_count - a.unread_count);

        res.json(enhancedGroups);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching groups' });
    }
});

// GET /messages/:groupId
router.get('/messages/:groupId', async (req, res) => {
    try {
        const [messages] = await pool.query(`
            SELECT m.*, u.full_name as sender_name 
            FROM messages m
            JOIN users u ON m.sender_id = u.id
            WHERE m.group_id = ?
            ORDER BY m.created_at ASC
        `, [req.params.groupId]);
        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching messages' });
    }
});

// POST /read/:groupId
router.post('/read/:groupId', async (req, res) => {
    const { user_id } = req.body;
    try {
        await pool.query(`
            UPDATE chat_members 
            SET last_read_at = NOW() 
            WHERE group_id = ? AND user_id = ?
        `, [req.params.groupId, user_id]);
        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error marking as read' });
    }
});

// POST /group/individual
// Create or get 1-on-1 chat
router.post('/group/individual', async (req, res) => {
    const { user_id_1, user_id_2 } = req.body;

    const connection = await pool.getConnection();
    try {
        // Check if group already exists
        // Find a group where both users are members and type is 'individual'
        // This query checks intersection of groups for both users
        const [existing] = await connection.query(`
            SELECT g.id 
            FROM chat_groups g
            JOIN chat_members m1 ON g.id = m1.group_id
            JOIN chat_members m2 ON g.id = m2.group_id
            WHERE g.type = 'individual' 
            AND m1.user_id = ? 
            AND m2.user_id = ?
        `, [user_id_1, user_id_2]);

        if (existing.length > 0) {
            connection.release();
            return res.json({ id: existing[0].id, isNew: false });
        }

        await connection.beginTransaction();

        // Create Group
        const [result] = await connection.query(`
            INSERT INTO chat_groups (name, type, created_by) VALUES ('Private Chat', 'individual', ?)
        `, [user_id_1]);
        const groupId = result.insertId;

        // Add Members
        await connection.query(`INSERT INTO chat_members (group_id, user_id) VALUES (?, ?)`, [groupId, user_id_1]);
        await connection.query(`INSERT INTO chat_members (group_id, user_id) VALUES (?, ?)`, [groupId, user_id_2]);

        await connection.commit();

        // Dynamically join sockets to the new room
        const { joinUserToRoom } = require('../socket');
        try {
            joinUserToRoom(user_id_1, `group_${groupId}`);
            joinUserToRoom(user_id_2, `group_${groupId}`);
        } catch (e) {
            console.error("Error joining users to new room", e);
        }

        res.json({ id: groupId, isNew: true });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Error creating chat' });
    } finally {
        connection.release();
    }
});

// POST /group/create
// Create a custom group
router.post('/group/create', async (req, res) => {
    const { name, members, created_by } = req.body; // members is array of userIds

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // Create Group
        const [result] = await connection.query(`
            INSERT INTO chat_groups (name, type, created_by) VALUES (?, 'group', ?)
        `, [name, created_by]);
        const groupId = result.insertId;

        // Add Members (including creator if not in list)
        const uniqueMembers = [...new Set([...members, created_by])];

        const { joinUserToRoom } = require('../socket');

        for (const userId of uniqueMembers) {
            await connection.query(`INSERT INTO chat_members (group_id, user_id) VALUES (?, ?)`, [groupId, userId]);
            // Auto-join socket
            try {
                joinUserToRoom(userId, `group_${groupId}`);
            } catch (e) {
                console.error(`Failed to join user ${userId} to new group`, e);
            }
        }

        await connection.commit();
        res.json({ id: groupId, name, type: 'group' });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Error creating group' });
    } finally {
        connection.release();
    }
});

// POST /group/general
// Ensure General group exists and add all users
router.post('/group/general', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // 1. Find or Create General Group
        let groupId;
        const [existing] = await connection.query("SELECT id FROM chat_groups WHERE name = 'General' AND type = 'group' LIMIT 1");

        if (existing.length > 0) {
            groupId = existing[0].id;
        } else {
            const [res] = await connection.query("INSERT INTO chat_groups (name, type) VALUES ('General', 'group')");
            groupId = res.insertId;
        }

        // 2. Get all users
        const [users] = await connection.query("SELECT id FROM users");

        // 3. Add missing members
        const { joinUserToRoom } = require('../socket');
        let addedCount = 0;

        for (const user of users) {
            const [membership] = await connection.query("SELECT * FROM chat_members WHERE group_id = ? AND user_id = ?", [groupId, user.id]);
            if (membership.length === 0) {
                await connection.query("INSERT INTO chat_members (group_id, user_id) VALUES (?, ?)", [groupId, user.id]);
                addedCount++;
                // Force join
                joinUserToRoom(user.id, `group_${groupId}`);
            }
        }

        await connection.commit();
        res.json({ message: 'General group synced', groupId, added: addedCount });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Error syncing general group' });
    } finally {
        connection.release();
    }
});


// POST /upload
router.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    // Determine type rough guess
    const ext = path.extname(req.file.originalname).toLowerCase();
    let type = 'document';
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) type = 'image';

    res.json({ fileUrl, fileType: type });
});


// GET /group/:groupId/members
router.get('/group/:groupId/members', async (req, res) => {
    try {
        const [members] = await pool.query(`
            SELECT u.id, u.full_name, u.email, r.name as role_name
            FROM chat_members cm
            JOIN users u ON cm.user_id = u.id
            LEFT JOIN roles r ON u.role_id = r.id
            WHERE cm.group_id = ?
        `, [req.params.groupId]);
        res.json(members);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching members' });
    }
});

// PUT /group/:groupId
// Update Group Name or Image (Creator only for now, or admin)
router.put('/group/:groupId', async (req, res) => {
    const { name, image_url, user_id } = req.body;
    console.log(`[PUT Group] Attempt update Group ${req.params.groupId} by User ${user_id}`);

    try {
        // Verify ownership
        const [group] = await pool.query("SELECT created_by FROM chat_groups WHERE id = ?", [req.params.groupId]);
        if (group.length === 0) return res.status(404).json({ message: 'Group not found' });

        console.log(`[PUT Group] Group Owner: ${group[0].created_by}, Requestor: ${user_id}`);

        // Simple approach: Only creator can edit
        // Use loose equality '!=' to handle string/int differences if any.
        // If created_by is null (system group), maybe allow admin? For now, standard users can't edit General.
        if (group[0].created_by && group[0].created_by != user_id) {
            console.warn(`[PUT Group] Rejected: Owner ${group[0].created_by} != ${user_id}`);
            return res.status(403).json({ message: 'Solo el creador puede editar el grupo' });
        }

        if (name) {
            await pool.query("UPDATE chat_groups SET name = ? WHERE id = ?", [name, req.params.groupId]);
        }
        if (image_url) {
            await pool.query("UPDATE chat_groups SET image_url = ? WHERE id = ?", [image_url, req.params.groupId]);
        }

        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error updating group' });
    }
});

module.exports = router;

