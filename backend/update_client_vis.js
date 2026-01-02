const { pool } = require('./src/config/db');

const run = async () => {
    try {
        console.log('Updating Client fields to be visible in call...');

        // Find section ID for 'Datos del Cliente'
        const [sections] = await pool.query("SELECT id FROM form_sections WHERE name LIKE '%Cliente%'");
        if (sections.length === 0) {
            console.log('No client section found.');
            return;
        }

        const sectionId = sections[0].id;

        const [result] = await pool.query(
            "UPDATE form_fields SET show_in_call = TRUE WHERE section_id = ?",
            [sectionId]
        );

        console.log(`Updated ${result.changedRows} client fields.`);

    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
};

run();
