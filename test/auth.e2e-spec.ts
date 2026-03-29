import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const req = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );

    app.setGlobalPrefix('api/v1', {
      exclude: ['/'],
    });

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user', () => {
      return req()
        .post('/api/v1/auth/register')
        .send({
          email: `test-${Date.now()}@example.com`,
          password: 'Test1234!',
          name: 'Test User',
        })
        .expect(201);
    });

    it('should fail with invalid email', () => {
      return req()
        .post('/api/v1/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Test1234!',
          name: 'Test User',
        })
        .expect(400);
    });

    it('should fail with short password', () => {
      return req()
        .post('/api/v1/auth/register')
        .send({
          email: `test-${Date.now()}@example.com`,
          password: '12',
          name: 'Test User',
        })
        .expect(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials', async () => {
      const email = `login-test-${Date.now()}@example.com`;

      // Register first
      await req().post('/api/v1/auth/register').send({
        email,
        password: 'Test1234!',
        name: 'Login Test User',
      });

      // Then login
      const response = await req()
        .post('/api/v1/auth/login')
        .send({
          email,
          password: 'Test1234!',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should fail with wrong password', () => {
      return req()
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'WrongPassword1!',
        })
        .expect(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return current user when authenticated', async () => {
      const email = `me-test-${Date.now()}@example.com`;

      // Register and login
      await req().post('/api/v1/auth/register').send({
        email,
        password: 'Test1234!',
        name: 'Me Test User',
      });

      const loginResponse = await req().post('/api/v1/auth/login').send({
        email,
        password: 'Test1234!',
      });

      const token = (loginResponse.body as Record<string, unknown>)
        .accessToken as string;

      const response = await req()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toHaveProperty('email', email);
    });

    it('should fail without authentication', () => {
      return req().get('/api/v1/auth/me').expect(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should logout successfully', async () => {
      const email = `logout-test-${Date.now()}@example.com`;

      // Register and login
      await req().post('/api/v1/auth/register').send({
        email,
        password: 'Test1234!',
        name: 'Logout Test User',
      });

      const loginResponse = await req().post('/api/v1/auth/login').send({
        email,
        password: 'Test1234!',
      });

      const token = (loginResponse.body as Record<string, unknown>)
        .accessToken as string;

      await req()
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    });
  });
});
