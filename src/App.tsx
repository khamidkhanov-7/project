import React, { useState, useEffect } from 'react';
import { MessageSquare, Plus, User, LogIn, LogOut, Home, ThumbsUp, Check, Clock } from 'lucide-react';

// Types
interface User {
  id: number;
  username: string;
  email: string;
  date_joined: string;
}

interface Question {
  id: number;
  title: string;
  body: string;
  author: User;
  created_at: string;
  updated_at: string;
  answer_count: number;
  has_accepted_answer: boolean;
}

interface Comment {
  id: number;
  body: string;
  author: User;
  created_at: string;
  replies: Comment[];
}

interface Answer {
  id: number;
  body: string;
  author: User;
  question: number;
  parent: number | null;
  created_at: string;
  replies: Comment[];
  reply_count: number;
  accepted: boolean;
  like_count: number;
  liked_by_user: boolean;
  can_accept: boolean;
  comments: Comment[]; // Added property for comments
}

// API Service
class ApiService {
  private baseUrl = 'http://localhost:8000/api';
  
  private getAuthHeaders() {
    const token = localStorage.getItem('access_token');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      'X-CSRFToken': this.getCSRFToken()
    };
  }

  async createCommentReply(commentId: number, body: string) {
    const response = await fetch(`${this.baseUrl}/comments/${commentId}/replies/`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        body: body,
        parent: commentId
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Reply creation failed:', response.status, errorData);
      throw new Error(`Failed to create reply: ${response.status} ${errorData}`);
    }
    return response.json();
  }

  private getCSRFToken() {
    const name = 'csrftoken';
    let cookieValue = '';
    if (document.cookie && document.cookie !== '') {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === (name + '=')) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  }

  async login(username: string, password: string) {
    const response = await fetch(`${this.baseUrl}/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    if (!response.ok) throw new Error('Login failed');
    return response.json();
  }

  async register(userData: any) {
    const response = await fetch(`${this.baseUrl}/questions/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    
    if (!response.ok) throw new Error('Registration failed');
    return response.json();
  }

  async getQuestions() {
    const response = await fetch(`${this.baseUrl}/questions/`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) throw new Error('Failed to fetch questions');
    return response.json();
  }

  async getQuestion(id: number) {
    const response = await fetch(`${this.baseUrl}/questions/${id}/`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) throw new Error('Failed to fetch question');
    return response.json();
  }

  async createQuestion(questionData: any) {
    const response = await fetch(`${this.baseUrl}/questions/`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(questionData)
    });
    
    if (!response.ok) throw new Error('Failed to create question');
    return response.json();
  }
