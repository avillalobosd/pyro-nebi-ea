import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Layout from './Layout';

const ProtectedRoute = () => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) return <div>Loading...</div>; // Replace with a nice spinner

    return isAuthenticated ? (
        <Layout />
    ) : (
        <Navigate to="/login" replace />
    );
};

export default ProtectedRoute;
