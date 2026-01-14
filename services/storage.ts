
import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  updateDoc, 
  onSnapshot, 
  query, 
  where,
  QuerySnapshot,
  DocumentData,
  DocumentSnapshot,
  QueryDocumentSnapshot
} from "firebase/firestore";
import { db } from './firebase';
import { Article, Topic, User, GlobalContent, LibraryItem } from '../types';

const COLLECTIONS = {
  TOPICS: 'topics',
  ARTICLES: 'articles',
  USERS: 'users',
  GLOBAL: 'global_config',
  LIBRARY: 'library'
};

const DEFAULT_GLOBAL: GlobalContent = {
  info: [
    { label: 'Chronicle Status', content: 'The archives are currently stable.' },
    { label: 'Master Scribe', content: 'Overseeing the subjective truths.' },
    { label: 'Last Convergence', content: 'Occurred during the era of shadows.' }
  ],
  intro: {
    fundamentals: 'The world is breathing, changing with every word written...',
    compass: 'We write not to define a single truth, but to explore the many folds of existence.',
    laws: '1. Fragile, 2. Cyclical, 3. Corrupt, 4. Interconnected, 5. Uncertain.',
    gameRules: 'Respect the flow of time. Do not overwrite canon without consensus.'
  }
};

let connectionErrorHandler: ((errorType: 'API_DISABLED' | 'RULES_DENIED' | null) => void) | null = null;

const handleFirestoreError = (error: any, context: string) => {
  console.error(`Firestore Error [${context}]:`, error);
  const errorMessage = error.message || "";
  if (errorMessage.includes("disabled")) {
    connectionErrorHandler?.('API_DISABLED');
  } else if (error.code === 'permission-denied') {
    connectionErrorHandler?.('RULES_DENIED');
  }
};

export const storage = {
  onConnectionError: (handler: (errorType: 'API_DISABLED' | 'RULES_DENIED' | null) => void) => {
    connectionErrorHandler = handler;
  },

  subscribeTopics: (callback: (topics: Topic[]) => void) => {
    return onSnapshot(collection(db, COLLECTIONS.TOPICS), (snapshot: QuerySnapshot<DocumentData>) => {
      connectionErrorHandler?.(null);
      callback(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Topic[]);
    }, (e) => handleFirestoreError(e, "subscribeTopics"));
  },

  subscribeArticles: (callback: (articles: Article[]) => void) => {
    return onSnapshot(collection(db, COLLECTIONS.ARTICLES), (snapshot: QuerySnapshot<DocumentData>) => {
      callback(snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
        history: doc.data().history || [],
        comments: doc.data().comments || []
      })) as Article[]);
    }, (e) => handleFirestoreError(e, "subscribeArticles"));
  },

  subscribeGlobal: (callback: (content: GlobalContent) => void) => {
    const globalDoc = doc(db, COLLECTIONS.GLOBAL, 'main');
    return onSnapshot(globalDoc, (snapshot: DocumentSnapshot<DocumentData>) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as GlobalContent);
      } else {
        setDoc(globalDoc, DEFAULT_GLOBAL).catch(e => handleFirestoreError(e, "initGlobal"));
        callback(DEFAULT_GLOBAL);
      }
    }, (e) => handleFirestoreError(e, "subscribeGlobal"));
  },

  subscribeLibrary: (callback: (items: LibraryItem[]) => void) => {
    return onSnapshot(collection(db, COLLECTIONS.LIBRARY), (snapshot: QuerySnapshot<DocumentData>) => {
      callback(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as LibraryItem[]);
    }, (e) => handleFirestoreError(e, "subscribeLibrary"));
  },

  saveTopic: async (topic: Topic) => {
    try { await setDoc(doc(db, COLLECTIONS.TOPICS, topic.id), topic); } 
    catch (e) { handleFirestoreError(e, "saveTopic"); }
  },

  deleteTopic: async (topicId: string) => {
    try {
      await deleteDoc(doc(db, COLLECTIONS.TOPICS, topicId));
      const q = query(collection(db, COLLECTIONS.ARTICLES), where("topicId", "==", topicId));
      const querySnapshot = await getDocs(q);
      await Promise.all(querySnapshot.docs.map(d => deleteDoc(d.ref)));
    } catch (e) { handleFirestoreError(e, "deleteTopic"); }
  },

  saveArticle: async (article: Article) => {
    try { await setDoc(doc(db, COLLECTIONS.ARTICLES, article.id), article); } 
    catch (e) { handleFirestoreError(e, "saveArticle"); }
  },

  deleteArticle: async (articleId: string) => {
    try { await deleteDoc(doc(db, COLLECTIONS.ARTICLES, articleId)); } 
    catch (e) { handleFirestoreError(e, "deleteArticle"); }
  },

  updateArticleVotes: async (articleId: string, newUpvotes: number) => {
    try { await updateDoc(doc(db, COLLECTIONS.ARTICLES, articleId), { upvotes: newUpvotes }); } 
    catch (e) { handleFirestoreError(e, "updateVotes"); }
  },

  saveUser: async (user: User) => {
    try {
      await setDoc(doc(db, COLLECTIONS.USERS, user.id), user);
      return user;
    } catch (e) { handleFirestoreError(e, "saveUser"); throw e; }
  },

  getUserByEmail: async (email: string): Promise<User | undefined> => {
    try {
      const q = query(collection(db, COLLECTIONS.USERS), where("email", "==", email));
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty ? querySnapshot.docs[0].data() as User : undefined;
    } catch (e) { handleFirestoreError(e, "getUser"); return undefined; }
  },

  saveLibraryItem: async (item: LibraryItem) => {
    try { await setDoc(doc(db, COLLECTIONS.LIBRARY, item.id), item); } 
    catch (e) { handleFirestoreError(e, "saveLibrary"); }
  },

  deleteLibraryItem: async (itemId: string) => {
    try { await deleteDoc(doc(db, COLLECTIONS.LIBRARY, itemId)); } 
    catch (e) { handleFirestoreError(e, "deleteLibrary"); }
  }
};
