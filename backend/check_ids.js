const { pool } = require('./src/config/db');

async function check() {
    try {
        const [contracts] = await pool.query("SHOW COLUMNS FROM contracts WHERE Field = 'id'");
        const [users] = await pool.query("SHOW COLUMNS FROM users WHERE Field = 'id'");
        console.log("Contracts ID:", contracts);
        console.log("Users ID:", users);
    } catch (e) { console.error(e); }
    finally { pool.end(); }
}
check();
