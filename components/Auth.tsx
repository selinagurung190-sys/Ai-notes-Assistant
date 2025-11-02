import React, { useState } from 'react';
import { User } from '../types';
import { SparklesIcon, UserIcon, KeyIcon } from './icons';

interface AuthProps {
    onLogin: (user: User) => boolean;
    onSignUp: (user: User) => boolean;
}

const Auth: React.FC<AuthProps> = ({ onLogin, onSignUp }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!username || !password) {
            setError('Please enter a username and password.');
            return;
        }
        setError('');
        let success = false;
        if (isLogin) {
            success = onLogin({ username, password });
            if (!success) setError('Invalid username or password.');
        } else {
            success = onSignUp({ username, password });
            if (!success) setError('Username already exists.');
        }
    };

    return (
        <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-primary-100 to-slate-100 dark:from-primary-950 dark:to-slate-900">
            <div className="w-full max-w-md p-8 space-y-8 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl">
                <div className="text-center">
                    <SparklesIcon className="w-12 h-12 text-primary-500 mx-auto" />
                    <h1 className="mt-4 text-3xl font-bold font-serif text-slate-800 dark:text-slate-100">
                        {isLogin ? 'Welcome Back' : 'Create Your Diary'}
                    </h1>
                    <p className="mt-2 text-slate-600 dark:text-slate-400">
                        Your secure and intelligent personal space.
                    </p>
                </div>
                <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 bg-slate-100 dark:bg-slate-900 border-2 border-transparent rounded-lg focus:outline-none focus:border-primary-500 text-slate-800 dark:text-slate-200"
                        />
                    </div>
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
                    {error && <p className="text-sm text-red-500 text-center">{error}</p>}
                    <button
                        type="submit"
                        className="w-full px-4 py-3 font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-4 focus:ring-primary-300 dark:focus:ring-primary-800 transition-all"
                    >
                        {isLogin ? 'Log In' : 'Sign Up'}
                    </button>
                </form>
                <p className="text-sm text-center text-slate-500 dark:text-slate-400">
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}
                    <button onClick={() => { setIsLogin(!isLogin); setError(''); }} className="font-semibold text-primary-600 hover:text-primary-500 ml-1">
                        {isLogin ? 'Sign Up' : 'Log In'}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default Auth;