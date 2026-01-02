import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function InstaladorDashboard() {
    const navigate = useNavigate();

    useEffect(() => {
        navigate('/instalador/calendario');
    }, [navigate]);

    return null;
}
