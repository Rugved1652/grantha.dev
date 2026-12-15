import Markdown from 'react-markdown';

export const Description = ({ children }: { children: string }) =>
  children ? (
    <div className="description">
      <Markdown skipHtml disallowedElements={['img']}>
        {children}
      </Markdown>
    </div>
  ) : null;
