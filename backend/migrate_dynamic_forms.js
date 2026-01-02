const { pool } = require('./src/config/db');

const migrate = async () => {
    try {
        console.log('Starting migration for Dynamic Forms...');

        // 1. Create form_sections table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS form_sections (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                ordering INT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Created table: form_sections');

        // 2. Create form_fields table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS form_fields (
                id INT AUTO_INCREMENT PRIMARY KEY,
                section_id INT NOT NULL,
                label VARCHAR(255) NOT NULL,
                name VARCHAR(255) NOT NULL UNIQUE,
                type ENUM('text', 'number', 'date', 'time', 'select', 'textarea', 'email', 'tel') NOT NULL,
                required BOOLEAN DEFAULT FALSE,
                is_active BOOLEAN DEFAULT TRUE,
                ordering INT DEFAULT 0,
                catalog_type_id INT DEFAULT NULL,
                is_system BOOLEAN DEFAULT FALSE,
                FOREIGN KEY (section_id) REFERENCES form_sections(id) ON DELETE CASCADE,
                FOREIGN KEY (catalog_type_id) REFERENCES catalog_types(id)
            )
        `);
        console.log('✅ Created table: form_fields');

        // 3. Add extra_data to contracts if not exists
        const [columns] = await pool.query("SHOW COLUMNS FROM contracts LIKE 'extra_data'");
        if (columns.length === 0) {
            await pool.query("ALTER TABLE contracts ADD COLUMN extra_data JSON DEFAULT NULL");
            console.log('✅ Added column: extra_data to contracts');
        } else {
            console.log('ℹ️ Column extra_data already exists');
        }

        // 4. Seed Status for existing fields (Migration of current hardcoded structure)
        // Check if we need to seed initial structure
        const [existingSections] = await pool.query("SELECT COUNT(*) as count FROM form_sections");
        if (existingSections[0].count === 0) {
            console.log('Seeding initial structure...');

            // Section 1
            const [sect1] = await pool.query("INSERT INTO form_sections (name, ordering) VALUES ('Datos del Cliente', 1)");
            const s1Id = sect1.insertId;

            const fieldsS1 = [
                { label: 'Nombre Completo', name: 'nombre_completo', type: 'text', required: true, is_system: true },
                { label: 'No. Cliente', name: 'no_cliente', type: 'number', required: false, is_system: true },
                { label: 'Calle', name: 'calle', type: 'text', required: false, is_system: true },
                { label: 'Número / Portal', name: 'numero_portal', type: 'text', required: false, is_system: true },
                { label: 'Colonia', name: 'colonia', type: 'text', required: false, is_system: true },
                { label: 'Municipio', name: 'municipio_id', type: 'select', required: false, is_system: true, catalog_type_id: 2 },
                { label: 'Teléfono Fijo', name: 'telefono', type: 'tel', required: false, is_system: true },
                { label: 'Celular', name: 'celular', type: 'tel', required: false, is_system: true },
                { label: 'Email', name: 'correo_electronico', type: 'email', required: false, is_system: true },
            ];

            let order = 1;
            for (const f of fieldsS1) {
                await pool.query("INSERT INTO form_fields (section_id, label, name, type, required, is_system, ordering, catalog_type_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    [s1Id, f.label, f.name, f.type, f.required, f.is_system, order++, f.catalog_type_id || null]);
            }

            // Section 2
            const [sect2] = await pool.query("INSERT INTO form_sections (name, ordering) VALUES ('Datos del Contrato', 2)");
            const s2Id = sect2.insertId;

            const fieldsS2 = [
                { label: 'Estatus', name: 'estatus_id', type: 'select', required: true, is_system: true, catalog_type_id: 1 },
                { label: 'Campaña', name: 'campana_id', type: 'select', required: false, is_system: true, catalog_type_id: 3 },
                { label: 'Vendedor', name: 'vendido_por_id', type: 'select', required: false, is_system: true, catalog_type_id: 4 }, // Assuming 4 for Vendedores
                { label: 'Fecha Contrato', name: 'fecha_contrato', type: 'date', required: false, is_system: true },
                { label: 'Folio Solicitud', name: 'folio_solicitud_contrato', type: 'text', required: false, is_system: true },
                { label: 'Número AT', name: 'num_at', type: 'text', required: false, is_system: true },
            ];

            order = 1;
            for (const f of fieldsS2) {
                await pool.query("INSERT INTO form_fields (section_id, label, name, type, required, is_system, ordering, catalog_type_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    [s2Id, f.label, f.name, f.type, f.required, f.is_system, order++, f.catalog_type_id || null]);
            }

            // Section 3
            const [sect3] = await pool.query("INSERT INTO form_sections (name, ordering) VALUES ('Instalación', 3)");
            const s3Id = sect3.insertId;

            const fieldsS3 = [
                // Testing specific field for installer
                // Note: we don't have catalog_type for Roles/Users yet in this basic schema, but we can handle it in logic or add a "special" catalog type. 
                // For now, let's treat instalador_prueba_id as system select but no catalog_type FK constraint (or null).
                { label: 'Asignar Instalador', name: 'instalador_prueba_id', type: 'select', required: false, is_system: true },
                { label: 'Fecha Programación', name: 'fecha_programacion', type: 'date', required: false, is_system: true },
                { label: 'Hora Programación', name: 'hora_programacion', type: 'time', required: false, is_system: true },
                { label: 'Comentarios Instalación', name: 'comentarios_instalacion', type: 'textarea', required: false, is_system: true },
            ];

            order = 1;
            for (const f of fieldsS3) {
                await pool.query("INSERT INTO form_fields (section_id, label, name, type, required, is_system, ordering, catalog_type_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    [s3Id, f.label, f.name, f.type, f.required, f.is_system, order++, f.catalog_type_id || null]);
            }
            console.log('✅ Seeded initial metadata');
        }

        console.log('Migration completed successfully.');
        process.exit(0);

    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

migrate();
