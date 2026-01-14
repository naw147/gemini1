
export type Category = 'History' | 'Nature' | 'Culture' | 'Character';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Revision {
  id: string;
  timestamp: string;
  authorName: string;
  contentSnapshot: string; 
}

export interface VariableBlock {
  type: 'variable';
  value: number;
  var_id: string;
  label: string;
  lastEditedBy?: string;
}

export interface TextBlock {
  type: 'text';
  value: string;
}

export interface ImageBlock {
  type: 'image';
  url: string;
  caption: string;
}

export interface CitationBlock {
  type: 'citation';
  refId: string;   
  refTitle: string; 
  label?: string;   
}

export interface FootnoteBlock {
  type: 'footnote';
  content: string; 
  refId?: string;  
  label?: string;  
}

export type ContentBlock = VariableBlock | TextBlock | ImageBlock | CitationBlock | FootnoteBlock;

export interface Article {
  id: string;
  topicId: string;
  title: string;
  authorId: string;
  narratorIdentity: string; 
  preface: string; 
  content: ContentBlock[];
  references: string; 
  upvotes: number;
  createdAt: string;
  tags: string[];
  comments: Comment[];
  history: Revision[]; 
}

export interface Topic {
  id: string;
  title: string;
  category: Category;
  description: string;
  authorId?: string;
  skullVotes: string[]; 
}

export interface InfoBlock {
  label: string;
  content: string;
}

export interface IntroContent {
  fundamentals: string;
  compass: string;
  laws: string;
  gameRules: string;
}

export interface GlobalContent {
  info: InfoBlock[]; 
  intro: IntroContent;
}

export type LibraryCategory = 'LOCATIONS' | 'BESTIARY' | 'THE FIGURES' | 'ARTS & ARTIFACTS';

export interface LibraryItem {
  id: string;
  category: LibraryCategory;
  name: string;
  description: string;
  imageUrl?: string;
  linkedArticleIds?: string[]; 
}

export const getScore = (article: Article) => article.upvotes;
