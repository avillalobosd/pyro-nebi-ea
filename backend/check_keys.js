const { pool } = require('./src/config/db');

async function checkKeys() {
    try {
        const [rows] = await pool.query("SELECT * FROM contracts LIMIT 1");
        if (rows.length > 0) {
            console.log(Object.keys(rows[0]));
        } else {
            console.log("No contracts found to check keys.");
            const [columns] = await pool.query("SHOW COLUMNS FROM contracts");
            console.log(columns.map(c => c.Field));
        }
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkKeys();
