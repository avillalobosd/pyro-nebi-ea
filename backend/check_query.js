const { pool } = require('./src/config/db');

async function testQuery() {
    try {
        const [recentContracts] = await pool.query(`
            SELECT c.id, c.nombre_completo, e.name as estatus, c.fecha_programacion, c.created_at, m.name as municipio_name,
                   i.name as instalador_name
            FROM contracts c
            LEFT JOIN catalogs e ON c.estatus_id = e.id
            LEFT JOIN catalogs m ON c.municipio_id = m.id
            LEFT JOIN users i ON c.instalador_prueba_id = i.id
            ORDER BY c.created_at DESC
            LIMIT 50
        `);
        console.log("Contracts Found:", recentContracts.length);
        if (recentContracts.length > 0) {
            console.log("First row instalador:", recentContracts[0].instalador_name);
        }
    } catch (error) {
        console.error("SQL Error:", error);
    }
    process.exit();
}

testQuery();
