declare module '*.mdx' {
  export const grantha: import('./content.types').DocumentMetadata;
}

declare module '*.grantha' {
  const files: [string, import('./content.types').DocumentModule][];
  export default files;
}
