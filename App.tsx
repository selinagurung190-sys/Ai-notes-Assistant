import React, { useState, useEffect } from 'react';
import useLocalStorage from './hooks/useLocalStorage';
import { User } from './types';
import Auth from './components/Auth';
import LockScreen from './components/LockScreen';
import DiaryApp from './components/DiaryApp';

const App = () => {
    const [users, setUsers] = useLocalStorage<Record<string, User>>('diary-users', {});
    const [currentUser, setCurrentUser] = useLocalStorage<string | null>('diary-currentUser', null);
    const [isLocked, setIsLocked] = useState<boolean>(!!currentUser);

    const handleSignUp = (user: User): boolean => {
        if (users[user.username]) {
            return false; // User already exists
        }
        setUsers(prev => ({ ...prev, [user.username]: user }));
        setCurrentUser(user.username);
        setIsLocked(false);
        return true;
    };

    const handleLogin = (user: User): boolean => {
        const existingUser = users[user.username];
        if (existingUser && existingUser.password === user.password) {
            setCurrentUser(user.username);
            setIsLocked(false);
            return true;
        }
        return false;
    };

    const handleUnlock = (password: string): boolean => {
        if (!currentUser) return false;
        const user = users[currentUser];
        if (user && user.password === password) {
            setIsLocked(false);
            return true;
        }
        return false;
    };

    const handleLock = () => {
        setIsLocked(true);
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setIsLocked(true); // Should not matter, as currentUser is null
    };

    if (!currentUser) {
        return <Auth onLogin={handleLogin} onSignUp={handleSignUp} />;
    }

    if (isLocked) {
        return <LockScreen username={currentUser} onUnlock={handleUnlock} onLogout={handleLogout} />;
    }

    const userDetails = users[currentUser];

    if (!userDetails) {
        // This case handles data inconsistency, e.g., currentUser exists but user was deleted
        handleLogout(); 
        return <Auth onLogin={handleLogin} onSignUp={handleSignUp} />;
    }

    return <DiaryApp currentUser={userDetails} onLock={handleLock} />;
};

export default App;