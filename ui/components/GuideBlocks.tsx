import { Children, isValidElement, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { Alert, type AlertVariant } from './Alert';
import { TabGroup, type GuideTabProps } from './GuideInteractions';

const icons = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

interface NoteProps {
  type?: AlertVariant;
  title?: string;
  children: ReactNode;
}

export const Note = ({ type = 'info', title, children }: NoteProps) => {
  if (!Object.hasOwn(icons, type)) throw Error('Unknown Note type: ' + type);
  const Icon = icons[type];
  return (
    <Alert className="note" variant={type} role="note" aria-live="off">
      <Alert.Icon variant={type}>
        <Icon size={18} />
      </Alert.Icon>
      <Alert.Content className="pr-0 min-w-0">
        {title && <Alert.Title>{title}</Alert.Title>}
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
};

export const Tab = ({ children }: GuideTabProps) => <>{children}</>;

export const GuideTabs = ({
  label = 'Examples',
  children,
}: {
  label?: string;
  children: ReactNode;
}) => {
  const items: GuideTabProps[] = [];
  const titles = new Set<string>();
  Children.forEach(children, (child) => {
    if (child == null || (typeof child === 'string' && !child.trim())) return;
    if (
      !isValidElement<GuideTabProps>(child) ||
      child.type !== Tab ||
      typeof child.props.title !== 'string'
    )
      throw Error('Each child of <Tabs> must be a <Tab title="...">.');
    const title = child.props.title.trim();
    if (!title || titles.has(title)) throw Error('Each <Tab> needs a unique, non-empty title.');
    titles.add(title);
    items.push({ title, children: child.props.children });
  });
  if (!items.length) throw Error('Add at least one <Tab> to <Tabs>.');
  return <TabGroup label={label} items={items} />;
};
