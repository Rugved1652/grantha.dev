import { projects, teams, users } from './data';
import { readDemoBody } from './payload';
import { object } from '@/lib/openapi/values';

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const missing = () => json({ error: 'Resource not found.' }, 404);
const invalid = (error = 'Invalid request.') => json({ error }, 400);
const statuses = new Set(users.map((user) => user.status));

const listUsers = (query: URLSearchParams, includeTotal: boolean) => {
  const limit = Number(query.get('limit') ?? (includeTotal ? 2 : 10));
  const cursor = query.get('cursor');
  const status = query.get('status');
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    return invalid('Use a limit between 1 and 100.');
  if (status && !statuses.has(status)) return invalid('Unknown status.');
  const matches = users.filter((user) => !status || user.status === status);
  const offset = cursor ? matches.findIndex((user) => user.id === cursor) + 1 : 0;
  if (cursor && !offset) return invalid('Unknown cursor for these filters.');
  const data = matches.slice(offset, offset + limit);
  return json({
    ...(includeTotal ? { total: matches.length } : {}),
    data,
    next_cursor: offset + limit < matches.length ? data.at(-1)?.id : null,
  });
};

const nonempty = (value: unknown): value is string =>
  typeof value === 'string' && Boolean(value.trim());
export const handleDemo = async (request: Request, path: string[], version: 'v1' | 'v2' = 'v1') => {
  if (path.length > 2) return missing();
  const [resource, id] = path;
  if (resource === 'socket' && !id && request.method === 'GET') {
    const { upgradeDemo } = await import('./upgrade');
    return upgradeDemo(request, version);
  }
  if (resource === 'mcp' && !id) {
    const { handleMcp } = await import('./mcp');
    return handleMcp(request, version);
  }
  if (version === 'v2') {
    if (!['GET', 'POST'].includes(request.method)) return missing();
    if (resource === 'usage' && !id && request.method === 'GET')
      return json({ users: users.length, teams: teams.length, projects: projects.length });
    if (resource !== 'users' && resource !== 'webhooks') return missing();
  }
  const user = users.find((item) => item.id === id);
  const query = new URL(request.url).searchParams;
  const authorized =
    request.headers.get('authorization') === 'Bearer grantha_demo' ||
    request.headers.get('x-api-key') === 'grantha_demo';
  if (request.method === 'GET') {
    switch (resource) {
      case 'users':
        return id ? (user ? json(user) : missing()) : listUsers(query, version === 'v2');
      case 'teams': {
        const team = teams.find((item) => item.id === id);
        return id ? (team ? json(team) : missing()) : json(teams);
      }
      case 'projects': {
        const team = query.get('team_id');
        const project = projects.find((item) => item.id === id);
        return id
          ? project
            ? json(project)
            : missing()
          : json(projects.filter((item) => !team || item.team_id === team));
      }
      case 'webhooks':
        if (id) return missing();
        return authorized
          ? json([
              {
                id: 'wh_01',
                url: new URL('/sandbox/' + version + '/webhooks/test', request.url).href,
              },
            ])
          : json({ error: 'Invalid sandbox token.' }, 401);
      case 'events':
        if (
          !authorized &&
          (request.headers.has('authorization') || request.headers.has('x-api-key'))
        )
          return json({ error: 'Invalid sandbox token.' }, 401);
        return id ? missing() : json([{ type: 'user.created', user_id: users[0].id }]);
      default:
        return missing();
    }
  }
  if (resource === 'users' && id && request.method === 'DELETE')
    return user ? new Response(null, { status: 204 }) : missing();
  const receiveWebhook = request.method === 'POST' && resource === 'webhooks' && id === 'test';
  const create = request.method === 'POST' && !id && (resource === 'users' || resource === 'teams');
  const update = request.method === 'PATCH' && resource === 'users' && !!id;
  if (!receiveWebhook && !create && !update) return missing();
  const data = await readDemoBody(request);
  if (data instanceof Response) return data;
  const body = object(data);
  if (receiveWebhook) {
    if (body.type !== 'user.created' || !nonempty(body.id) || !nonempty(body.user_id))
      return invalid('Include an event id, user_id and type user.created.');
    return json(
      {
        accepted: true,
        event_id: body.id,
        user_id: body.user_id,
        received_at: new Date().toISOString(),
      },
      202
    );
  }
  const { name, email, status } = body;
  if (create) {
    if (!nonempty(name)) return invalid('A name is required.');
    if (resource === 'teams') return json({ id: 'tm_preview', name, members: 0 }, 201);
    if (resource === 'users') {
      if (!nonempty(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return invalid('Provide a valid email.');
      return json(
        { id: 'usr_preview', name, email, status: 'invited', created_at: new Date().toISOString() },
        201
      );
    }
  }
  if (update) {
    if (!user) return missing();
    if (name === undefined && status === undefined) return invalid('Provide a name or status.');
    if (name !== undefined && !nonempty(name)) return invalid('Invalid name.');
    if (status !== undefined && (!nonempty(status) || !statuses.has(status)))
      return invalid('Invalid status.');
    return json({ ...user, name: name ?? user.name, status: status ?? user.status });
  }
  return missing();
};
