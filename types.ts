export enum Mood {
  Positive = 'Positive',
  Reflective = 'Reflective',
  Stressed = 'Stressed',
  Neutral = 'Neutral',
  Creative = 'Creative',
  Productive = 'Productive',
  Unknown = 'Unknown',
}

export interface Note {
  id: string;
  content: string;
  title: string;
  tags: string[];
  mood: Mood;
  createdAt: number;
  updatedAt: number;
}

export interface AiFeatures {
  summary: string;
  suggestedTags: string[];
  detectedMood: Mood;
}

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
}

export interface User {
  username: string;
  password: string;
}