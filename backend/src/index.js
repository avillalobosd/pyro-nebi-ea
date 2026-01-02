const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { testConnection } = require('./config/db');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const catalogsRoutes = require('./routes/catalogs.routes');
const contractsRoutes = require('./routes/contracts.routes');
const crmRoutes = require('./routes/crm.routes');
const formsRoutes = require('./routes/form.routes');

dotenv.config();

const http = require('http');
const { initSocket } = require('./socket');
const chatRoutes = require('./routes/chat.routes');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Initialize Socket.io
initSocket(server);

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/catalogs', catalogsRoutes);
app.use('/api/contracts', contractsRoutes);
app.use('/api/crm', crmRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/stats', require('./routes/stats.routes'));
app.use('/api/chat', chatRoutes);
app.use('/api/evidence', require('./routes/evidence.routes'));
app.use('/api/calls', require('./routes/calls.routes'));

// Basic Route
app.get('/', (req, res) => {
    res.send('Gas Installation API is running');
});

// Start Server
const startServer = async () => {
    await testConnection();

    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();
