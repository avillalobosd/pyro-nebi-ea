import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface ChatContextType {
    socket: Socket | null;
    isConnected: boolean;
    unreadCount: number;
    refreshUnreadCount: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Use useCallback to ensure stability
    // Use useCallback to ensure stability
    // REMOVED socket dependency from here to avoid cycle
    const refreshUnreadCount = useCallback(async () => {
        if (!user) return;
        try {
            const res = await fetch(`http://192.168.1.9:3001/api/chat/groups?user_id=${user.id}`);
            const groups = await res.json();
            const total = groups.reduce((acc: number, g: any) => acc + (g.unread_count || 0), 0);
            setUnreadCount(total);
            return groups; // Return for use in other effects
        } catch (e) {
            console.error("Error refreshing unread count", e);
            return [];
        }
    }, [user]);

    // Effect for Socket CONNECTION only (depends largely on user)
    useEffect(() => {
        if (!user) return;

        console.log("Initializing socket connection...");
        const serverUrl = 'http://192.168.1.9:3001';
        const newSocket = io(serverUrl, {
            query: { userId: user.id }
        });

        newSocket.on('connect', () => {
            console.log('Socket connected');
            setIsConnected(true);
        });

        newSocket.on('disconnect', () => {
            console.log('Socket disconnected');
            setIsConnected(false);
        });

        newSocket.on('receive_message', (msg: any) => {
            if (msg.sender_id !== user.id) {
                setTimeout(() => {
                    refreshUnreadCount();
                }, 500);
            }
        });

        setSocket(newSocket);

        return () => {
            newSocket.disconnect();
        };
    }, [user]); // Removed refreshUnreadCount dependency

    // Separate Effect for joining rooms (Delegated to backend now)
    useEffect(() => {
        if (socket && isConnected && user) {
            console.log("Registering user/socket for global listening...");
            socket.emit('register_user', user.id);

            // Still refresh count just to be sure
            refreshUnreadCount();
        }
    }, [socket, isConnected, user, refreshUnreadCount]);

    return (
        <ChatContext.Provider value={{ socket, isConnected, unreadCount, refreshUnreadCount }}>
            {children}
        </ChatContext.Provider>
    );
};

export const useChat = () => {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
};
