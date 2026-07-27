const TOKEN_KEY = 'sim_token';

function base64url(objeto: object): string {
  return btoa(JSON.stringify(objeto))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function jwtFalso(
  payload: Record<string, unknown> = { id: 'u1', email: 'demo@praxis.dev', role: 'user' },
): string {
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(payload)}.firma-de-prueba`;
}

declare global {
  namespace Cypress {
    interface Chainable {
      visitAutenticado(path: string, payload?: Record<string, unknown>): Chainable<void>;
    }
  }
}

Cypress.Commands.add('visitAutenticado', (path: string, payload?: Record<string, unknown>) => {
  const token = jwtFalso(payload);
  cy.visit(path, {
    onBeforeLoad(win) {
      win.localStorage.setItem(TOKEN_KEY, token);
    },
  });
});

export {};
