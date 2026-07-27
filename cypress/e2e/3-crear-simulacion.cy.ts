const ENTREVISTA = {
  _id: 'int1',
  user_id: 'u1',
  status: 'in_progress',
  config: {
    interview_type: 'technical',
    target_role: 'backend',
    seniority: 'junior',
    technologies: ['NestJS'],
  },
  chat_history: [
    { sequence: 1, sender: 'ai', content: 'Explica el concepto de inyección de dependencias en NestJS.' },
  ],
};

describe('Flujo crítico 3: Crear y configurar una simulación', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/users/*', { statusCode: 200, body: { id: 'u1', email: 'demo@praxis.dev' } });
    cy.intercept('GET', '**/interviews', { statusCode: 200, body: [] });
    cy.intercept('GET', '**/catalogs/**', {
      statusCode: 200,
      body: { data: [{ id: '1', name: 'Backend Developer' }], meta: { total: 1, page: 1, limit: 100, totalPages: 1 } },
    });
  });

  it('exige al menos una tecnología antes de iniciar (escenario de validación)', () => {
    cy.visitAutenticado('/setup');
    cy.contains('button', 'INICIAR SIMULACIÓN').click();
    cy.get('[role="alert"]').should('contain', 'Agrega al menos una tecnología');
    cy.url().should('include', '/setup');
  });

  it('crea la simulación y entra a la entrevista con la primera pregunta (happy path)', () => {
    cy.intercept('POST', '**/interviews', { statusCode: 201, body: ENTREVISTA }).as('crear');
    cy.intercept('GET', '**/interviews/int1', { statusCode: 200, body: ENTREVISTA });

    cy.visitAutenticado('/setup');
    cy.get('input[placeholder="Ej: React, Node, Tailwind..."]').type('NestJS{enter}');
    cy.contains('NestJS').should('be.visible');

    cy.contains('button', 'INICIAR SIMULACIÓN').click();
    cy.wait('@crear').its('request.body.technologies').should('include', 'NestJS');

    cy.url().should('include', '/interview/int1');
    cy.contains('inyección de dependencias en NestJS').should('be.visible');
  });
});
