import { useEffect, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { useLocation } from 'react-router-dom';

export default function NotificationListener() {
    const { socket } = useChat();
    const { user } = useAuth();
    const location = useLocation();

    // Use a ref to prevent stale closures if effects run
    // But socket.on listener should be stable.

    useEffect(() => {
        if (!socket || !user) return;

        const handleMessage = (message: any) => {
            console.log("Global Listener Received Message:", message);
            // Don't notify if message is from self (loose equality for string/number safety)
            if (message.sender_id == user.id) {
                console.log("Ignored message from self");
                return;
            }

            console.log("Displaying toast for message:", message.id);
            toast.message(message.sender_name, {
                description: message.content || (message.file_url ? 'Sent a file' : 'New message'),
                action: {
                    label: 'Ver',
                    onClick: () => {
                        window.location.href = '/chat';
                    }
                }
            });

            // Audio feedback for debugging
            // const audio = new Audio('/notification.mp3'); 
            // audio.play().catch(e => console.log(e));
        };

        socket.on('receive_message', handleMessage);

        return () => {
            socket.off('receive_message', handleMessage);
        };
    }, [socket, user]);

    return null;
}
