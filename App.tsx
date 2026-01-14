
import React, { useState, useMemo, useEffect } from 'react';
import { Article, Topic, ContentBlock, getScore, Category, User, GlobalContent, LibraryItem, IntroContent } from './types';
import { storage } from './services/storage'; 
import ArticleView from './components/ArticleView';
import Editor from './components/Editor';
import CreateTopicModal from './components/CreateTopicModal';
import DeleteModal from './components/DeleteModal';
import AdminSection from './components/AdminSection';
import LibraryView from './components/LibraryView';
import { BookOpen, Search, Feather, PlusCircle, Trash2, LogIn, LogOut, Mail, User as UserIcon, X, ArrowLeft, Skull, Info, Compass, ChevronLeft, ChevronRight, ThumbsUp, Edit, Book, AlertTriangle, ExternalLink } from 'lucide-react';

type ViewState = 'home' | 'topic_detail' | 'reading_article' | 'editor' | 'tag_search' | 'information' | 'introduction' | 'library';

function App() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [globalContent, setGlobalContent] = useState<GlobalContent | null>(null);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [userTopicVotes, setUserTopicVotes] = useState<Record<string, string>>({}); 
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [connectionError, setConnectionError] = useState<'API_DISABLED' | 'RULES_DENIED' | null>(null);
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');

  const [view, setView] = useState<ViewState>('home');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [selectedLibraryId, setSelectedLibraryId] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string>('');
  
  const [navHistory, setNavHistory] = useState<{
      view: ViewState, 
      topicId: string | null, 
      articleId: string | null,
      libraryId: string | null,
      scrollY: number 
  }[]>([]);

  const [isCreatingTopic, setIsCreatingTopic] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'article' | 'topic', id: string, title: string } | null>(null);
  
  const [editorTopicId, setEditorTopicId] = useState<string | null>(null);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);

  useEffect(() => {
    storage.onConnectionError((err) => setConnectionError(err));

    const unsubscribeTopics = storage.subscribeTopics((data) => setTopics(data));
    const unsubscribeArticles = storage.subscribeArticles((data) => setArticles(data));
    const unsubscribeGlobal = storage.subscribeGlobal((data) => setGlobalContent(data));
    const unsubscribeLibrary = storage.subscribeLibrary((data) => setLibraryItems(data));
    
    const savedUserStr = localStorage.getItem('tlc_current_user');
    if (savedUserStr) {
        setCurrentUser(JSON.parse(savedUserStr));
    }
    const savedVotes = localStorage.getItem('tlc_local_votes');
    if (savedVotes) {
        setUserTopicVotes(JSON.parse(savedVotes));
    }

    return () => {
        unsubscribeTopics();
        unsubscribeArticles();
        unsubscribeGlobal();
        unsubscribeLibrary();
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginName.trim() || !loginEmail.trim()) return;
    try {
        const existingUser = await storage.getUserByEmail(loginEmail);
        if (existingUser) {
            if (existingUser.name !== loginName) {
                alert(`Error: This email address is permanently bound to "${existingUser.name}".`);
                return;
            }
            setCurrentUser(existingUser);
            localStorage.setItem('tlc_current_user', JSON.stringify(existingUser));
        } else {
            const newUser: User = {
                id: 'user_' + Math.random().toString(36).substr(2, 9),
                name: loginName,
                email: loginEmail,
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(loginName)}&background=89653f&color=fff`
            };
            await storage.saveUser(newUser);
            setCurrentUser(newUser);
            localStorage.setItem('tlc_current_user', JSON.stringify(newUser));
        }
        setIsLoggingIn(false);
        setLoginName('');
        setLoginEmail('');
    } catch (err) {
        console.error("Login Error:", err);
        alert("Could not connect to the archives.");
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('tlc_current_user');
  };

  const { matchedTopics, matchedArticles } = useMemo(() => {
    if (!searchQuery.trim()) {
        let filtered = topics;
        if (activeCategory !== 'All') {
            filtered = filtered.filter(t => t.category === activeCategory);
        }
        return { matchedTopics: filtered, matchedArticles: [] };
    }
    const lowerQuery = searchQuery.toLowerCase().trim();
    const matchingTopics = topics.filter(t => 
        t.title.toLowerCase().includes(lowerQuery) || 
        t.description.toLowerCase().includes(lowerQuery) ||
        t.id.toLowerCase().includes(lowerQuery)
    );
    const matchingArticles = articles.filter(a => 
        a.title.toLowerCase().includes(lowerQuery) ||
        a.id.toLowerCase().includes(lowerQuery) ||
        a.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
        a.narratorIdentity.toLowerCase().includes(lowerQuery)
    );
    return { matchedTopics: matchingTopics, matchedArticles: matchingArticles };
  }, [topics, articles, activeCategory, searchQuery]);

  const currentTopic = topics.find(t => t.id === selectedTopicId);
  const currentArticle = articles.find(a => a.id === selectedArticleId);
  
  const topicArticles = useMemo(() => {
    if (!selectedTopicId) return [];
    return articles
      .filter(a => a.topicId === selectedTopicId)
      .sort((a, b) => getScore(b) - getScore(a)); 
  }, [articles, selectedTopicId]);

  const canonArticleId = useMemo(() => {
      if (topicArticles.length === 0) return null;
      if (topicArticles.length === 1) return topicArticles[0].id;
      const topScore = getScore(topicArticles[0]);
      const secondScore = getScore(topicArticles[1]);
      if (topScore === secondScore) return null;
      return topicArticles[0].id;
  }, [topicArticles]);

  const handleVote = async (articleId: string) => {
    if (!currentUser) return;
    const article = articles.find(a => a.id === articleId);
    if (!article) return;
    const topicId = article.topicId;
    const previousVoteId = userTopicVotes[topicId];
    let newVotes = { ...userTopicVotes };
    if (previousVoteId === articleId) {
        const newScore = Math.max(0, article.upvotes - 1);
        await storage.updateArticleVotes(articleId, newScore);
        delete newVotes[topicId];
    } else {
        if (previousVoteId) {
             const prevArticle = articles.find(a => a.id === previousVoteId);
             if (prevArticle) {
                 await storage.updateArticleVotes(previousVoteId, Math.max(0, prevArticle.upvotes - 1));
             }
        }
        await storage.updateArticleVotes(articleId, article.upvotes + 1);
        newVotes[topicId] = articleId;
    }
    setUserTopicVotes(newVotes);
    localStorage.setItem('tlc_local_votes', JSON.stringify(newVotes));
  };

  const handleUpdateVariable = async (articleId: string, varId: string, newValue: number) => {
    const article = articles.find(a => a.id === articleId);
    if (!article) return;
    const newContent = article.content.map(block => {
      if (block.type === 'variable' && block.var_id === varId) {
        return { ...block, value: newValue };
      }
      return block;
    });
    const updatedArticle = { ...article, content: newContent as ContentBlock[] };
    await storage.saveArticle(updatedArticle);
  };

  const handlePublish = async (title: string, narrator: string, preface: string, references: string, blocks: ContentBlock[], tags: string[]) => {
    if (!editorTopicId || !currentUser) return;
    if (editingArticleId) {
        const existing = articles.find(a => a.id === editingArticleId);
        if (existing) {
            const updatedArticle: Article = { ...existing, title, narratorIdentity: narrator, preface, references, content: blocks, tags };
            await storage.saveArticle(updatedArticle);
        }
    } else {
        const newId = `${editorTopicId}${Math.floor(Math.random()*10000).toString().padStart(4, '0')}`;
        const newArticle: Article = { id: newId, topicId: editorTopicId, title, authorId: currentUser.id, narratorIdentity: narrator, preface, content: blocks, references, tags, upvotes: 0, createdAt: new Date().toISOString(), comments: [], history: [] };
        await storage.saveArticle(newArticle);
    }
    setSelectedTopicId(editorTopicId);
    setView('topic_detail'); 
    setEditorTopicId(null);
    setEditingArticleId(null);
  };

  const executeDelete = async () => {
      if (!deleteTarget) return;
      if (deleteTarget.type === 'article') {
          if (view === 'reading_article') { setView('topic_detail'); setSelectedArticleId(null); }
          await storage.deleteArticle(deleteTarget.id);
      } else {
          await storage.deleteTopic(deleteTarget.id);
          setSelectedTopicId(null);
          setView('home');
      }
      setDeleteTarget(null);
  };

  const handleCreateTopic = async (title: string, category: Category, description: string) => {
    if (!currentUser) return;
    if (editingTopic) {
        const updatedTopic = { ...editingTopic, title, category, description };
        await storage.saveTopic(updatedTopic);
        setEditingTopic(null);
        setIsCreatingTopic(false);
        return;
    }
    const newId = `${category.charAt(0)}${Math.random().toString(36).substr(2, 3).toUpperCase()}`;
    const newTopic: Topic = { id: newId, title, category, description, authorId: currentUser.id, skullVotes: [] };
    await storage.saveTopic(newTopic);
    setIsCreatingTopic(false);
    setEditorTopicId(newTopic.id);
    setSelectedTopicId(newTopic.id);
    setView('editor');
  };

  const handleBack = () => {
      if (navHistory.length === 0) return;
      const lastState = navHistory[navHistory.length - 1];
      setNavHistory(prev => prev.slice(0, -1)); 
      setView(lastState.view);
      setSelectedTopicId(lastState.topicId);
      setSelectedArticleId(lastState.articleId);
      if (lastState.view === 'library') setSelectedLibraryId(lastState.libraryId);
      setTimeout(() => {
          const main = document.querySelector('main');
          if (main) main.scrollTo(0, lastState.scrollY);
      }, 0);
  };

  const navigateToArticle = (articleId: string) => {
      const art = articles.find(a => a.id === articleId.trim());
      if (art) {
          const mainEl = document.querySelector('main');
          setNavHistory(prev => [...prev, { view, topicId: selectedTopicId, articleId: selectedArticleId, libraryId: selectedLibraryId, scrollY: mainEl?.scrollTop || 0 }]);
          setSelectedTopicId(art.topicId);
          setSelectedArticleId(art.id);
          setView('reading_article');
          setTimeout(() => { document.querySelector('main')?.scrollTo(0, 0); }, 0);
      }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-parchment-200">
      {/* Sidebar */}
      <aside className={`${isSidebarCollapsed ? 'w-16' : 'w-full md:w-64'} bg-parchment-300 min-h-screen border-r border-parchment-400 p-4 md:p-6 flex flex-col shrink-0 transition-all duration-300 relative`}>
        <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="hidden md:flex absolute -right-3 bottom-10 bg-parchment-400 border border-parchment-500 rounded-full p-1 text-yellow-900 shadow-sm z-10 hover:bg-yellow-700 hover:text-white">
          {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
        <div className={`mb-8 cursor-pointer ${isSidebarCollapsed ? 'flex justify-center' : ''}`} onClick={() => setView('home')}>
          {isSidebarCollapsed ? <Feather className="text-yellow-800" size={24} /> : (
            <h1 className="font-display text-2xl font-bold text-parchment-900 flex items-start gap-2 leading-tight">
                <Feather className="text-yellow-800 shrink-0 mt-1" />
                <span className="flex flex-col"><span>The Living</span><span>Chronicles</span></span>
            </h1>
          )}
        </div>
        
        {/* User / Login */}
        <div className="mb-6">
          {currentUser ? (
              <div className={`bg-parchment-200 p-3 rounded border border-parchment-400 flex items-center gap-2 shadow-sm ${isSidebarCollapsed ? 'justify-center p-2' : ''}`}>
                  <img src={currentUser.avatar} alt="Avatar" className="w-8 h-8 rounded-full" />
                  {!isSidebarCollapsed && (
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-parchment-900 truncate">{currentUser.name}</p>
                        <button onClick={logout} className="text-xs text-red-700 hover:underline flex items-center gap-1 mt-1"><LogOut size={10} /> Leave</button>
                    </div>
                  )}
              </div>
          ) : isLoggingIn && !isSidebarCollapsed ? (
              <form onSubmit={handleLogin} className="bg-parchment-200 p-4 rounded border border-parchment-400 animate-in fade-in slide-in-from-left-2 shadow-sm space-y-2">
                 <h4 className="text-xs font-bold text-parchment-800 uppercase mb-1">Identify</h4>
                 <input required type="email" placeholder="Email" className="w-full p-2 text-sm border rounded bg-white" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
                 <input required type="text" placeholder="Pen Name" className="w-full p-2 text-sm border rounded bg-white" value={loginName} onChange={(e) => setLoginName(e.target.value)} />
                 <div className="flex gap-2 pt-1">
                    <button type="submit" className="flex-1 bg-yellow-700 text-white py-1 rounded text-xs font-bold uppercase">Confirm</button>
                    <button type="button" onClick={() => setIsLoggingIn(false)} className="px-2 text-parchment-600"><X size={16} /></button>
                 </div>
              </form>
          ) : (
              <button onClick={() => { setIsLoggingIn(true); if (isSidebarCollapsed) setIsSidebarCollapsed(false); }} className={`w-full bg-parchment-100 border border-parchment-400 text-yellow-900 p-3 rounded shadow-sm flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-wider transition-all ${isSidebarCollapsed ? 'px-0' : 'px-4'}`}>
                  <LogIn size={16} />{!isSidebarCollapsed && "Identify Scribe"}
              </button>
          )}
        </div>

        <nav className="space-y-6">
          {currentUser && <button onClick={() => { setEditingTopic(null); setIsCreatingTopic(true); if(isSidebarCollapsed) setIsSidebarCollapsed(false); }} className={`w-full flex items-center justify-center gap-2 bg-yellow-700 text-white p-3 rounded shadow font-bold uppercase tracking-wider text-xs ${isSidebarCollapsed ? 'px-0' : ''}`}><PlusCircle size={16} />{!isSidebarCollapsed && "New Chronicle"}</button>}
          <ul className="space-y-2">
            {(['All', 'Nature', 'History', 'Culture', 'Character'] as const).map(cat => (
              <li key={cat}>
                <button onClick={() => { setActiveCategory(cat); setView('home'); setSearchQuery(''); }} className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center gap-2 ${activeCategory === cat && view === 'home' ? 'bg-parchment-100 text-yellow-900 font-bold shadow-sm' : 'text-parchment-800 hover:bg-parchment-400/50'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}>
                  {cat === 'All' ? <Search size={16} /> : <span className={`w-3 h-3 rounded-full bg-parchment-500/30`}></span>}{!isSidebarCollapsed && cat}
                </button>
              </li>
            ))}
            <li className="pt-2 border-t border-parchment-400/30 mt-2"><button onClick={() => { setView('library'); setSelectedLibraryId(null); }} className={`w-full text-left px-3 py-2 rounded transition-colors flex items-center gap-2 ${view === 'library' ? 'bg-parchment-100 text-yellow-900 font-bold shadow-sm' : 'text-parchment-800 hover:bg-parchment-400/50'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}><Book size={16} />{!isSidebarCollapsed && "Library"}</button></li>
          </ul>
        </nav>
      </aside>
      
      {/* Error Overlay */}
      {connectionError && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
              <div className="bg-parchment-100 max-w-lg w-full rounded-sm border-4 border-red-800 shadow-2xl p-8 overflow-y-auto max-h-[90vh]">
                  <div className="flex items-center gap-4 text-red-800 mb-6">
                      <AlertTriangle size={48} />
                      <h2 className="text-3xl font-display font-bold uppercase leading-tight">Yêu cầu cấu hình Archives</h2>
                  </div>
                  
                  <div className="space-y-6 font-serif text-parchment-900">
                      <p className="text-lg italic bg-red-50 p-4 border-l-4 border-red-400">
                          {connectionError === 'API_DISABLED' 
                            ? "Cơ sở dữ liệu trung tâm chưa được khởi tạo. Bạn cần nhấn nút 'Create Database' trong Firebase Console."
                            : "Quyền truy cập bị từ chối. Rules của bạn đang chặn dữ liệu."}
                      </p>

                      <div className="space-y-4">
                          <h3 className="font-bold text-xl text-yellow-900">Các bước xử lý:</h3>
                          <ol className="list-decimal list-inside space-y-4">
                              <li>
                                  Truy cập <strong>Firebase Console</strong> của bạn.
                              </li>
                              <li>
                                  Vào mục <strong>Firestore Database</strong> ở menu bên trái.
                              </li>
                              {connectionError === 'API_DISABLED' && (
                                  <li className="font-bold text-red-700 underline">
                                      Nhấn nút [CREATE DATABASE], chọn vị trí bất kỳ và chọn "Start in test mode".
                                  </li>
                              )}
                              <li>
                                  Mở tab <strong>Rules</strong>, XÓA HẾT và dán mã này vào:
                                  <pre className="bg-stone-900 text-green-400 p-4 rounded mt-2 text-xs font-mono overflow-x-auto">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`}
                                  </pre>
                              </li>
                              <li>Nhấn <strong>PUBLISH</strong> để lưu thay đổi.</li>
                          </ol>
                      </div>

                      <div className="pt-6 border-t border-parchment-300 flex flex-col gap-3">
                          <a 
                            href="https://console.firebase.google.com/project/hgnam-df6b9/firestore/rules" 
                            target="_blank" 
                            className="bg-red-800 text-white py-3 rounded text-center font-bold uppercase tracking-widest hover:bg-red-900 flex items-center justify-center gap-2"
                          >
                            <ExternalLink size={18} /> Đi tới Firebase Console
                          </a>
                          <button onClick={() => window.location.reload()} className="text-parchment-600 hover:text-parchment-900 text-sm underline font-bold">
                              Tôi đã làm xong, hãy tải lại trang
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {isCreatingTopic && <CreateTopicModal initialData={editingTopic ? { title: editingTopic.title, category: editingTopic.category, description: editingTopic.description } : undefined} onClose={() => { setIsCreatingTopic(false); setEditingTopic(null); }} onCreate={handleCreateTopic} />}
      {deleteTarget && <DeleteModal type={deleteTarget.type} title={deleteTarget.title} onConfirm={executeDelete} onCancel={() => setDeleteTarget(null)} />}
      
      <main className={`flex-1 w-full transition-all duration-300 ${view === 'editor' ? 'overflow-hidden h-screen' : 'overflow-y-auto'}`}>
        <div className={view === 'editor' ? 'h-full' : 'max-w-6xl mx-auto p-6 md:p-12'}>
          {view === 'home' && (
            <div className="animate-fade-in">
              <div className="mb-8 border-b-2 border-parchment-400 pb-6 flex flex-col md:flex-row justify-between items-end gap-4">
                 <div><h2 className="text-4xl font-display font-bold text-parchment-900 mb-2">{activeCategory === 'All' ? 'The Great Archives' : `${activeCategory} Archives`}</h2><p className="font-serif text-lg text-parchment-700">Select a topic to view truth.</p></div>
                 <div className="relative w-full md:w-64"><input type="text" placeholder="Search..." className="w-full pl-10 pr-4 py-2 bg-parchment-100 border rounded font-serif outline-none" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /><Search className="absolute left-3 top-2.5 text-parchment-500" size={16} /></div>
              </div>
              {matchedTopics.length === 0 && matchedArticles.length === 0 ? <div className="text-center py-20 opacity-60"><Feather className="mx-auto h-16 w-16 mb-4" /><p className="text-xl font-serif">No scrolls found.</p></div> : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {matchedTopics.map(topic => (
                        <div key={topic.id} onClick={() => openTopicDetail(topic.id)} className="bg-parchment-100 p-6 border border-parchment-300 hover:border-yellow-600 hover:shadow-lg transition-all cursor-pointer rounded-sm">
                            <div className="flex justify-between items-start mb-2"><h3 className="text-2xl font-display font-bold text-parchment-900"><span className="text-xs bg-parchment-300 px-1 rounded mr-2 align-middle">{topic.id}</span>{topic.title}</h3></div>
                            <p className="font-serif text-parchment-700 mb-4 line-clamp-4">{topic.description}</p>
                            <div className="flex justify-between items-center text-sm text-parchment-500"><span className="uppercase text-xs font-bold bg-parchment-200 px-2 py-1 rounded">{topic.category}</span><span className="flex items-center gap-1"><BookOpen size={14} /> {articles.filter(a => a.topicId === topic.id).length} Records</span></div>
                        </div>
                    ))}
                  </div>
              )}
            </div>
          )}

          {view === 'library' && <LibraryView items={libraryItems} currentUser={currentUser} selectedId={selectedLibraryId} onSelect={setSelectedLibraryId} onSaveItem={storage.saveLibraryItem} onDeleteItem={storage.deleteLibraryItem} onNavigateToArticle={navigateToArticle} />}
          {view === 'topic_detail' && currentTopic && (
            <div className="animate-fade-in">
               <button onClick={() => setView('home')} className="mb-6 text-parchment-600 font-serif flex items-center gap-1">← Return</button>
               <div className="mb-8 p-6 bg-parchment-100 border-2 border-parchment-300 rounded-sm">
                 <div className="flex justify-between items-start">
                   <div><div className="flex items-center gap-2 mb-2"><span className="uppercase text-xs font-bold text-yellow-700">{currentTopic.category}</span><span className="text-xs font-bold text-parchment-500 bg-white px-2 rounded">ID: {currentTopic.id}</span></div><h1 className="text-5xl font-display font-bold text-parchment-900">{currentTopic.title}</h1></div>
                   <div className="flex gap-2">
                       {currentUser && currentTopic.authorId === currentUser.id && <button onClick={() => { setEditingTopic(currentTopic); setIsCreatingTopic(true); }} className="bg-parchment-50 text-yellow-700 px-3 py-1 text-xs font-bold rounded flex items-center gap-2 border"><Edit size={14} /> Edit</button>}
                       {currentUser && <button onClick={() => setDeleteTarget({ type: 'topic', id: currentTopic.id, title: currentTopic.title })} className="bg-red-50 text-red-700 px-3 py-1 text-xs font-bold rounded border flex items-center gap-2"><Trash2 size={14} /> Burn</button>}
                   </div>
                 </div>
                 <p className="font-serif text-xl italic text-parchment-600 mt-4 leading-relaxed whitespace-pre-wrap">{currentTopic.description}</p>
                 <div className="mt-6 pt-6 border-t border-parchment-300 flex items-center justify-between"><span className="text-sm">{topicArticles.length} Recorded</span><button onClick={() => { setEditorTopicId(currentTopic.id); setView('editor'); }} className="bg-yellow-700 text-white px-4 py-2 rounded font-bold uppercase text-xs">Add Perspective</button></div>
               </div>
               <div className="space-y-4">
                 {topicArticles.map((article) => (
                    <div key={article.id} onClick={() => navigateToArticle(article.id)} className="bg-white p-6 border border-parchment-300 hover:shadow-md cursor-pointer rounded-sm">
                        <h4 className="text-xl font-bold text-parchment-900 font-display flex items-center gap-2">{article.title}{article.id === canonArticleId && <span className="bg-yellow-100 text-yellow-800 text-[10px] px-2 py-0.5 rounded uppercase font-bold">Canon</span>}</h4>
                        <div className="text-sm text-parchment-600 mt-1 flex items-center gap-2"><span>by <span className="italic">{article.narratorIdentity}</span></span><span>•</span><span><ThumbsUp size={10} className="inline" /> {article.upvotes}</span></div>
                    </div>
                 ))}
               </div>
            </div>
          )}
          {view === 'reading_article' && currentArticle && currentTopic && (
            <ArticleView article={currentArticle} topic={currentTopic} isCanon={currentArticle.id === canonArticleId} userVoteId={userTopicVotes[currentTopic.id]} currentUser={currentUser} canGoBack={navHistory.length > 0} onBack={handleBack} onVote={handleVote} onUpdateVariable={handleUpdateVariable} onFork={(tid) => { setEditorTopicId(tid); setView('editor'); }} onViewVariants={() => setView('topic_detail')} onDelete={(aid) => setDeleteTarget({ type: 'article', id: aid, title: currentArticle.title })} onEdit={(a) => { setEditingArticleId(a.id); setEditorTopicId(a.topicId); setView('editor'); }} onTagClick={(t) => { setActiveTag(t); setView('tag_search'); }} onCitationClick={navigateToArticle} onAddComment={(aid, content) => {}} />
          )}
          {view === 'editor' && editorTopicId && <Editor topic={topics.find(t => t.id === editorTopicId)!} existingArticles={articles} initialArticle={editingArticleId ? articles.find(a => a.id === editingArticleId) : null} onSave={handlePublish} onCancel={() => { if (editingArticleId) setView('reading_article'); else setView('topic_detail'); setEditingArticleId(null); setEditorTopicId(null); }} />}
        </div>
      </main>
    </div>
  );
}

const openTopicDetail = (id: string) => {}; // Placeholder

export default App;
