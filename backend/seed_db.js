const fs = require('fs');
const path = require('path');
const { pool, testConnection } = require('./src/config/db');

const seedDb = async () => {
    const isConnected = await testConnection();
    if (!isConnected) {
        process.exit(1);
    }

    try {
        const sqlPath = path.join(__dirname, 'database', 'init.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Split by semicolon to get individual statements, but need to be careful with semicolons in stored procs or strings.
        // For this simple schema, splitting by simple semicolon should be okay if we ignore empty lines.
        // Actually, mysql2 supports multiple statements if configured, but let's query one by one or enable multiple statements.
        // To enable multiple statements in mysql2, we need multipleStatements: true in connection config.
        // But my db.js doesn't have that. Let's just create a new connection here with that flag?
        // Or better, just split manually for safety.

        const statements = sql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        for (const statement of statements) {
            await pool.query(statement);
            console.log('Executed statement.');
        }

        console.log('✅ Database seeded successfully!');

    } catch (err) {
        console.error('❌ Error seeding DB:', err);
    } finally {
        pool.end();
    }
};

seedDb();
