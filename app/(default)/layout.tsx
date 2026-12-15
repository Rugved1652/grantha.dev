import type { ReactNode } from 'react';
import { SiteLayout, siteMetadata } from '@/containers/Sections/SiteLayout';
import { settings } from '@/lib/settings';

export const generateMetadata = () => siteMetadata(settings.base);
const DefaultLayout = ({ children }: { children: ReactNode }) => (
  <SiteLayout edition={settings.base}>{children}</SiteLayout>
);
export default DefaultLayout;
