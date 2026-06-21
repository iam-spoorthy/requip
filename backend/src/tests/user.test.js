const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const Admin = require('../models/Admin');

let mongoServer;
let token;

beforeAll(async () => {
  // Spawn in-memory MongoDB server
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Reset database before each test
  await User.deleteMany({});
  await Admin.deleteMany({});

  // Seed default admin and generate valid JWT token
  const admin = await Admin.create({
    username: 'testadmin',
    password: 'password123'
  });

  token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET || 'requip_jwt_secret_key_12345', {
    expiresIn: '1h'
  });
});

const sampleUser = {
  name: 'Rajesh Kumar',
  email: 'rajesh.kumar@example.com',
  primaryMobile: '9876543210',
  secondaryMobile: '8765432109',
  Aadhaar: '123456789012',
  PAN: 'ABCDE1234F',
  DateOfBirth: '1990-08-15',
  placeOfBirth: 'Hyderabad',
  currentAddress: 'Apt 404, Tech Park, Gachibowli, Hyderabad, 500032',
  permanentAddress: 'House 12, Gandhi Nagar, Vijayawada, 520003'
};

describe('User API CRUD Endpoints', () => {
  
  // 1. Create User Tests
  describe('POST /api/users', () => {
    it('should create a user when valid details are provided', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${token}`)
        .send(sampleUser);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe(sampleUser.name);
      expect(res.body.data.email).toBe(sampleUser.email.toLowerCase());
      expect(res.body.data.isDeleted).toBe(false);
    });

    it('should return 400 if required fields are missing', async () => {
      const incompleteUser = { name: 'Incomplete' };
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${token}`)
        .send(incompleteUser);

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it('should return 400 if Aadhaar is not 12 digits', async () => {
      const badAadhaarUser = { ...sampleUser, Aadhaar: '1234567' };
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${token}`)
        .send(badAadhaarUser);

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors[0].field).toBe('Aadhaar');
    });

    it('should return 400 if PAN format is invalid', async () => {
      const badPANUser = { ...sampleUser, PAN: 'ABC1234' };
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${token}`)
        .send(badPANUser);

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors[0].field).toBe('PAN');
    });

    it('should return 409 if trying to create user with duplicate email', async () => {
      await User.create(sampleUser);
      
      const duplicateUser = { 
        ...sampleUser, 
        Aadhaar: '987654321098', // Different Aadhaar
        PAN: 'XYZAB5678C' // Different PAN
      };

      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${token}`)
        .send(duplicateUser);

      expect(res.statusCode).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('already exists');
    });
  });

  // 2. Get Users with Pagination Tests
  describe('GET /api/users', () => {
    beforeEach(async () => {
      // Seed some test users
      await User.create([
        sampleUser,
        {
          name: 'Suresh Raina',
          email: 'suresh@example.com',
          primaryMobile: '9988776655',
          Aadhaar: '223456789012',
          PAN: 'ABCDE1234G',
          DateOfBirth: '1987-11-27',
          placeOfBirth: 'Chennai',
          currentAddress: 'OMR Road, Chennai',
          permanentAddress: 'OMR Road, Chennai'
        },
        {
          name: 'Karan Johar',
          email: 'karan@example.com',
          primaryMobile: '9898989898',
          Aadhaar: '323456789012',
          PAN: 'ABCDE1234H',
          DateOfBirth: '1972-05-25',
          placeOfBirth: 'Mumbai',
          currentAddress: 'Bandra, Mumbai',
          permanentAddress: 'Bandra, Mumbai'
        }
      ]);
    });

    it('should return paginated users default page 1 limit 10', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(3);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.totalCount).toBe(3);
      expect(res.body.pagination.totalPages).toBe(1);
    });

    it('should respect page and limit query params', async () => {
      const res = await request(app)
        .get('/api/users?page=1&limit=2')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.pagination.currentPage).toBe(1);
      expect(res.body.pagination.limit).toBe(2);
      expect(res.body.pagination.totalPages).toBe(2);
    });

    it('should filter by search keyword', async () => {
      const res = await request(app)
        .get('/api/users?search=Suresh')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].name).toBe('Suresh Raina');
    });
  });

  // 3. Update User Tests
  describe('PUT /api/users/:id', () => {
    it('should update user fields successfully', async () => {
      const user = await User.create(sampleUser);
      const updateData = { name: 'Rajesh K. Kumar', placeOfBirth: 'Bangalore' };

      const res = await request(app)
        .put(`/api/users/${user._id}`)
        .set('Authorization', `Bearer ${token}`)
        .send(updateData);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Rajesh K. Kumar');
      expect(res.body.data.placeOfBirth).toBe('Bangalore');
    });

    it('should return 404 if user ID does not exist', async () => {
      const randomId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .put(`/api/users/${randomId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Does Not Exist' });

      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // 4. Soft Delete and Restore Tests
  describe('DELETE /api/users/:id and POST /api/users/:id/restore', () => {
    it('should soft delete user successfully', async () => {
      const user = await User.create(sampleUser);

      // Verify user is active
      let activeUsers = await User.find({ isDeleted: false });
      expect(activeUsers.length).toBe(1);

      // Perform soft delete
      const res = await request(app)
        .delete(`/api/users/${user._id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify user is soft deleted in database
      const dbUser = await User.findById(user._id);
      expect(dbUser.isDeleted).toBe(true);
      expect(dbUser.deletedAt).toBeDefined();

      // Verify user does not appear in active getUsers route
      const getRes = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.body.data.length).toBe(0);
    });

    it('should restore a soft-deleted user successfully', async () => {
      // Create user and soft-delete them
      const user = await User.create({ ...sampleUser, isDeleted: true, deletedAt: new Date() });

      // Verify no active users
      let getRes = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.body.data.length).toBe(0);

      // Restore user
      const restoreRes = await request(app)
        .post(`/api/users/${user._id}/restore`)
        .set('Authorization', `Bearer ${token}`);
      expect(restoreRes.statusCode).toBe(200);
      expect(restoreRes.body.success).toBe(true);
      expect(restoreRes.body.data.isDeleted).toBe(false);

      // Verify user appears in active list again
      getRes = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.body.data.length).toBe(1);
    });
  });
});
