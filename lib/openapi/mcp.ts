import type { Mcp, McpEntry, McpSection, ResourceDetail } from '@/Types/resources.types';
import { jsonContract } from './schema';
import { object, str, type Node } from './values';
import { resolvePreviewSchema } from './explorer';

const methods = {
  tools: 'tools/call',
  resources: 'resources/read',
  prompts: 'prompts/get',
} as const;
const listings = {
  tools: 'tools/list',
  resources: 'resources/list',
  prompts: 'prompts/list',
} as const;

interface Argument {
  name: string;
  label: string;
  required: boolean;
  choices: string[];
}

export interface McpAction {
  section: McpSection;
  index: number;
  method: (typeof methods | typeof listings)[McpSection];
  name: string;
  uri: string;
  fields: Argument[];
  initial: string;
  json: boolean;
}

export const toolContract = (entry: McpEntry, document: Node, input: boolean) => {
  const raw = input ? entry.input : entry.output;
  return jsonContract(raw ? JSON.parse(raw) : undefined, undefined, document, input);
};

const argumentsFor = (entry: McpEntry, section: McpSection, document: Node) => {
  if (section === 'prompts')
    return {
      fields: entry.arguments.map(({ name, title, required }) => ({
        name,
        label: title || name,
        required,
        choices: [],
      })),
      initial: JSON.stringify(
        Object.fromEntries(
          entry.arguments.filter((arg) => arg.example).map((arg) => [arg.name, arg.example])
        )
      ),
      json: false,
    };
  if (section !== 'tools') return { fields: [], initial: '{}', json: false };
  const { schema, json } = toolContract(entry, document, true);
  const raw = entry.input ? object(resolvePreviewSchema(JSON.parse(entry.input), document)) : {};
  const properties = object(raw.properties);
  const inputs = schema?.fields ?? [];
  // Structured arguments stay JSON. Never coerce a number, boolean or
  // nested object through a string field before calling a tool.
  if (
    !inputs.length ||
    inputs.some((field) => field.type !== 'string' || !Object.hasOwn(properties, field.name))
  ) {
    return { fields: [], initial: json && json.startsWith('{') ? json : '{}', json: true };
  }
  const fields = inputs.map(({ name, required, choices }) => ({
    name,
    label: str(object(properties[name]).title) || name,
    required,
    choices,
  }));
  const example = object(
    raw.example ?? (Array.isArray(raw.examples) ? raw.examples[0] : undefined)
  );
  const defaults = inputs.flatMap((field) => {
    const value =
      str(example[field.name]) ||
      field.exampleValue ||
      field.defaultValue ||
      (field.required ? field.choices[0] : undefined);
    return value ? [[field.name, value]] : [];
  });
  return { fields, initial: JSON.stringify(Object.fromEntries(defaults)), json: false };
};

export const mcpActions = (
  mcp: Mcp,
  document: Node,
  selected?: Pick<ResourceDetail, 'section' | 'index'>
): McpAction[] => {
  const actions: McpAction[] = [];
  const lists: McpAction[] = [];
  for (const section of ['tools', 'resources', 'prompts'] as const) {
    if (selected && selected.section !== section) continue;
    mcp[section].forEach((entry, index) => {
      if (selected && selected.index !== index) return;
      actions.push({
        section,
        index,
        name: entry.name,
        uri: entry.uri,
        method: methods[section],
        ...argumentsFor(entry, section, document),
      });
    });
    if (!selected && (mcp[section].length || mcp.capabilities.includes(section)))
      lists.push({
        section,
        index: -1,
        name: '',
        uri: '',
        method: listings[section],
        fields: [],
        initial: '{}',
        json: false,
      });
  }
  return [...actions, ...lists];
};

export const mcpRequest = (action: McpAction, args: Node) => {
  const { method, name, uri } = action;
  const params =
    method === 'tools/call' || method === 'prompts/get'
      ? { name, arguments: args }
      : method === 'resources/read'
        ? { uri }
        : {};
  return { jsonrpc: '2.0', id: 2, method, params };
};
