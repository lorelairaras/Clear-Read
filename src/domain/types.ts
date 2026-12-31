/** Shared data contracts. Anything stored on the device uses these shapes. */

export const DOCUMENT_FORMATS = ['pdf', 'docx', 'text', 'markdown', 'image'] as const;
export type DocumentFormat = (typeof DOCUMENT_FORMATS)[number];

export type Language = 'en' | 'fil' | 'mixed' | 'unknown';

/** Processing states. Allowed moves between them are listed in state.ts. */
export type DocumentState =
  | 'queued'
  | 'extracting'
  | 'ocr'
  | 'ready'
  | 'needs_review'
  | 'failed'
  | 'cancelled';

/**
 * How well one page was read.
 * blank: nothing on the page. unread: something is there, but no text came out.
 */
export type PageStatus = 'read' | 'uncertain' | 'unread' | 'blank';
export type PageMethod = 'text-layer' | 'ocr' | 'direct' | 'corrected';

export interface PageRecord {
  number: number;
  /** Light Markdown: "# " headings, "- " list items, "| " table rows, blank line between paragraphs. */
  text: string;
  status: PageStatus;
  method: PageMethod;
  /** Words the text recognizer was unsure of. Empty when text came straight from the file. */
  uncertainWords: string[];
}

export interface DocumentRecord {
  id: string;
  title: string;
  fileName: string;
  format: DocumentFormat;
  mimeType: string;
  size: number;
  contentHash: string;
  /** True when page numbers are real pages of the file. Otherwise they are parts made for reading. */
  hasRealPages: boolean;
  currentVersion: number;
  pageCount: number;
  language: Language;
  state: DocumentState;
  /** Changes on every processing run, so late results from an old run can be ignored. */
  jobId: string | null;
  progress: { done: number; total: number } | null;
  errorCode: string | null;
  warnings: string[];
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string | null;
  favorite: boolean;
  archived: boolean;
  tags: string[];
  sample: boolean;
}

export type VersionReason = 'import' | 'reprocessed' | 'corrected';

/** Text as it was read or corrected. Versions are only ever added, never rewritten. */
export interface VersionRecord {
  documentId: string;
  version: number;
  reason: VersionReason;
  note: string;
  createdAt: string;
  pages: PageRecord[];
}

export interface FileRecord {
  documentId: string;
  /** Plain bytes, because Safari's private windows refuse to store Blob objects. */
  bytes: ArrayBuffer;
  type: string;
}

export type SegmentKind = 'heading' | 'text' | 'item' | 'row';

/** One sentence (or heading, or table row) that explanations can point back to. */
export interface Segment {
  id: string;
  page: number;
  block: number;
  kind: SegmentKind;
  level: number;
  text: string;
  section: string;
}

export interface PositionRecord {
  documentId: string;
  version: number;
  page: number;
  segmentId: string | null;
  view: ReadingView;
  updatedAt: string;
}

export type ReadingView = 'original' | 'compare' | 'simplified';

export type MarkKind = 'bookmark' | 'note' | 'highlight';

export interface MarkRecord {
  id: string;
  documentId: string;
  version: number;
  page: number;
  segmentId: string;
  /** Copied from the source so the mark still makes sense after a correction. */
  quote: string;
  kind: MarkKind;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export const REPORT_KINDS = [
  'wrong-text',
  'wrong-meaning',
  'missing-condition',
  'wrong-translation',
  'wrong-source',
  'confusing',
  'accessibility',
  'other',
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export interface ReportRecord {
  id: string;
  documentId: string;
  version: number;
  segmentId: string | null;
  kind: ReportKind;
  comment: string;
  /** Only filled in when the reader ticks the box to include the passage. */
  source: string | null;
  shown: string | null;
  createdAt: string;
}

export interface ModelExplanationRecord {
  id: string;
  documentId: string;
  version: number;
  page: number;
  block: number;
  language: 'en' | 'fil';
  claims: CheckedClaim[];
  model: string;
  promptVersion: string;
  createdAt: string;
}

export interface CheckedClaim {
  claim: string;
  sourceSegmentIds: string[];
  /** Automated checks only. "passed" never means a person reviewed it. */
  status: 'passed' | 'uncertain';
  problems: MeaningProblem[];
}

export type MeaningProblem =
  | 'number'
  | 'address'
  | 'unit'
  | 'negation'
  | 'obligation'
  | 'permission'
  | 'advice'
  | 'condition'
  | 'exception'
  | 'limit'
  | 'time'
  | 'name'
  | 'uncertainty'
  | 'source';
