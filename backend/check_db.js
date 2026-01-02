const { pool, testConnection } = require('./src/config/db');

const checkDb = async () => {
    const isConnected = await testConnection();
    if (!isConnected) {
        console.error('Cannot connect to DB, exiting.');
        process.exit(1);
    }

    try {
        const [rows] = await pool.query('SHOW TABLES');
        console.log('Existing Tables:', rows);

        // Count contracts if table exists
        const tableExist = rows.find(r => Object.values(r)[0] === 'contracts');
        if (tableExist) {
            const [count] = await pool.query('SELECT COUNT(*) as count FROM contracts');
            console.log('Contracts count:', count[0].count);
        } else {
            console.log('Contracts table does not exist.');
        }

    } catch (err) {
        console.error('Error querying DB:', err);
    } finally {
        pool.end();
    }
};

checkDb();
