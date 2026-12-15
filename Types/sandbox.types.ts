export interface Draft {
  server: number;
  variables: Record<string, string>;
  example: number;
  files: Record<string, File | undefined>;
  parts: Record<string, string>;
  fields: Record<string, string>;
  auth: number;
  selectedAuth?: boolean;
  secrets: Record<string, string>;
  content: number;
  body: string;
}

export interface PreparedRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string | FormData | File;
}

export interface Timing {
  id: number;
  duration: number;
  headersTime: number;
  bytes: number;
  status: number;
}

export interface Result extends Omit<Timing, 'id'> {
  text: string;
  headers: Record<string, string>;
  truncated: boolean;
  binary?: Blob;
}
