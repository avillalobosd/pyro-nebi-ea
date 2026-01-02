const { pool } = require('./src/config/db');

async function check() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM contracts LIKE '%user%'");
        const [rows2] = await pool.query("SHOW COLUMNS FROM contracts LIKE '%created%'");
        console.log("User columns:", rows);
        console.log("Created columns:", rows2);
    } catch (e) { console.error(e); }
    finally { pool.end(); }
}
check();
