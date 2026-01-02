const { pool } = require('./src/config/db');

const migrate = async () => {
    try {
        console.log('Starting Chat System Migration...');

        // 1. chat_groups
        await pool.query(`
            CREATE TABLE IF NOT EXISTS chat_groups (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100),
                type ENUM('individual', 'group', 'broadcast') DEFAULT 'individual',
                created_by VARCHAR(36),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (created_by) REFERENCES users(id)
            );
        `);
        console.log('✅ Created table: chat_groups');

        // 2. chat_members
        await pool.query(`
            CREATE TABLE IF NOT EXISTS chat_members (
                id INT PRIMARY KEY AUTO_INCREMENT,
                group_id INT NOT NULL,
                user_id VARCHAR(36) NOT NULL,
                joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
        `);
        console.log('✅ Created table: chat_members');

        // 3. messages
        await pool.query(`
            CREATE TABLE IF NOT EXISTS messages (
                id INT PRIMARY KEY AUTO_INCREMENT,
                group_id INT NOT NULL,
                sender_id VARCHAR(36) NOT NULL,
                content TEXT,
                file_url VARCHAR(255),
                file_type VARCHAR(50), -- 'image', 'document', 'audio'
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
                FOREIGN KEY (sender_id) REFERENCES users(id)
            );
        `);
        console.log('✅ Created table: messages');

        console.log('Migration completed successfully.');
        process.exit(0);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
};

migrate();
