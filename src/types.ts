export type Role = 'contributor' | 'subscriber' | 'admin' | 'guest';

export interface User {
  id: string;
  name: string;
  displayName: string;
  email: string;
  role: Role;
  profession?: string;
  bio?: string;
  avatar?: string;
}

export interface Article {
  id: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  topic: string;
  accessType: 'free' | 'paid';
  price?: number;
  reads: number;
  earnings: number;
  likes: number;
  dislikes: number;
  date: string;
  image?: string;
}

export interface Comment {
  id: string;
  articleId: string;
  authorName: string;
  text: string;
  date: string;
}

export interface Transaction {
  id: string;
  time: string;
  message: string;
  amount: number;
}
