const { pool } = require('./src/config/db');

async function checkColumns() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM contracts");
        console.table(rows);
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkColumns();
