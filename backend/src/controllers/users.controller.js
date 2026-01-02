const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT u.id, u.email, u.full_name, u.role_id, r.name as role_name, u.is_active, u.default_route 
            FROM users u 
            LEFT JOIN roles r ON u.role_id = r.id
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.create = async (req, res) => {
    const { email, password, full_name, role_id } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const id = uuidv4();

        // Simple default route logic
        let default_route = '/dashboard';
        if (role_id == 1) default_route = '/admin';
        if (role_id == 2) default_route = '/capturista';
        if (role_id == 3) default_route = '/vendedor';
        if (role_id == 4) default_route = '/instalador';

        await pool.query(
            'INSERT INTO users (id, email, password, full_name, role_id, default_route) VALUES (?, ?, ?, ?, ?, ?)',
            [id, email, hashedPassword, full_name, role_id, default_route]
        );
        res.status(201).json({ id, email, full_name });
    } catch (err) {
        res.status(500).send(err.message);
    }
};

exports.updateRole = async (req, res) => {
    const { id } = req.params;
    const { role_id } = req.body;
    try {
        await pool.query('UPDATE users SET role_id = ? WHERE id = ?', [role_id, id]);
        res.json({ message: 'Role updated' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.toggleStatus = async (req, res) => {
    const { id } = req.params;
    const { is_active } = req.body;
    try {
        await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [is_active, id]);
        res.json({ message: 'Status updated' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.updateUser = async (req, res) => {
    const { id } = req.params;
    const { full_name, email, role_id, password } = req.body;

    try {
        let updates = [];
        let values = [];

        if (full_name) { updates.push('full_name = ?'); values.push(full_name); }
        if (email) { updates.push('email = ?'); values.push(email); }
        if (role_id) { updates.push('role_id = ?'); values.push(role_id); }

        // Handle password update if provided
        if (password && password.trim() !== '') {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            updates.push('password = ?');
            values.push(hashedPassword);
        }

        if (updates.length > 0) {
            values.push(id);
            await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
        }

        res.json({ message: 'User updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};
