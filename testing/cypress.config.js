const { defineConfig } = require('cypress');

module.exports = defineConfig({
  // Override with: npx cypress run --expose SNOWPLOW_MICRO_URL=http://other-host:9090
  expose: { SNOWPLOW_MICRO_URL: 'http://localhost:9090' },
  e2e: {
    baseUrl: 'http://localhost:8000',
    specPattern: 'cypress/e2e/*_spec.js',
  },
});
