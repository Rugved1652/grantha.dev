import { dereference } from '@apidevtools/json-schema-ref-parser';
import Ajv2020 from 'ajv/dist/2020.js';
import type { ValidateFunction } from 'ajv';
import Ajv04 from 'ajv-draft-04';
import addFormats from 'ajv-formats';
import swagger2 from '@seriousme/openapi-schema-validator/schemas/v2.0/schema.json' with { type: 'json' };
import openapi30 from '@seriousme/openapi-schema-validator/schemas/v3.0/schema.json' with { type: 'json' };
import openapi31 from '@seriousme/openapi-schema-validator/schemas/v3.1/schema.json' with { type: 'json' };
import openapi32 from '@seriousme/openapi-schema-validator/schemas/v3.2/schema.json' with { type: 'json' };
import { encodeReferences, isLiteral } from './references';
import { str, type Node } from './values';

const schemas = new Map<string, object>([
  ['2.0', swagger2],
  ['3.0', openapi30],
  ['3.1', openapi31],
  ['3.2', openapi32],
]);
const validators = new Map<string, ValidateFunction>();

// Use the versioned structural schemas independently of reference traversal.
// A generic reference walker would follow "$ref" keys inside arbitrary payloads.
const validatorFor = (document: Node) => {
  const version =
    document.swagger === '2.0'
      ? '2.0'
      : (/^(3\.[012])\.\d+(?:-.+)?$/.exec(str(document.openapi))?.[1] ?? '');
  const schema = schemas.get(version);
  if (!schema) throw Error('Expected OpenAPI 3.0, 3.1, 3.2 or Swagger 2.0 with a string version.');
  const cached = validators.get(version);
  if (cached) return cached;
  const options = { strict: false, ownProperties: true };
  const ajv = version === '2.0' || version === '3.0' ? new Ajv04(options) : new Ajv2020(options);
  addFormats(ajv);
  ajv.addFormat('media-range', true);
  const validate = ajv.compile(schema);
  validators.set(version, validate);
  return validate;
};

export const validateDocument = async (document: Node) => {
  const validate = validatorFor(document);
  const copy = structuredClone(document);
  encodeReferences(copy);
  if (!validate(copy)) {
    const issue = validate.errors
      ?.slice(0, 6)
      .map((error) => (error.instancePath || '/') + ' ' + error.message)
      .join('\n');
    throw Error('Invalid OpenAPI document. ' + (issue ?? 'Check its structure and references.'));
  }
  return dereference(copy, {
    resolve: { file: false, http: false },
    resolveExcludedPathMatcher: isLiteral,
    dereference: { circular: true, excludedPathMatcher: isLiteral },
  });
};
