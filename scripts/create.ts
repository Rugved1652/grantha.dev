import { createProject } from '../packages/create-grantha/src/create';
import { makeStarter } from './template';

const [folder, spec, ...extra] = process.argv.slice(2);
try {
  if (!folder || extra.length)
    throw Error('Usage: npm run create -- ../my-docs [path/to/openapi.yaml]');
  const target = await createProject(await makeStarter(), folder, spec);
  console.log('Created', target);
  console.log('Run npm ci and npm run dev in that folder.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
