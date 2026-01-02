const { pool } = require('./src/config/db');

async function checkData() {
    try {
        console.log("--- Catalogs (Estatus) ---");
        const [statuses] = await pool.query("SELECT * FROM catalogs WHERE type = 'estatus_contrato'");
        console.table(statuses);

        console.log("\n--- Contracts (Recent 10) ---");
        const [contracts] = await pool.query("SELECT id, nombre_completo, estatus_id, fecha_programacion, created_at FROM contracts ORDER BY created_at DESC LIMIT 10");
        console.table(contracts);

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkData();
