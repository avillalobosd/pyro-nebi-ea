const { pool } = require('./src/config/db');

async function checkStatuses() {
    try {
        const [rows] = await pool.query("SELECT * FROM catalogs WHERE catalog_type_id = 1");
        console.table(rows);
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkStatuses();
