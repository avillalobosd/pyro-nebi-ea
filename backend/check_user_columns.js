const { pool } = require('./src/config/db');

async function checkUserColumns() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM users");
        console.table(rows);
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkUserColumns();
