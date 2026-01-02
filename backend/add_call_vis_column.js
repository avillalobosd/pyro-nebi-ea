const { pool } = require('./src/config/db');

const runMigration = async () => {
    try {
        console.log('Adding show_in_call column to form_fields...');

        // Add column if not exists (MySQL doesn't support IF NOT EXISTS for columns in simple ALTER, so we try-catch or check)
        try {
            await pool.query("ALTER TABLE form_fields ADD COLUMN show_in_call BOOLEAN DEFAULT FALSE");
            console.log('Column show_in_call added.');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log('Column show_in_call already exists.');
            } else {
                throw e;
            }
        }

        // Update default fields
        console.log('Updating default fields for call view...');
        const defaultFields = ['fecha_programacion', 'hora_programacion', 'comentarios_instalacion'];
        const placeholders = defaultFields.map(() => '?').join(',');

        const [result] = await pool.query(
            `UPDATE form_fields SET show_in_call = TRUE WHERE name IN (${placeholders})`,
            defaultFields
        );

        console.log(`Updated ${result.changedRows} fields to be visible in call.`);

    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        pool.end();
    }
};

runMigration();
