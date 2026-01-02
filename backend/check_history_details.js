const { pool } = require('./src/config/db');

async function check() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM contracts LIKE 'history_details'");
        console.log(rows);
    } catch (e) { console.error(e); }
    finally { pool.end(); }
}
check();
