const { pool } = require('./src/config/db');

async function list() {
    try {
        const [rows] = await pool.query("SELECT * FROM catalogs WHERE catalog_type_id = 1"); // Assuming 1 is Status type
        console.log(rows);
    } catch (e) { console.error(e); }
    finally { pool.end(); }
}
list();
