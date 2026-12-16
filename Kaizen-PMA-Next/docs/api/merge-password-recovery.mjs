import { readFile, writeFile } from 'node:fs/promises';

const target = new URL('./openapi.json', import.meta.url);
const document = JSON.parse(await readFile(target, 'utf8'));

function body(properties) {
  return {
    required: true,
    content: {
      'application/json': {
        schema: { type: 'object', required: Object.keys(properties), properties },
      },
    },
  };
}

for (const scope of ['public', 'staff']) {
  const prefix = `/auth/${scope}/recovery`;
  const security = [{ csrf: [], ...(scope === 'staff' ? { staffGate: [] } : {}) }];
  const staffResponses = scope === 'staff' ? { 404: { description: 'Private staff gateway required' } } : {};

  document.paths[`${prefix}/request`] = {
    post: {
      summary: `Request a one-time email reset code for a ${scope} account`,
      security,
      requestBody: body({
        identifier: {
          type: 'string',
          maxLength: 254,
          description: scope === 'staff' ? 'Staff email' : 'Public account email or registered international phone',
        },
      }),
      responses: {
        202: { description: 'Accepted for both known and unknown account identifiers' },
        400: { description: 'Invalid identifier' },
        403: { description: 'CSRF failed' },
        429: { description: 'Delivery queue busy' },
        503: { description: 'Recovery email unavailable' },
        ...staffResponses,
      },
    },
  };

  const password = { type: 'string', minLength: 12, maxLength: 72, writeOnly: true };
  document.paths[`${prefix}/complete`] = {
    post: {
      summary: `Set a new ${scope} password using the emailed code`,
      security,
      requestBody: body({
        code: { type: 'string', pattern: '^[A-Za-z0-9_-]{43}$', writeOnly: true },
        password,
        confirmPassword: password,
      }),
      responses: {
        204: { description: 'Password updated' },
        400: { description: 'Invalid code or password' },
        403: { description: 'CSRF failed' },
        ...staffResponses,
      },
    },
  };
}

delete document.paths['/auth/public/password/reset'];

for (const action of ['request', 'verify']) {
  const operation = document.paths[`/auth/public/otp/${action}`]?.post;
  if (!operation) continue;
  operation.summary = action === 'request' ? 'Request a public signup OTP' : 'Verify a public signup OTP';
  const purpose = operation.parameters?.find(parameter => parameter.name === 'purpose');
  if (purpose?.schema) {
    purpose.schema.enum = ['signup'];
    purpose.description = 'Public registration verification.';
  }
}

await writeFile(target, JSON.stringify(document, null, 2) + '\n');