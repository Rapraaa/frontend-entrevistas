# Pruebas del proyecto — Simulador de Entrevistas Técnicas por Voz (Frontend)

Proyecto Integrador · Desarrollo de Software · Baños Carlos, Carrera Doménica, Ruilova Rahí

Para este entregable dividimos las pruebas en dos partes. Con Vitest probamos la lógica interna por
separado (los servicios, las funciones de utilidad y los hooks), y con Cypress probamos los recorridos
completos que hace un usuario en la aplicación. Cuidamos que un test de Cypress no repitiera algo que ya
estaba cubierto por las pruebas unitarias.

## 1. Flujos que elegimos para Cypress

**1. Autenticación (registro e inicio de sesión).** Lo elegimos porque es lo primero que hace cualquier
usuario: si no puede entrar, no puede usar nada más. Probamos que un registro correcto lleve al panel, y
que un login con datos malos muestre el error y no deje pasar.

**2. Banco de preguntas (buscar y filtrar).** Es la parte pública que más se usa para practicar. Probamos
que las preguntas se listen y se filtren por tecnología, y que una búsqueda sin resultados muestre el
mensaje de "sin preguntas".

**3. Crear una simulación.** Es la acción principal del sistema, la que arma la entrevista. Probamos que
al configurarla se cree y entremos a la entrevista con la primera pregunta, y que si no se elige ninguna
tecnología el sistema la pida.

Los tests corren sobre la app real levantada en `localhost:5173`. Para que no dependan del servidor ni
gasten las peticiones al modelo de IA, respondemos las llamadas al backend con `cy.intercept`. Los 6 tests
pasan.

## 2. Cobertura (Vitest)

Escribimos 97 pruebas unitarias sobre la lógica del proyecto. La cobertura queda por encima del 70% que se
pedía: **89.5% en statements y 81% en branches** (imagen abajo). Cada prueba revisa un caso concreto: que
funcione bien, que falle como debe, y los casos raros (valores vacíos, nulos o límites).

![Reporte de cobertura de Vitest](./coverage.png)

## 3. Por qué separamos así

- En **Vitest** quedaron las cosas que se pueden probar solas: armar los parámetros de una petición, leer
  la respuesta, manejar los errores, detectar el lenguaje, sacar el texto de un PDF, ejecutar código, las
  preferencias del navegador y los hooks de voz.
- En **Cypress** quedaron las cosas que solo tienen sentido con todo junto: entrar, moverse entre
  pantallas, llenar formularios y ver el filtrado en vivo.

## 4. Lo que más nos costó probar

Lo más difícil fue lo que depende mucho del navegador. El módulo que ejecuta código (`runner.ts`) usa
`fetch`, `Worker` y `Blob`, y el de la voz (`useSintesisVoz`) usa `speechSynthesis`; para probarlos tuvimos
que simular esos objetos del navegador a mano. El que lee el CV (`cv.ts`) depende de `pdfjs`, así que hubo
que reemplazar esa librería entera dentro del test. Nos dimos cuenta de que esas partes son las más
"pegadas" al navegador y por eso cuestan más de aislar. Los componentes de la entrevista, que mezclan
pantalla, IA y voz, terminaron probándose mejor desde Cypress que por separado.
