import { jwtFalso } from '../support/commands';

describe('Flujo crítico 1: Autenticación de usuario', () => {
  it('permite registrarse y entra al panel principal (happy path)', () => {
    const token = jwtFalso({ id: 'u1', email: 'nuevo@praxis.dev', role: 'user' });

    cy.intercept('POST', '**/auth/register', {
      statusCode: 201,
      body: { access_token: token },
    }).as('registro');
    cy.intercept('GET', '**/users/*', {
      statusCode: 200,
      body: { id: 'u1', email: 'nuevo@praxis.dev', firstName: 'Ana' },
    });
    cy.intercept('GET', '**/interviews', { statusCode: 200, body: [] });
    cy.intercept('GET', '**/catalogs/**', {
      statusCode: 200,
      body: { data: [], meta: { total: 0, page: 1, limit: 100, totalPages: 0 } },
    });

    cy.visit('/registro');
    cy.get('input[placeholder="Ana"]').type('Ana');
    cy.get('input[placeholder="Garcia"]').type('García');
    cy.get('input[placeholder="tu@email.com"]').type('nuevo@praxis.dev');
    cy.get('input[placeholder="Mínimo 6 caracteres"]').type('secreta123');
    cy.contains('button', 'Crear Cuenta').click();

    cy.wait('@registro').its('request.body').should('include', { email: 'nuevo@praxis.dev' });
    cy.url().should('include', '/dashboard');
    cy.contains('Mi Dashboard').should('be.visible');
  });

  it('muestra un error y no avanza con credenciales inválidas (escenario de error)', () => {
    cy.intercept('POST', '**/auth/login', {
      statusCode: 401,
      body: { message: 'Credenciales inválidas' },
    }).as('login');

    cy.visit('/login');
    cy.get('input[placeholder="tu@email.com"]').type('malo@praxis.dev');
    cy.get('input[placeholder="********"]').type('incorrecta');
    cy.contains('button', 'Iniciar Sesión').click();

    cy.wait('@login');
    cy.get('[role="alert"]').should('contain', 'Credenciales inválidas');
    cy.url().should('include', '/login');
  });
});
