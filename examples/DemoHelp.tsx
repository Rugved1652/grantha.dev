import type { ReactNode } from 'react';

export const DemoHelp = ({ topic, children }: { topic: string; children?: ReactNode }) => {
  if (process.env.GRANTHA_DEMO !== 'true') return null;
  switch (topic) {
    case 'authentication':
      return (
        <>
          <p>
            Open the webhook list and use <code>grantha_demo</code> as a bearer token or an API key.
            A different value returns <code>401</code>.
          </p>
          {children}
        </>
      );
    case 'pagination':
      return (
        <>
          <p>
            Try a limit of <code>2</code> on the users endpoint and pass the returned{' '}
            <code>next_cursor</code> on your second request.
          </p>
          {children}
        </>
      );
    default:
      return (
        <p>The local sandbox uses sample records. You can try writes without saving changes.</p>
      );
  }
};
