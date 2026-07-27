const PREGUNTAS = [
  { _id: '1', enunciado: '¿Qué es el event loop de Node.js?', interview_type: 'technical', technology: 'Node.js', difficulty: 'medium', tags: ['async'] },
  { _id: '2', enunciado: 'Explica el Virtual DOM en React.', interview_type: 'technical', technology: 'React', difficulty: 'easy', tags: ['ui'] },
];

function meta(total: number) {
  return { total, page: 1, limit: 12, totalPages: total === 0 ? 0 : 1 };
}

describe('Flujo crítico 2: Búsqueda y filtrado en el banco de preguntas', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/question-bank/facetas', {
      statusCode: 200,
      body: { technologies: ['Node.js', 'React'], interview_types: ['technical'], difficulties: ['easy', 'medium'] },
    });
  });

  it('lista las preguntas y las filtra por tecnología (happy path)', () => {
    cy.intercept('GET', '**/question-bank?*', (req) => {
      const tech = new URL(req.url).searchParams.get('technology');
      const data = tech === 'React' ? PREGUNTAS.filter((p) => p.technology === 'React') : PREGUNTAS;
      req.reply({ statusCode: 200, body: { data, meta: meta(data.length) } });
    }).as('lista');

    cy.visit('/preguntas');
    cy.contains('Banco de preguntas').should('be.visible');
    cy.contains('¿Qué es el event loop de Node.js?').should('be.visible');

    cy.contains('button', 'React').click();
    cy.contains('Explica el Virtual DOM en React.').should('be.visible');
    cy.contains('¿Qué es el event loop de Node.js?').should('not.exist');
  });

  it('muestra el estado vacío cuando la búsqueda no arroja resultados (caso borde)', () => {
    cy.intercept('GET', '**/question-bank?*', {
      statusCode: 200,
      body: { data: [], meta: meta(0) },
    }).as('vacio');

    cy.visit('/preguntas');
    cy.get('input[placeholder="Buscar en las preguntas..."]').type('zxqw-inexistente');
    cy.contains('button', 'BUSCAR').click();

    cy.wait('@vacio');
    cy.contains('Sin preguntas').should('be.visible');
  });
});
