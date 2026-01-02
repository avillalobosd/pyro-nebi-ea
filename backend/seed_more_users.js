const { pool } = require('./src/config/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const seedUsers = async () => {
    const users = [
        {
            email: 'capturista@gasnatural.com',
            password: 'user123',
            full_name: 'Ana Capturista',
            role_id: 2,
            default_route: '/capturista'
        },
        {
            email: 'vendedor@gasnatural.com',
            password: 'user123',
            full_name: 'Carlos Vendedor',
            role_id: 3,
            default_route: '/vendedor'
        },
        {
            email: 'instalador@gasnatural.com',
            password: 'user123',
            full_name: 'Juan Instalador',
            role_id: 4,
            default_route: '/instalador'
        }
    ];

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('user123', salt); // Same password for all dev users

        for (const user of users) {
            const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [user.email]);
            if (existing.length === 0) {
                await pool.query(
                    'INSERT INTO users (id, email, password, full_name, role_id, default_route) VALUES (?, ?, ?, ?, ?, ?)',
                    [uuidv4(), user.email, hashedPassword, user.full_name, user.role_id, user.default_route]
                );
                console.log(`Created user: ${user.email}`);
            } else {
                console.log(`User already exists: ${user.email}`);
            }
        }

        console.log('✅ All test users seeded.');
        process.exit(0);

    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedUsers();
