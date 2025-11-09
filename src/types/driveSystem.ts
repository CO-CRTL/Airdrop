export interface DriveFile {
  id: string;
  userId: string;
  name: string;
  type: 'document' | 'spreadsheet' | 'presentation' | 'image' | 'video' | 'audio' | 'pdf' | 'website' | 'other';
  size: number; // in bytes
  content: string; // File content or URL
  mimeType: string;
  isPublic: boolean;
  isShared: boolean;
  sharedWith: string[]; // User IDs
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  lastAccessedAt: Date;
  websiteUrl?: string; // URL for website type documents
}

export interface DriveFolder {
  id: string;
  userId: string;
  name: string;
  parentId?: string; // For nested folders
  isPublic: boolean;
  isShared: boolean;
  sharedWith: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DriveDocument {
  id: string;
  userId: string;
  title: string;
  content: string;
  type: 'text' | 'markdown' | 'html' | 'website';
  isPublic: boolean;
  isShared: boolean;
  sharedWith: string[];
  version: number;
  lastEditedBy: string;
  createdAt: Date;
  updatedAt: Date;
  lastAccessedAt: Date;
  // Enhanced features
  tags: string[];
  folderId?: string;
  downloadCount: number;
  collaborationMode: 'none' | 'view' | 'comment' | 'edit';
  comments: DriveComment[];
  history: DriveVersion[];
  exportFormats: ('pdf' | 'docx' | 'txt' | 'html' | 'md')[];
  handInStatus?: 'draft' | 'submitted' | 'graded';
  handInTo?: string; // Assignment/teacher ID
  handInDeadline?: Date;
  websiteUrl?: string; // URL for website type documents
}

export interface DriveSpreadsheet {
  id: string;
  userId: string;
  name: string;
  data: any[][]; // 2D array of cell data
  formulas: { [key: string]: string }; // Cell formulas
  styles: { [key: string]: any }; // Cell styles
  isPublic: boolean;
  isShared: boolean;
  sharedWith: string[];
  version: number;
  lastEditedBy: string;
  createdAt: Date;
  updatedAt: Date;
  lastAccessedAt: Date;
  // Enhanced features
  tags: string[];
  folderId?: string;
  downloadCount: number;
  collaborationMode: 'none' | 'view' | 'comment' | 'edit';
  comments: DriveComment[];
  history: DriveVersion[];
  exportFormats: ('xlsx' | 'csv' | 'pdf' | 'html')[];
  charts: DriveChart[];
  filters: DriveFilter[];
  handInStatus?: 'draft' | 'submitted' | 'graded';
  handInTo?: string; // Assignment/teacher ID
  handInDeadline?: Date;
}

export interface DrivePresentation {
  id: string;
  userId: string;
  title: string;
  slides: DriveSlide[];
  theme: string;
  isPublic: boolean;
  isShared: boolean;
  sharedWith: string[];
  version: number;
  lastEditedBy: string;
  createdAt: Date;
  updatedAt: Date;
  lastAccessedAt: Date;
  // Enhanced features
  tags: string[];
  folderId?: string;
  downloadCount: number;
  collaborationMode: 'none' | 'view' | 'comment' | 'edit';
  comments: DriveComment[];
  history: DriveVersion[];
  exportFormats: ('pptx' | 'pdf' | 'html' | 'images')[];
  handInStatus?: 'draft' | 'submitted' | 'graded';
  handInTo?: string; // Assignment/teacher ID
  handInDeadline?: Date;
  // Presentation specific
  slideTransitions: DriveTransition[];
  masterSlides: DriveMasterSlide[];
  notes: string;
}

export interface DriveSlide {
  id: string;
  title: string;
  content: string;
  backgroundImage?: string;
  animations: DriveAnimation[];
  order: number;
}

export interface DriveAnimation {
  id: string;
  type: 'fade' | 'slide' | 'zoom' | 'bounce';
  duration: number;
  delay: number;
  element: string; // Element selector
}

export interface DriveShare {
  id: string;
  fileId: string;
  fileType: 'file' | 'folder' | 'document' | 'spreadsheet' | 'presentation';
  sharedBy: string;
  sharedWith: string[];
  permissions: 'view' | 'edit' | 'admin';
  expiresAt?: Date;
  createdAt: Date;
}

export interface DriveActivity {
  id: string;
  userId: string;
  fileId: string;
  fileType: string;
  action: 'created' | 'updated' | 'deleted' | 'shared' | 'viewed' | 'downloaded';
  details: string;
  timestamp: Date;
}

export interface DriveStorage {
  userId: string;
  totalSpace: number; // in bytes
  usedSpace: number; // in bytes
  availableSpace: number; // in bytes
  fileCount: number;
  folderCount: number;
  lastUpdated: Date;
}

export interface DriveTemplate {
  id: string;
  name: string;
  description: string;
  type: 'document' | 'spreadsheet' | 'presentation';
  category: string;
  content: any; // Template content
  isPublic: boolean;
  isOfficial: boolean;
  downloads: number;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

// Enhanced collaboration interfaces
export interface DriveComment {
  id: string;
  userId: string;
  userName: string;
  content: string;
  position?: { slideId?: string; cellId?: string; paragraphId?: string };
  resolved: boolean;
  createdAt: Date;
  updatedAt: Date;
  replies: DriveComment[];
}

export interface DriveVersion {
  id: string;
  version: number;
  userId: string;
  userName: string;
  changes: string;
  content: any; // Snapshot of content at this version
  createdAt: Date;
}

export interface DriveChart {
  id: string;
  type: 'line' | 'bar' | 'pie' | 'scatter' | 'area';
  title: string;
  dataRange: string; // e.g., "A1:C10"
  position: { x: number; y: number; width: number; height: number };
  options: any;
}

export interface DriveFilter {
  id: string;
  column: string;
  type: 'text' | 'number' | 'date' | 'dropdown';
  criteria: any;
  isActive: boolean;
}

export interface DriveTransition {
  id: string;
  fromSlideId: string;
  toSlideId: string;
  type: 'fade' | 'slide' | 'zoom' | 'flip' | 'dissolve';
  duration: number;
  direction?: 'left' | 'right' | 'up' | 'down';
}

export interface DriveMasterSlide {
  id: string;
  name: string;
  layout: any;
  background: string;
  fonts: any;
  colors: any;
}

// Document type aliases for clarity
export type DriveShow = DrivePresentation;
export type DriveType = DriveDocument;
export type DriveSpread = DriveSpreadsheet;

// Universal download interface
export interface DriveDownload {
  id: string;
  documentId: string;
  documentType: 'document' | 'spreadsheet' | 'presentation';
  format: string;
  url: string;
  expiresAt: Date;
  downloadCount: number;
  isPublic: boolean;
  createdAt: Date;
}

// Hand-in system interface
export interface DriveHandIn {
  id: string;
  documentId: string;
  documentType: 'document' | 'spreadsheet' | 'presentation';
  assignmentId: string;
  studentId: string;
  teacherId: string;
  status: 'draft' | 'submitted' | 'graded' | 'returned';
  submittedAt?: Date;
  gradedAt?: Date;
  grade?: number;
  feedback?: string;
  deadline: Date;
  createdAt: Date;
  updatedAt: Date;
}
