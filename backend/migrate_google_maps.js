const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const runMigration = async () => {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Connected to database.');

        const sql = fs.readFileSync(path.join(__dirname, 'database', 'add_google_maps_fields.sql'), 'utf8');
        console.log('Executing migration:', sql);

        await connection.query(sql);
        console.log('Migration executed successfully.');

        await connection.end();
    } catch (error) {
        console.error('Error executing migration:', error);
        process.exit(1);
    }
};

runMigration();
