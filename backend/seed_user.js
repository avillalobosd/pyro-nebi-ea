const { pool } = require('./src/config/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const seedAdmin = async () => {
    try {
        const email = 'admin@gasnatural.com';
        const password = 'admin';
        const full_name = 'Admin Sistema';
        const role_id = 1;

        // Check if exists
        const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            console.log('Admin user already exists');
            process.exit(0);
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const id = uuidv4();
        const default_route = '/admin';

        await pool.query(
            'INSERT INTO users (id, email, password, full_name, role_id, default_route) VALUES (?, ?, ?, ?, ?, ?)',
            [id, email, hashedPassword, full_name, role_id, default_route]
        );

        console.log(`✅ Admin user created: ${email} / ${password}`);
        process.exit(0);

    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedAdmin();
