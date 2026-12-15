import { handleDemo } from '@/lib/demo/handler';

const handler = async (request, context) => {
  if (process.env.GRANTHA_DEMO !== 'true') return new Response(null, { status: 404 });
  return handleDemo(request, (await context.params).path);
};
export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
