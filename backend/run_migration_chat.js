const mysql = require('mysql2/promise');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'gas_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function migrate() {
    try {
        const sql = fs.readFileSync(path.join(__dirname, 'database', 'add_chat_group_image.sql'), 'utf8');
        console.log('Executing migration...');
        await pool.query(sql);
        console.log('Migration successful: Added image_url to chat_groups');
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log('Column already exists, skipping.');
        } else {
            console.error('Migration failed:', error);
        }
    } finally {
        await pool.end();
    }
}

migrate();
