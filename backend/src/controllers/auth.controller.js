const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');

const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, role_id: user.role_id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
    );
};

const getDefaultRoute = (roleId) => {
    switch (roleId) {
        case 1: return '/admin';
        case 2: return '/capturista';
        case 3: return '/vendedor';
        case 4: return '/instalador';
        default: return '/dashboard';
    }
};

exports.register = async (req, res) => {
    const { email, password, full_name, role_id } = req.body;

    try {
        let user = await User.findByEmail(email);
        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const id = uuidv4();
        const default_route = getDefaultRoute(role_id || 2); // Default to Capturista if not specified? Or maybe minimal.

        const newUser = {
            id,
            email,
            password: hashedPassword,
            full_name,
            role_id: role_id || 2, // Default to Capturista
            default_route
        };

        await User.create(newUser);

        const token = generateToken(newUser);

        res.status(201).json({ token, user: { id, email, full_name, role_id: newUser.role_id, default_route } });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(400).json({ message: 'Invalid Credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid Credentials' });
        }

        if (!user.is_active) {
            return res.status(403).json({ message: 'El usuario ha sido desactivado, comunicarse con el administrador del sistema' });
        }

        const token = generateToken(user);

        res.json({ token, user: { id: user.id, email: user.email, full_name: user.full_name, role_id: user.role_id, default_route: user.default_route } });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};
