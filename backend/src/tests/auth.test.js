const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../app');
const Admin = require('../models/Admin');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clean up database
  await Admin.deleteMany({});
});

describe('Authentication API & Route Protection', () => {
  const adminCredentials = {
    username: 'testadmin',
    password: 'password123'
  };

  describe('POST /api/auth/register', () => {
    it('should register a new admin and return a JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(adminCredentials);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.data.username).toBe(adminCredentials.username);
      expect(res.body.data.password).toBeUndefined(); // Should not return password
    });

    it('should return 409 if registering an existing username', async () => {
      // Register once
      await request(app)
        .post('/api/auth/register')
        .send(adminCredentials);

      // Register again
      const res = await request(app)
        .post('/api/auth/register')
        .send(adminCredentials);

      expect(res.statusCode).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Username is already taken');
    });

    it('should return 400 if validation fails (e.g. short password)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'te',
          password: '123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create admin beforehand
      await request(app)
        .post('/api/auth/register')
        .send(adminCredentials);
    });

    it('should authenticate successfully with correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send(adminCredentials);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.data.username).toBe(adminCredentials.username);
    });

    it('should fail authentication with incorrect password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: adminCredentials.username,
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Invalid username or password');
    });
  });

  describe('Route Protection on /api/users', () => {
    it('should deny access without authorization header', async () => {
      const res = await request(app).get('/api/users');
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('no session token provided');
    });

    it('should deny access with an invalid token', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', 'Bearer invalidtoken123');
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('token validation failed');
    });

    it('should grant access with a valid token', async () => {
      // Register and get token
      const authRes = await request(app)
        .post('/api/auth/register')
        .send(adminCredentials);

      const token = authRes.body.token;

      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
