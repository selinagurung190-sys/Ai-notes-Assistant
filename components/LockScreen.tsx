import React, { useState } from 'react';
import { ArrowRightOnRectangleIcon, KeyIcon, LockClosedIcon } from './icons';

interface LockScreenProps {
    username: string;
    onUnlock: (password: string) => boolean;
    onLogout: () => void;
}

const LockScreen: React.FC<LockScreenProps> = ({ username, onUnlock, onLogout }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!onUnlock(password)) {
            setError('Incorrect password. Please try again.');
            setPassword('');
        }
    };

    return (
        <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-primary-100 to-slate-100 dark:from-primary-950 dark:to-slate-900">
            <div className="w-full max-w-sm p-8 text-center bg-white dark:bg-slate-800 rounded-2xl shadow-2xl">
                <LockClosedIcon className="w-12 h-12 text-primary-500 mx-auto" />
                <h1 className="mt-4 text-2xl font-bold font-serif text-slate-800 dark:text-slate-100">
                    Welcome back, {username}
                </h1>
                <p className="mt-2 text-slate-600 dark:text-slate-400">
                    Your diary is locked.
                </p>
                <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
                     <div className="relative">
                        <KeyIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 bg-slate-100 dark:bg-slate-900 border-2 border-transparent rounded-lg focus:outline-none focus:border-primary-500 text-slate-800 dark:text-slate-200"
                        />
                    </div>
                    {error && <p className="text-sm text-red-500">{error}</p>}
                    <button
                        type="submit"
                        className="w-full px-4 py-3 font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-4 focus:ring-primary-300 dark:focus:ring-primary-800 transition-all"
                    >
                        Unlock
                    </button>
                </form>
                 <button onClick={onLogout} className="mt-6 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 flex items-center gap-1 mx-auto">
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    <span>Not {username}? Log out</span>
                </button>
            </div>
        </div>
    );
};

export default LockScreen;