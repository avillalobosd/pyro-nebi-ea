const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true // Enable multiple statements for migrations
});

const promisePool = pool.promise();

// Test connection function
const testConnection = async () => {
    try {
        const connection = await promisePool.getConnection();
        console.log('✅ Connected to MySQL database successfully!');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Error connecting to database:', error.message);
        return false;
    }
};

module.exports = {
    pool: promisePool,
    testConnection
};
