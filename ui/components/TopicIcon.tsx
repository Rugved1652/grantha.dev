import { createElement } from 'react';
import {
  BookOpen,
  Rocket,
  Braces,
  FilePenLine,
  Palette,
  PanelsTopLeft,
  CloudUpload,
  KeyRound,
  Layers,
  Users,
  Boxes,
  Folder,
  Webhook,
  Activity,
  Radio,
  Languages,
  GitBranch,
  History,
  CodeXml,
  FileJson,
  Workflow,
  Database,
  MessageSquareText,
  Wrench,
  Plug,
  FileText,
  CircleAlert,
  type LucideIcon,
} from 'lucide-react';

// Keep the bundle small. Register just the Lucide icons used by the docs.
const icons: Record<string, LucideIcon> = {
  BookOpen,
  Rocket,
  Braces,
  FilePenLine,
  Palette,
  PanelsTopLeft,
  CloudUpload,
  KeyRound,
  Layers,
  Users,
  Boxes,
  Folder,
  Webhook,
  Activity,
  Radio,
  FileText,
  CircleAlert,
  Languages,
  GitBranch,
  History,
  CodeXml,
  FileJson,
  Workflow,
  Database,
  MessageSquareText,
  Wrench,
  Plug,
};

const normalize = (value: string) => value.toLowerCase().replace(/[ _-]/g, '');
const topics = new Map<string, LucideIcon>([
  ...Object.entries(icons).map(([name, icon]) => [normalize(name), icon] as const),
  ['teams', Boxes],
  ['projects', Folder],
  ['webhooks', Webhook],
  ['events', Activity],
  ['quickstart', Rocket],
  ['openapi', Braces],
  ['connectopenapi', Braces],
  ['writingmdx', FilePenLine],
  ['writemdxguides', FilePenLine],
  ['vayuui', PanelsTopLeft],
  ['vayuuinmdx', PanelsTopLeft],
  ['customize', Palette],
  ['customizethesite', Palette],
  ['deployment', CloudUpload],
  ['deployyourdocs', CloudUpload],
  ['introduction', BookOpen],
  ['authentication', KeyRound],
  ['pagination', Layers],
  ['errors', CircleAlert],
  ['versions', GitBranch],
  ['localization', Languages],
  ['changelog', History],
]);

export const TopicIcon = ({
  name,
  label,
  fallback = FileText,
  size = 16,
}: {
  name: string;
  label?: string;
  fallback?: LucideIcon;
  size?: number;
}) => {
  return createElement(
    topics.get(normalize(name)) ?? (label ? topics.get(normalize(label)) : undefined) ?? fallback,
    { size, 'aria-hidden': true }
  );
};
