import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Note, Mood, AiFeatures, ChatMessage, User } from '../types';
import useLocalStorage from '../hooks/useLocalStorage';
import * as geminiService from '../services/geminiService';
import { PlusIcon, TrashIcon, EditIcon, SparklesIcon, MicIcon, ImageIcon, ChatBubbleIcon, SunIcon, MoonIcon, LockClosedIcon } from './icons';
import Spinner from './Spinner';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) {
    recognition.continuous = true;
    recognition.interimResults = true;
}

const moodConfig: Record<Mood, { color: string; emoji: string }> = {
    [Mood.Positive]: { color: 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200', emoji: '😊' },
    [Mood.Reflective]: { color: 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200', emoji: '🤔' },
    [Mood.Stressed]: { color: 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200', emoji: '😫' },
    [Mood.Neutral]: { color: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200', emoji: '😐' },
    [Mood.Creative]: { color: 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200', emoji: '🎨' },
    [Mood.Productive]: { color: 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200', emoji: '🚀' },
    [Mood.Unknown]: { color: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200', emoji: '📝' },
};

const ThemeToggle: React.FC<{ theme: string; toggleTheme: () => void }> = ({ theme, toggleTheme }) => (
    <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
        {theme === 'dark' ? <SunIcon className="w-5 h-5 text-slate-200" /> : <MoonIcon className="w-5 h-5 text-slate-700" />}
    </button>
);

const NoteCard: React.FC<{ note: Note; onSelect: () => void; onDelete: () => void; selected: boolean }> = ({ note, onSelect, onDelete, selected }) => (
    <div
        onClick={onSelect}
        className={`p-4 rounded-lg cursor-pointer border-2 transition-all duration-200 ${selected ? 'bg-primary-100 dark:bg-primary-900 border-primary-500' : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-transparent'}`}
    >
        <div className="flex justify-between items-start">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 pr-2 truncate">{note.title || 'Untitled Note'}</h3>
            <button
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="p-1 rounded-full text-slate-500 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900 dark:hover:text-red-400"
            >
                <TrashIcon />
            </button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{note.content}</p>
        <div className="text-xs text-slate-400 dark:text-slate-500 mt-3">{new Date(note.updatedAt).toLocaleString()}</div>
    </div>
);

const NoteEditor: React.FC<{
    note: Note | null;
    onSave: (note: Note) => void;
    onClose: () => void;
}> = ({ note, onSave, onClose }) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isLoading, setIsLoading] = useState<{ image: boolean }>({ image: false });
    const imageInputRef = useRef<HTMLInputElement>(null);
    const contentRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (note) {
            setTitle(note.title);
            setContent(note.content);
        } else {
            setTitle('');
            setContent('');
        }
    }, [note]);
    
    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setContent(e.target.value);
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        debounceTimeout.current = setTimeout(() => {
            handleSave();
        }, 1500);
    };

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setTitle(e.target.value);
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        debounceTimeout.current = setTimeout(() => {
            handleSave();
        }, 1500);
    };

    const handleSave = () => {
        if (!note) return;
        const updatedNote: Note = {
            ...note,
            title,
            content,
            updatedAt: Date.now(),
        };
        onSave(updatedNote);
    };

    const handleVoiceInput = () => {
        if (!recognition) {
            alert("Speech recognition is not supported in your browser.");
            return;
        }

        if (isListening) {
            recognition.stop();
            setIsListening(false);
        } else {
            recognition.start();
            setIsListening(true);
            recognition.onresult = (event: any) => {
                let interimTranscript = '';
                let finalTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
                const currentContent = contentRef.current?.value || '';
                const selectionStart = contentRef.current?.selectionStart || currentContent.length;
                const newContent = currentContent.slice(0, selectionStart) + finalTranscript + currentContent.slice(selectionStart);
                setContent(newContent);
            };
            recognition.onend = () => setIsListening(false);
        }
    };
    
    const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsLoading({ ...isLoading, image: true });
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = async () => {
            const base64String = (reader.result as string).split(',')[1];
            const text = await geminiService.getTextFromImage(base64String, file.type);
            setContent(prev => `${prev}\n\n--- OCR Result ---\n${text}`);
            setIsLoading({ ...isLoading, image: false });
        };
        reader.onerror = () => {
            setIsLoading({ ...isLoading, image: false });
            console.error("Error reading file");
        };
    };

    if (!note) return null;

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-800 rounded-lg shadow-lg">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                <input
                    type="text"
                    value={title}
                    onChange={handleTitleChange}
                    placeholder="Note Title"
                    className="w-full bg-transparent text-2xl font-bold text-slate-800 dark:text-slate-100 focus:outline-none"
                />
            </div>
            <textarea
                ref={contentRef}
                value={content}
                onChange={handleContentChange}
                placeholder="Start writing..."
                className="flex-grow p-4 w-full bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none resize-none text-lg leading-relaxed"
            />
            <div className="p-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <button onClick={handleVoiceInput} className={`p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${isListening ? 'text-red-500' : 'text-slate-600 dark:text-slate-300'}`}>
                        <MicIcon />
                    </button>
                    <input type="file" accept="image/*" ref={imageInputRef} onChange={handleImageUpload} className="hidden" />
                    <button onClick={() => imageInputRef.current?.click()} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-slate-600 dark:text-slate-300" disabled={isLoading.image}>
                        {isLoading.image ? <Spinner/> : <ImageIcon />}
                    </button>
                </div>
                 <button onClick={onClose} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm">Done</button>
            </div>
        </div>
    );
};

