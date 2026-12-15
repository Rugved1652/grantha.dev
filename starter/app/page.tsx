import { Documentation, documentMetadata } from '@/containers/Sections/Documentation';
import { settings } from '@/lib/settings';

const home = { edition: settings.base, path: [] };

export const generateMetadata = () => documentMetadata(home);
const HomePage = () => <Documentation {...home} />;
export default HomePage;
