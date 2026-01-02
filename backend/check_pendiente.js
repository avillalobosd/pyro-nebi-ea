const { pool } = require('./src/config/db');

async function list() {
    try {
        const [rows] = await pool.query("SELECT * FROM catalogs WHERE name = 'Pendiente'");
        console.log(rows);
    } catch (e) { console.error(e); }
    finally { pool.end(); }
}
list();