const NoteView: React.FC<{ 
    note: Note | null; 
    onEdit: () => void;
    onUpdateNote: (note: Note) => void;
}> = ({ note, onEdit, onUpdateNote }) => {
    const [aiFeatures, setAiFeatures] = useState<AiFeatures | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const generateInsights = useCallback(async () => {
        if (!note || !note.content) return;
        setIsLoading(true);
        const { summary, tags, mood } = await geminiService.getAiInsights(note.content);
        const detectedMood = Object.values(Mood).find(m => m.toLowerCase() === mood.toLowerCase()) || Mood.Unknown;
        setAiFeatures({ summary, suggestedTags: tags, detectedMood });
        
        const updatedNote = { ...note, tags: [...new Set([...note.tags, ...tags])], mood: detectedMood };
        onUpdateNote(updatedNote);

        setIsLoading(false);
    }, [note, onUpdateNote]);
    
    useEffect(() => {
        setAiFeatures(null);
    }, [note]);
    
    if (!note) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 dark:text-slate-400">
                <SparklesIcon className="w-16 h-16 mb-4"/>
                <h2 className="text-xl font-medium">Select a note to view</h2>
                <p>Or create a new one to get started!</p>
            </div>
        );
    }
    
    const moodInfo = moodConfig[note.mood];

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-800 rounded-lg shadow-lg">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{note.title || 'Untitled Note'}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{new Date(note.updatedAt).toLocaleString()}</p>
                </div>
                <button onClick={onEdit} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700">
                    <EditIcon className="w-6 h-6 text-slate-600 dark:text-slate-300"/>
                </button>
            </div>
            <div className="flex-grow p-6 overflow-y-auto prose dark:prose-invert max-w-none">
                <p className="whitespace-pre-wrap text-lg leading-relaxed">{note.content}</p>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center mb-3">
                   <div className={`flex items-center gap-2 px-3 py-1 text-sm font-medium rounded-full ${moodInfo.color}`}>
                        <span>{moodInfo.emoji}</span>
                        <span>{note.mood}</span>
                    </div>
                </div>

                <div className="mb-4">
                  <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {note.tags.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 text-xs rounded-md">{tag}</span>
                    ))}
                  </div>
                </div>
                
                <div className="bg-slate-100 dark:bg-slate-900 p-4 rounded-lg">
                    <div className="flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">AI Insights</h3>
                        <button onClick={generateInsights} disabled={isLoading} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm flex items-center gap-2 disabled:bg-primary-400">
                            {isLoading ? <Spinner /> : <SparklesIcon className="w-4 h-4" />}
                            <span>{aiFeatures ? 'Regenerate' : 'Generate'}</span>
                        </button>
                    </div>
                    {aiFeatures && (
                        <div className="mt-3 space-y-3 text-sm">
                            <div>
                                <h4 className="font-semibold text-slate-600 dark:text-slate-300">Summary</h4>
                                <p className="text-slate-700 dark:text-slate-400">{aiFeatures.summary}</p>
                            </div>
                            <div>
                                <h4 className="font-semibold text-slate-600 dark:text-slate-300">Suggested Tags</h4>
                                <div className="flex flex-wrap gap-2 mt-1">
                                    {aiFeatures.suggestedTags.map(tag => (
                                        <button key={tag} onClick={() => onUpdateNote({ ...note, tags: [...new Set([...note.tags, tag])]})} className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs rounded-md hover:bg-slate-300 dark:hover:bg-slate-600">
                                            + {tag}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const Chatbot: React.FC<{ notes: Note[]; onClose: () => void }> = ({ notes, onClose }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = { sender: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const aiResponseText = await geminiService.getChatbotResponse(input, notes);
        const aiMessage: ChatMessage = { sender: 'ai', text: aiResponseText };
        setMessages(prev => [...prev, aiMessage]);
        setIsLoading(false);
    };

    return (
        <div className="fixed bottom-4 right-4 w-96 h-[32rem] bg-white dark:bg-slate-800 rounded-xl shadow-2xl flex flex-col z-50">
            <div className="p-3 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">AI Assistant</h3>
                <button onClick={onClose} className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">&times;</button>
            </div>
            <div className="flex-grow p-4 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs px-3 py-2 rounded-lg ${msg.sender === 'user' ? 'bg-primary-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'}`}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                 {isLoading && (
                    <div className="flex justify-start">
                        <div className="max-w-xs px-3 py-2 rounded-lg bg-slate-200 dark:bg-slate-700">
                           <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></div>
                           </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-3 border-t border-slate-200 dark:border-slate-700">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Ask about your notes..."
                        className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-slate-800 dark:text-slate-200"
                    />
                    <button onClick={handleSend} disabled={isLoading} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-primary-400">Send</button>
                </div>
            </div>
        </div>
    );
};

interface DiaryAppProps {
    currentUser: User;
    onLock: () => void;
}

const DiaryApp: React.FC<DiaryAppProps> = ({ currentUser, onLock }) => {
    const [notes, setNotes] = useLocalStorage<Note[]>(`ai-notes-app-${currentUser.username}`, []);
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
    const [view, setView] = useState<'view' | 'edit'>('view');
    const [searchTerm, setSearchTerm] = useState('');
    const [isChatbotOpen, setIsChatbotOpen] = useState(false);
    const [theme, setTheme] = useLocalStorage<string>('ai-notes-theme', 'light');

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
    };

    const createNote = () => {
        const newNote: Note = {
            id: crypto.randomUUID(),
            title: 'New Entry',
            content: '',
            tags: [],
            mood: Mood.Unknown,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };
        setNotes([newNote, ...notes]);
        setActiveNoteId(newNote.id);
        setView('edit');
    };

    const updateNote = (updatedNote: Note) => {
        setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n));
    };

    const deleteNote = (id: string) => {
        setNotes(notes.filter(n => n.id !== id));
        if (activeNoteId === id) {
            setActiveNoteId(notes.length > 1 ? notes.find(n => n.id !== id)!.id : null);
            setView('view');
        }
    };
    
    const activeNote = useMemo(() => notes.find(n => n.id === activeNoteId), [notes, activeNoteId]);

    const filteredNotes = useMemo(() => {
        return notes.filter(note =>
            note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
            note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
        ).sort((a, b) => b.updatedAt - a.createdAt);
    }, [notes, searchTerm]);

    return (
        <div className="h-screen w-screen flex flex-col text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-950 p-2 md:p-4 gap-4">
             <div className="flex-shrink-0 flex justify-between items-center px-4">
                <div className="flex items-center gap-3">
                    <SparklesIcon className="w-8 h-8 text-primary-500" />
                    <h1 className="text-2xl font-bold font-serif text-slate-800 dark:text-slate-100">{currentUser.username}'s Diary</h1>
                </div>
                 <div className="flex items-center gap-2">
                    <button onClick={onLock} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                        <LockClosedIcon className="w-5 h-5 text-slate-700 dark:text-slate-200" />
                    </button>
                    <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
                </div>
            </div>

            <div className="flex-grow grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-hidden">
                <div className="flex flex-col bg-slate-50 dark:bg-slate-900 rounded-lg shadow-lg p-4">
                    <div className="flex-shrink-0 flex items-center gap-2 mb-4">
                        <input
                            type="text"
                            placeholder="Search entries..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-slate-800 dark:text-slate-200"
                        />
                         <button onClick={createNote} className="flex-shrink-0 p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
                            <PlusIcon />
                        </button>
                    </div>
                    <div className="flex-grow overflow-y-auto space-y-2 pr-1">
                        {filteredNotes.map(note => (
                            <NoteCard
                                key={note.id}
                                note={note}
                                selected={activeNoteId === note.id}
                                onSelect={() => { setActiveNoteId(note.id); setView('view'); }}
                                onDelete={() => deleteNote(note.id)}
                            />
                        ))}
                    </div>
                </div>

                <div className="md:col-span-2 lg:col-span-3">
                    {view === 'edit' ? (
                        <NoteEditor
                            note={activeNote || null}
                            onSave={updateNote}
                            onClose={() => setView('view')}
                        />
                    ) : (
                        <NoteView 
                            note={activeNote || null}
                            onEdit={() => setView('edit')}
                            onUpdateNote={updateNote}
                        />
                    )}
                </div>
            </div>

            <button
                onClick={() => setIsChatbotOpen(true)}
                className="fixed bottom-6 right-6 p-4 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 transition-transform hover:scale-110"
                aria-label="Open AI Assistant"
            >
                <ChatBubbleIcon />
            </button>
            {isChatbotOpen && <Chatbot notes={notes} onClose={() => setIsChatbotOpen(false)} />}
        </div>
    );
};

export default DiaryApp;