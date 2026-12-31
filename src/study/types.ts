export type Kind = 'article' | 'activity' | 'project' | 'video';
export type Summary = {
  id: string;
  week: number;
  title: string;
  kind: Kind;
  ready: boolean;
  pages: { title: string; activities: string[] }[];
  published?: boolean;
  video?: string;
};
export type Catalog = {
  title: string;
  weeks: string[];
  items: Summary[];
  progress: { item: string; done: number; page: number; changed: number }[];
};
export type Lab = {
  type: 'lab';
  mode: string;
  title: string;
  options?: string[];
  fields?: string[];
  targets?: number[];
  tolerance?: number;
  notes?: string;
  rows?: string[][];
  goal?: number;
  prompt?: string;
  answer?: number;
  why?: string;
  correct?: number[];
  config?: Record<string, string>;
  values?: number[][];
  names?: string[];
};
export type Block =
  | Lab
  | {
      type: 'p' | 'li' | 'h' | 'out' | 'math' | 'code' | 'file' | 'img' | 'table' | 'project';
      text: string;
      rich?: [string, string][];
      media?: string;
      width?: number;
      height?: number;
      rows?: string[][];
      link?: string;
    };
export type Reading = Omit<Summary, 'pages'> & {
  pages: { title: string; blocks: Block[] }[];
  images: Record<string, string>;
  downloads: Record<string, string>;
};
