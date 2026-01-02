const { pool } = require('./src/config/db');

async function check() {
    try {
        const [rows] = await pool.query("SHOW COLUMNS FROM contracts WHERE Field IN ('fecha_programacion', 'hora_programacion')");
        console.log(rows);
    } catch (e) { console.error(e); }
    finally { pool.end(); }
}
check();
