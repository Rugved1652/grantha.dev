import { openInbox } from '@/website/inbox/database';
import { receiveRequest } from '@/website/inbox/handler';

export const runtime = 'nodejs';

let inbox: ReturnType<typeof openInbox> | undefined;
const getInbox = () => {
  inbox ??= openInbox().catch((error: unknown) => {
    inbox = undefined;
    throw error;
  });
  return inbox;
};

export const POST = (request: Request) => receiveRequest(request, getInbox);
