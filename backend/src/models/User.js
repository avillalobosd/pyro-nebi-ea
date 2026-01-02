const { pool } = require('../config/db');

const User = {
    findByEmail: async (email) => {
        const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    },

    findById: async (id) => {
        const [rows] = await pool.query('SELECT id, email, full_name, role_id, is_active, default_route FROM users WHERE id = ?', [id]);
        return rows[0];
    },

    create: async (userData) => {
        const { id, email, password, full_name, role_id, default_route } = userData;
        await pool.query(
            'INSERT INTO users (id, email, password, full_name, role_id, default_route) VALUES (?, ?, ?, ?, ?, ?)',
            [id, email, password, full_name, role_id, default_route]
        );
        return { id, email, full_name, role_id };
    },

    findAll: async () => {
        const [rows] = await pool.query(
            `SELECT u.id, u.email, u.full_name, u.role_id, r.name as role_name, u.is_active, u.created_at 
           FROM users u 
           LEFT JOIN roles r ON u.role_id = r.id`
        );
        return rows;
    }
};

module.exports = User;
