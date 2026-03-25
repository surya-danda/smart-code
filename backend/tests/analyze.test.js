const request = require('supertest');

// Mock Firebase Admin before loading the app
jest.mock('../services/firebaseAdmin', () => ({
  auth: () => ({
    verifyIdToken: jest.fn().mockResolvedValue({
      uid: 'test-user-123',
      email: 'test@example.com',
    }),
  }),
  firestore: () => ({
    collection: () => ({
      add: jest.fn().mockResolvedValue({ id: 'mock-doc-id' }),
      doc: () => ({
        set: jest.fn().mockResolvedValue({}),
      }),
      where: () => ({
        orderBy: () => ({
          limit: () => ({
            get: jest.fn().mockResolvedValue({ docs: [] }),
          }),
        }),
      }),
    }),
  }),
  apps: [],
  initializeApp: jest.fn(),
  credential: { cert: jest.fn() },
  firestore: Object.assign(jest.fn(() => ({
    collection: () => ({
      add: jest.fn().mockResolvedValue({ id: 'mock-doc-id' }),
      doc: () => ({ set: jest.fn().mockResolvedValue({}) }),
      where: () => ({ orderBy: () => ({ limit: () => ({ get: jest.fn().mockResolvedValue({ docs: [] }) }) }) }),
    }),
  })), {
    FieldValue: {
      serverTimestamp: jest.fn(() => 'mock-timestamp'),
      increment: jest.fn((n) => n),
    },
  }),
}));

// Mock Gemini API
jest.mock('../services/geminiService', () => ({
  analyzeWithGemini: jest.fn().mockResolvedValue({
    bugs: [{ line: 2, description: 'Nested loop detected', severity: 'warning' }],
    suggestions: ['Use a hash map instead of nested loops'],
    refactoredCode: 'function optimized() { /* faster */ }',
    qualityScore: { grade: 'B', score: 72, readability: 7, efficiency: 5, maintainability: 7, bestPractices: 7, reasons: ['Nested loop'] },
    summary: 'Code has performance issues due to nested loops.',
  }),
}));

// Mock Ollama
jest.mock('../services/ollamaService', () => ({
  analyzeWithOllama: jest.fn().mockResolvedValue({}),
  isOllamaAvailable: jest.fn().mockResolvedValue(false),
}));

// Mock Firestore service
jest.mock('../services/firestoreService', () => ({
  saveReview: jest.fn().mockResolvedValue('mock-doc-id'),
  getUserHistory: jest.fn().mockResolvedValue([]),
  getReviewById: jest.fn().mockResolvedValue({ id: '1', code: 'test', results: {} }),
}));

const app = require('../server');

const VALID_TOKEN = 'Bearer mock-valid-token';

// ─────────────────────────────────────────────────────
// POST /api/analyze
// ─────────────────────────────────────────────────────
describe('POST /api/analyze', () => {
  it('should return 401 when no auth token is provided', async () => {
    const res = await request(app).post('/api/analyze').send({ code: 'let x = 1;', language: 'javascript' });
    expect(res.statusCode).toBe(401);
  });

  it('should return 400 when code is empty', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', VALID_TOKEN)
      .send({ code: '', language: 'javascript' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('should return 400 when code is missing', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', VALID_TOKEN)
      .send({ language: 'javascript' });
    expect(res.statusCode).toBe(400);
  });

  it('should analyze simple code and return results', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', VALID_TOKEN)
      .send({ code: 'function add(a, b) { return a + b; }', language: 'javascript' });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.complexity).toBeDefined();
    expect(res.body.data.qualityScore).toBeDefined();
  });

  it('should return 200 and detect nested loops', async () => {
    const nestedCode = `
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          console.log(i, j);
        }
      }
    `;
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', VALID_TOKEN)
      .send({ code: nestedCode, language: 'javascript' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.complexity).toBe('O(n²)');
  });

  it('should return cached result on second identical request', async () => {
    const { analyzeWithGemini } = require('../services/geminiService');
    analyzeWithGemini.mockClear();

    const code = 'const uniqueCode_' + Date.now() + ' = () => 42;';
    // First request
    await request(app)
      .post('/api/analyze')
      .set('Authorization', VALID_TOKEN)
      .send({ code, language: 'javascript' });

    // Second identical request
    const res2 = await request(app)
      .post('/api/analyze')
      .set('Authorization', VALID_TOKEN)
      .send({ code, language: 'javascript' });

    expect(res2.body.data.fromCache).toBe(true);
  });
});

// ─────────────────────────────────────────────────────
// GET /api/history
// ─────────────────────────────────────────────────────
describe('GET /api/history', () => {
  it('should return 401 without auth token', async () => {
    const res = await request(app).get('/api/history');
    expect(res.statusCode).toBe(401);
  });

  it('should return 200 with history array for authenticated user', async () => {
    const res = await request(app)
      .get('/api/history')
      .set('Authorization', VALID_TOKEN);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────
// GET /api/health
// ─────────────────────────────────────────────────────
describe('GET /api/health', () => {
  it('should return 200 with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