async createAnswer(questionId: number, body: string) {
  const response = await fetch(`${this.baseUrl}/questions/${questionId}/answers/`, {
    method: 'POST',
    headers: this.getAuthHeaders(),
    body: JSON.stringify({
      body: body,
      question: questionId   // 🔑 qo‘shildi
    })
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('Answer creation failed:', response.status, errorData);
    throw new Error(`Failed to create answer: ${response.status} ${errorData}`);
  }
  return response.json();
}

async createComment(answerId: number, body: string) {
  const response = await fetch(`${this.baseUrl}/answers/${answerId}/comments/`, {
    method: 'POST',
    headers: this.getAuthHeaders(),
    body: JSON.stringify({ body })
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('Comment creation failed:', response.status, errorData);
    throw new Error(`Failed to create comment: ${response.status} ${errorData}`);
  }
  return response.json();
}


  async acceptAnswer(answerId: number) {
    const response = await fetch(`${this.baseUrl}/questions/answers/${answerId}/accept/`, {
      method: 'POST',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) throw new Error('Failed to accept answer');
    return response.json();
  }

  async toggleLike(answerId: number) {
    const response = await fetch(`${this.baseUrl}/questions/answers/${answerId}/like/`, {
      method: 'POST',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) throw new Error('Failed to toggle like');
    return response.json();
  }
}

const api = new ApiService();

// Auth Context
const AuthContext = React.createContext<{
  user: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}>({
  user: null,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  isAuthenticated: false
});

// Auth Provider
function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<string | null>(localStorage.getItem('username'));

  const login = async (username: string, password: string) => {
    const data = await api.login(username, password);
    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
    localStorage.setItem('username', username);
    setUser(username);
  };

  const register = async (userData: any) => {
    await api.register(userData);
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// Components
function Navbar({ currentView, setCurrentView }: { currentView: string; setCurrentView: (view: string) => void }) {
  const { user, logout, isAuthenticated } = React.useContext(AuthContext);

  return (
    <nav className="bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <button 
              onClick={() => setCurrentView('home')}
              className="flex items-center space-x-2 text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent hover:from-purple-600 hover:to-blue-600 transition-all duration-300"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <span>DevOverflow</span>
            </button>
            <div className="hidden md:flex ml-10 space-x-8">
              <button
                onClick={() => setCurrentView('home')}
                className={`flex items-center px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                  currentView === 'home' 
                    ? 'text-blue-600 bg-gradient-to-r from-blue-50 to-purple-50 shadow-md' 
                    : 'text-gray-700 hover:text-blue-600 hover:bg-gray-50'
                }`}
              >
                <Home className="w-4 h-4 mr-2" />
                Home
              </button>
              {isAuthenticated && (
                <button
                  onClick={() => setCurrentView('ask')}
                  className={`flex items-center px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                    currentView === 'ask' 
                      ? 'text-blue-600 bg-gradient-to-r from-blue-50 to-purple-50 shadow-md' 
                      : 'text-gray-700 hover:text-blue-600 hover:bg-gray-50'
                  }`}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Ask Question
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                <span className="flex items-center text-gray-700 font-medium bg-gray-50 px-3 py-2 rounded-full">
                  <User className="w-4 h-4 mr-2" />
                  {user}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center bg-gradient-to-r from-red-500 to-pink-600 text-white px-4 py-2 rounded-full hover:from-red-600 hover:to-pink-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex space-x-2">
                <button
                  onClick={() => setCurrentView('login')}
                  className="flex items-center bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-full hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </button>
                <button
                  onClick={() => setCurrentView('register')}
                  className="flex items-center border-2 border-transparent bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-border text-transparent px-4 py-2 rounded-full hover:bg-gradient-to-r hover:from-blue-600 hover:to-purple-600 hover:text-white transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                  style={{
                    background: 'linear-gradient(white, white) padding-box, linear-gradient(45deg, #3B82F6, #8B5CF6) border-box',
                    color: '#3B82F6'
                  }}
                >
                  <User className="w-4 h-4 mr-2" />
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function HomePage({ setCurrentView, setSelectedQuestion }: { 
  setCurrentView: (view: string) => void; 
  setSelectedQuestion: (question: Question) => void;
}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = React.useContext(AuthContext);

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    try {
      const data = await api.getQuestions();
      setQuestions(data.results || data);
    } catch (error) {
      console.error('Error loading questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Latest Questions</h1>
          <p className="text-gray-600 mt-2">Find answers to your coding questions</p>
        </div>
        {isAuthenticated && (
          <button
            onClick={() => setCurrentView('ask')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-lg flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />
            Ask Question
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-500 mb-2">No questions yet</h3>
          <p className="text-gray-400 mb-6">Be the first to ask a question!</p>
          {isAuthenticated && (
            <button
              onClick={() => setCurrentView('ask')}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Ask the first question
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {questions.map((question) => (
            <div
              key={question.id}
              onClick={() => {
                setSelectedQuestion(question);
                setCurrentView('question');
              }}
              className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg p-6 hover:shadow-2xl transition-all duration-500 cursor-pointer transform hover:-translate-y-2 hover:scale-[1.02] border border-gray-100 hover:border-blue-200"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent hover:from-blue-600 hover:to-purple-600 transition-all duration-300 flex-1">
                  {question.title}
                  {question.has_accepted_answer && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 ml-2 shadow-sm">
                      <Check className="w-3 h-3 mr-1" />
                      Solved
                    </span>
                  )}
                </h3>
              </div>
              
              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center space-x-4">
                  <span className="flex items-center bg-gray-50 px-2 py-1 rounded-full">
                    <User className="w-4 h-4 mr-1" />
                    {question.author.username}
                  </span>
                  <span className="flex items-center bg-gray-50 px-2 py-1 rounded-full">
                    <Clock className="w-4 h-4 mr-1" />
                    {formatDate(question.created_at)}
                  </span>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="flex items-center px-3 py-1 bg-gradient-to-r from-blue-50 to-purple-50 rounded-full shadow-sm">
                    <MessageSquare className="w-4 h-4 mr-1 text-blue-600" />
                    <span className="font-medium bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{question.answer_count}</span>
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionDetail({ question, setCurrentView }: { 
  question: Question; 
  setCurrentView: (view: string) => void;
}) {
  const [questionData, setQuestionData] = useState<Question & { answers: Answer[] } | null>(null);
  const [newAnswer, setNewAnswer] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = React.useContext(AuthContext);

  useEffect(() => {
    loadQuestionDetail();
  }, [question.id]);

  const loadQuestionDetail = async () => {
    try {
      const data = await api.getQuestion(question.id);
      setQuestionData(data);
    } catch (error) {
      console.error('Error loading question detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnswer.trim()) return;

    try {
      const response = await api.createAnswer(question.id, newAnswer);
      console.log('Answer created:', response);
      setNewAnswer('');
      loadQuestionDetail();
    } catch (error) {
      console.error('Error submitting answer:', error);
      if (error instanceof Error) {
        alert('Failed to submit answer: ' + error.message);
      } else {
        alert('Failed to submit answer: ' + String(error));
      }
    }
  };

  const handleAcceptAnswer = async (answerId: number) => {
    try {
      await api.acceptAnswer(answerId);
      loadQuestionDetail();
    } catch (error) {
      console.error('Error accepting answer:', error);
    }
  };

  const handleToggleLike = async (answerId: number) => {
    try {
      await api.toggleLike(answerId);
      loadQuestionDetail();
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleAddComment = async (e: React.FormEvent, answerId: number) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const body = formData.get('comment') as string;

    if (!body.trim()) return;

    try {
      await api.createComment(answerId, body);
      form.reset();
      loadQuestionDetail();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleReplySubmit = async (commentId: number) => {
    if (!replyText.trim()) return;

    try {
      await api.createCommentReply(commentId, replyText);
      setReplyText('');
      setReplyingTo(null);
      loadQuestionDetail();
    } catch (error) {
      console.error('Error submitting reply:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!questionData) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-semibold text-red-600 mb-2">Error</h3>
        <p className="text-gray-600 mb-6">Failed to load question</p>
        <button
          onClick={() => setCurrentView('home')}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      <button
        onClick={() => setCurrentView('home')}
        className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
      >
        ← Back to Questions
      </button>

      {/* Question */}
      <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{questionData.title}</h1>
        <div className="flex items-center space-x-6 text-sm text-gray-500 mb-6">
          <span className="flex items-center">
            <User className="w-4 h-4 mr-2" />
            Asked by <strong className="ml-1">{questionData.author.username}</strong>
          </span>
          <span className="flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            {formatDate(questionData.created_at)}
          </span>
          <span className="flex items-center">
            <MessageSquare className="w-4 h-4 mr-2" />
            {questionData.answers.length} answers
          </span>
        </div>
        <div className="prose max-w-none">
          <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">{questionData.body}</div>
        </div>
      </div>

      {/* Answers */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">
          {questionData.answers.length} Answer{questionData.answers.length !== 1 ? 's' : ''}
        </h2>
        
        {questionData.answers.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-lg">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No answers yet. Be the first to help!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {questionData.answers
              .sort((a, b) => {
                if (a.accepted && !b.accepted) return -1;
                if (!a.accepted && b.accepted) return 1;
                return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
              })
              .map((answer) => (
                <div
                  key={answer.id}
                  className={`bg-white rounded-lg shadow-md p-6 ${
                    answer.accepted ? 'border-l-4 border-green-500 bg-green-50' : ''
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <User className="w-4 h-4" />
                        <span>{answer.author.username}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <Clock className="w-4 h-4" />
                        <span>{formatDate(answer.created_at)}</span>
                      </div>
                    </div>
                    {answer.can_accept && (
                      <button
                        onClick={() => handleAcceptAnswer(answer.id)}
                        className={`flex items-center px-3 py-1 rounded-full text-sm font-medium transition-all ${
                          answer.accepted
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-green-500 hover:text-white'
                        }`}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        {answer.accepted ? 'Accepted' : 'Accept'}
                      </button>
                    )}
                    {answer.accepted && !answer.can_accept && (
                      <span className="flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-500 text-white">
                        <Check className="w-4 h-4 mr-1" />
                        Accepted Answer
                      </span>
                    )}
                  </div>
                  
                  <div className="prose max-w-none mb-6">
                    <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">{answer.body}</div>
                  </div>
                  
                  <div className="flex items-center justify-between border-t pt-4">
                    <div className="flex items-center space-x-4">
                    {isAuthenticated && (
                      <button
                        onClick={() => handleToggleLike(answer.id)}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-full transition-all transform hover:scale-105 ${
                          answer.liked_by_user
                            ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:shadow-md'
                        }`}
                      >
                        <ThumbsUp className={`w-4 h-4 ${answer.liked_by_user ? 'fill-current' : ''}`} />
                        <span className="font-medium">{answer.like_count}</span>
                      </button>
                    )}
                    </div>
                  </div>

                  {/* Comments Section */}
                  {answer.comments && answer.comments.length > 0 && (
                    <div className="mt-6 space-y-4">
                      <h4 className="text-sm font-semibold text-gray-700 border-b pb-2">Comments</h4>
                      {answer.comments.map((comment) => (
                        <div key={comment.id} className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="text-gray-700 text-sm mb-2">{comment.body}</p>
                              <div className="flex items-center space-x-4 text-xs text-gray-500">
                                <span className="flex items-center">
                                  <User className="w-3 h-3 mr-1" />
                                  {comment.author.username}
                                </span>
                                <span className="flex items-center">
                                  <Clock className="w-3 h-3 mr-1" />
                                  {formatDate(comment.created_at)}
                                </span>
                                {isAuthenticated && (
                                  <button
                                    onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                                    className="text-blue-600 hover:text-blue-800 font-medium"
                                  >
                                    Reply
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Reply Form */}
                          {replyingTo === comment.id && (
                            <div className="mt-3 pl-4 border-l-2 border-blue-200">
                              <div className="flex space-x-2">
                                <input
                                  type="text"
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder="Write a reply..."
                                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <button
                                  onClick={() => handleReplySubmit(comment.id)}
                                  className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                  Reply
                                </button>
                                <button
                                  onClick={() => setReplyingTo(null)}
                                  className="px-4 py-2 text-gray-600 text-sm hover:text-gray-800"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Replies */}
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="mt-4 pl-6 border-l-2 border-gray-200 space-y-3">
                              {comment.replies.map((reply) => (
                                <div key={reply.id} className="bg-white rounded-lg p-3 shadow-sm">
                                  <p className="text-gray-700 text-sm mb-2">{reply.body}</p>
                                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                                    <span className="flex items-center">
                                      <User className="w-3 h-3 mr-1" />
                                      {reply.author.username}
                                    </span>
                                    <span className="flex items-center">
                                      <Clock className="w-3 h-3 mr-1" />
                                      {formatDate(reply.created_at)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Comment Form */}
                  {isAuthenticated && (
                    <div className="mt-4 pt-4 border-t">
                      <form onSubmit={(e) => handleAddComment(e, answer.id)} className="flex space-x-2">
                        <input
                          name="comment"
                          type="text"
                          placeholder="Add a comment..."
                          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Comment
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Answer Form */}
      {isAuthenticated ? (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Answer</h3>
          <form onSubmit={handleSubmitAnswer}>
            <div className="mb-4">
              <textarea
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Write your answer here..."
                required
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-lg flex items-center"
              >
                <MessageSquare className="w-5 h-5 mr-2" />
                Post Answer
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="text-center py-8 bg-gray-50 rounded-lg">
          <p className="text-gray-600 mb-4">You must be logged in to answer questions.</p>
          <button
            onClick={() => setCurrentView('login')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Login to Answer
          </button>
        </div>
      )}
    </div>
  );
}

function AskQuestion({ setCurrentView }: { setCurrentView: (view: string) => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = React.useContext(AuthContext);

  useEffect(() => {
    if (!isAuthenticated) {
      setCurrentView('login');
    }
  }, [isAuthenticated, setCurrentView]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    setLoading(true);
    try {
      await api.createQuestion({ title, body });
      setCurrentView('home');
    } catch (error) {
      console.error('Error creating question:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Ask a Question</h1>
          <p className="text-gray-600">Get help from the developer community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Question Title *
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="What's your programming question? Be specific."
            />
            <p className="text-sm text-gray-500 mt-1">Be specific and imagine you're asking a question to another person</p>
          </div>

          <div>
            <label htmlFor="body" className="block text-sm font-medium text-gray-700 mb-2">
              Question Details *
            </label>
            <textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all"
              placeholder="Provide all the details. What did you try? What were you expecting?"
            />
            <p className="text-sm text-gray-500 mt-1">Include all relevant details, code snippets, and what you've tried so far</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-6">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              ) : (
                <Plus className="w-5 h-5 mr-2" />
              )}
              {loading ? 'Posting...' : 'Post Question'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="flex-1 text-center border-2 border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:border-blue-500 hover:text-blue-500 transition-all"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function LoginForm({ setCurrentView }: { setCurrentView: (view: string) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = React.useContext(AuthContext);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(username, password);
      setCurrentView('home');
    } catch (error) {
      setError('Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-12 px-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>
      
      <div className="max-w-md w-full space-y-8 p-8 rounded-3xl backdrop-blur-xl bg-white/40 border border-white/30 shadow-2xl relative z-10">
        <div>
          <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700 shadow-lg">
            <LogIn className="w-6 h-6 text-white" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Welcome back to the developer community
          </p>
        </div>
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="bg-red-100/80 backdrop-blur-sm border border-red-400/50 text-red-700 px-4 py-3 rounded-xl shadow-sm">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="relative block w-full px-4 py-3 border border-white/30 placeholder-gray-500 text-gray-900 rounded-xl backdrop-blur-sm bg-white/60 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                placeholder="Username"
              />
            </div>
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="relative block w-full px-4 py-3 border border-white/30 placeholder-gray-500 text-gray-900 rounded-xl backdrop-blur-sm bg-white/60 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                placeholder="Password"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700 hover:from-blue-700 hover:via-purple-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              ) : (
                <LogIn className="w-5 h-5 mr-2" />
              )}
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>

          <div className="text-center">
            <span className="text-sm text-gray-600">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => setCurrentView('register')}
                className="font-medium bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent hover:from-purple-600 hover:to-blue-600 transition-all duration-300"
              >
                Sign up here
              </button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}

function RegisterForm({ setCurrentView }: { setCurrentView: (view: string) => void }) {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    password_confirm: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = React.useContext(AuthContext);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.password !== formData.password_confirm) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await register(formData);
      setCurrentView('login');
    } catch (error) {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8 p-8 rounded-2xl backdrop-blur-lg bg-white/30 border border-white/20 shadow-xl">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-yellow-500">
            <User className="w-6 h-6 text-white" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Join the developer community today
          </p>
        </div>
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              className="relative block w-full px-4 py-3 border border-white/20 placeholder-gray-500 text-gray-900 rounded-lg backdrop-blur-sm bg-white/50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
              placeholder="Username"
            />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="relative block w-full px-4 py-3 border border-white/20 placeholder-gray-500 text-gray-900 rounded-lg backdrop-blur-sm bg-white/50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
              placeholder="Email address"
            />
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              className="relative block w-full px-4 py-3 border border-white/20 placeholder-gray-500 text-gray-900 rounded-lg backdrop-blur-sm bg-white/50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
              placeholder="Password"
            />
            <input
              type="password"
              name="password_confirm"
              value={formData.password_confirm}
              onChange={handleChange}
              required
              className="relative block w-full px-4 py-3 border border-white/20 placeholder-gray-500 text-gray-900 rounded-lg backdrop-blur-sm bg-white/50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
              placeholder="Confirm Password"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-yellow-500 hover:to-orange-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all shadow-lg transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              ) : (
                <User className="w-5 h-5 mr-2" />
              )}
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </div>

          <div className="text-center">
            <span className="text-sm text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setCurrentView('login')}
                className="font-medium text-orange-600 hover:text-yellow-500 transition-colors"
              >
                Sign in here
              </button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}

// Main App
function App() {
  const [currentView, setCurrentView] = useState('home');
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  const renderCurrentView = () => {
    switch (currentView) {
      case 'home':
        return <HomePage setCurrentView={setCurrentView} setSelectedQuestion={setSelectedQuestion} />;
      case 'question':
        return selectedQuestion ? (
          <QuestionDetail question={selectedQuestion} setCurrentView={setCurrentView} />
        ) : (
          <HomePage setCurrentView={setCurrentView} setSelectedQuestion={setSelectedQuestion} />
        );
      case 'ask':
        return <AskQuestion setCurrentView={setCurrentView} />;
      case 'login':
        return <LoginForm setCurrentView={setCurrentView} />;
      case 'register':
        return <RegisterForm setCurrentView={setCurrentView} />;
      default:
        return <HomePage setCurrentView={setCurrentView} setSelectedQuestion={setSelectedQuestion} />;
    }
  };

  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        {currentView !== 'login' && currentView !== 'register' && (
          <Navbar currentView={currentView} setCurrentView={setCurrentView} />
        )}
        {renderCurrentView()}
      </div>
    </AuthProvider>
  );
}

export default App;