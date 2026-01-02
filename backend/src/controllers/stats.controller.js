const { pool } = require('../config/db');

exports.getDashboardStats = async (req, res) => {
    try {
        // 1. Total Contracts
        const [totalRows] = await pool.query('SELECT COUNT(*) as count FROM contracts');
        const totalContracts = totalRows[0].count;

        // 2. Status Breakdown
        const [statusRows] = await pool.query(`
            SELECT c.estatus_id, e.name, COUNT(*) as count 
            FROM contracts c
            JOIN catalogs e ON c.estatus_id = e.id
            GROUP BY c.estatus_id, e.name
        `);

        // 3. Contracts pending today (Installations programmed for today not completed)
        // Assuming estatus_id 3 is 'Completado' and 4 is 'Cancelado'
        const today = new Date().toISOString().split('T')[0];
        console.log("DEBUG: Checking stats for date:", today);

        const [pendingToday] = await pool.query(`
            SELECT COUNT(*) as count 
            FROM contracts 
            WHERE DATE(fecha_programacion) = ? AND estatus_id NOT IN (3, 4)
        `, [today]);
        console.log("DEBUG: Pending today count:", pendingToday[0].count);

        // 4. Expired Contracts (Scheduled before today and not completed/cancelled)
        // 4. Expired Contracts (Scheduled before today and not completed/cancelled) WITH type='visita' (or generic?)
        // Let's keep expiredContracts as specific to visits if desired, OR total expired.
        // User asked specifically for "Llamadas Agendadas" separately.

        // 4a. Expired VISITS (Generic Expired) - Exclude calls to avoid double counting if we separate?
        // Let's leave expiredContracts generic for now or exclude 'llamada' if user wants them separated.
        // Given the request "AGREGAR... LLAMADAS... DE DIAS PASADOS", implies distinction.
        // Let's add specific Call stats.

        const [expiredContracts] = await pool.query(`
            SELECT COUNT(*) as count 
            FROM contracts 
            WHERE DATE(fecha_programacion) < ? AND estatus_id NOT IN (3, 4) AND type != 'llamada'
        `, [today]);

        // 5a. Scheduled Calls Today
        const [callsToday] = await pool.query(`
            SELECT COUNT(*) as count 
            FROM contracts 
            WHERE type = 'llamada' AND DATE(fecha_programacion) = ? AND estatus_id NOT IN (3, 4)
        `, [today]);

        // 5b. Scheduled Calls Overdue (Past Days)
        const [callsOverdue] = await pool.query(`
            SELECT COUNT(*) as count 
            FROM contracts 
            WHERE type = 'llamada' AND DATE(fecha_programacion) < ? AND estatus_id NOT IN (3, 4)
        `, [today]);

        // 5. Sales by Vendedor (Top 5)
        const [topSellers] = await pool.query(`
            SELECT v.name, COUNT(*) as count
            FROM contracts c
            JOIN catalogs v ON c.vendido_por_id = v.id
            GROUP BY v.name
            ORDER BY count DESC
            LIMIT 5
        `);

        // 6. Contracts pending Review (Contains 'Por Revisar')
        const [reviewRows] = await pool.query(`
            SELECT COUNT(*) as count
            FROM contracts c
            JOIN catalogs e ON c.estatus_id = e.id
            WHERE e.name LIKE '%Por Revisar%'
        `);
        const reviewPending = reviewRows[0].count;

        // 6. Recent Activity (Last 50 contracts to allow frontend filtering)
        const [recentContracts] = await pool.query(`
            SELECT c.id, c.nombre_completo, c.type, e.name as estatus, c.fecha_programacion, c.created_at, m.name as municipio_name,
                   i.full_name as instalador_name
            FROM contracts c
            LEFT JOIN catalogs e ON c.estatus_id = e.id
            LEFT JOIN catalogs m ON c.municipio_id = m.id
            LEFT JOIN users i ON c.instalador_prueba_id = i.id
            ORDER BY c.created_at DESC
            LIMIT 50
        `);
        console.log("DEBUG: Recent contracts count:", recentContracts.length);

        const responseData = {
            totalContracts,
            statusBreakdown: statusRows,
            pendingToday: pendingToday[0].count,
            expiredContracts: expiredContracts[0].count,
            scheduledCallsToday: callsToday[0].count,
            scheduledCallsOverdue: callsOverdue[0].count,
            reviewPending,
            topSellers,
            recentContracts
        };
        console.log("DEBUG: Sending Dashboard Stats:", JSON.stringify({
            pendingToday: responseData.pendingToday,
            callsToday: responseData.scheduledCallsToday,
            callsOverdue: responseData.scheduledCallsOverdue
        }));
        res.json(responseData);

    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
};

exports.getVendedorStats = async (req, res) => {
    const userId = req.user.id;
    try {
        const today = new Date();
        const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];

        // 1. Total Sales (All time)
        const [totalRows] = await pool.query('SELECT COUNT(*) as count FROM contracts WHERE vendido_por_id = ?', [userId]);

        // 2. Sales This Month
        const [monthRows] = await pool.query('SELECT COUNT(*) as count FROM contracts WHERE vendido_por_id = ? AND created_at >= ?', [userId, firstDayOfMonth]);

        // 3. Pending Installations (sold by me, not yet completed/cancelled)
        const [pendingRows] = await pool.query('SELECT COUNT(*) as count FROM contracts WHERE vendido_por_id = ? AND estatus_id NOT IN (3, 4)', [userId]);

        // 4. Total Commission
        const [commissionRows] = await pool.query('SELECT SUM(comision_venta) as total FROM contracts WHERE vendido_por_id = ? AND created_at >= ?', [userId, firstDayOfMonth]);

        res.json({
            totalSales: totalRows[0].count,
            salesThisMonth: monthRows[0].count,
            pendingInstallations: pendingRows[0].count,
            monthCommission: commissionRows[0].total || 0
        });

    } catch (error) {
        console.error("Error fetching vendor stats:", error);
        res.status(500).send('Server Error');
    }
};
