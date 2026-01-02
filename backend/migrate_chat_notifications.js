const { pool } = require('./src/config/db');

const migrate = async () => {
    try {
        console.log('Starting Chat Notifications Migration...');

        // Add last_read_at to chat_members if it doesn't exist
        // MySQL doesn't have IF NOT EXISTS for columns in ALTER TABLE easily in one line without procedure,
        // so we'll just try it and catch error or check first.
        // Simplest for this script: connect and check.

        const [columns] = await pool.query(`
            SHOW COLUMNS FROM chat_members LIKE 'last_read_at'
        `);

        if (columns.length === 0) {
            await pool.query(`
                ALTER TABLE chat_members
                ADD COLUMN last_read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            `);
            console.log('✅ Added column: last_read_at to chat_members');
        } else {
            console.log('ℹ️ Column last_read_at already exists');
        }

        console.log('Migration completed successfully.');
        process.exit(0);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
};

migrate();
