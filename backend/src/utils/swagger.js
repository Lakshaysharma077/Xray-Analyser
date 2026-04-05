const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'XrayAI - AI Healthcare Platform API',
      version: '1.0.0',
      description: 'REST API for AI-powered X-ray analysis platform. Upload X-rays, get AI predictions, manage reports.',
    },
    servers: [{ url: 'http://localhost:5000', description: 'Development' }],
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = { swaggerSpec: swaggerJsdoc(options) };
