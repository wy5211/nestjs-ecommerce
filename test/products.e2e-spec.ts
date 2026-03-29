import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';

describe('Products (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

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

  describe('GET /api/v1/products', () => {
    it('should return a list of products', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products')
        .expect(200);
    });

    it('should support pagination', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products?page=1&limit=10')
        .expect(200);
    });
  });

  describe('POST /api/v1/products', () => {
    beforeAll(async () => {
      // Register a user and login to get access token
      const email = `products-test-${Date.now()}@example.com`;

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          email,
          password: 'Test1234!',
          name: 'Products Test User',
        });

      const loginResponse = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email,
          password: 'Test1234!',
        });

      accessToken = loginResponse.body.accessToken;
    });

    it('should create a product when authenticated', async () => {
      // First create a category
      const categoryResponse = await request(app.getHttpServer())
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Test Category ${Date.now()}`,
          slug: `test-category-${Date.now()}`,
          description: 'A test category',
        });

      const categoryId = categoryResponse.body.id;

      await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Test Product ${Date.now()}`,
          slug: `test-product-${Date.now()}`,
          description: 'A test product',
          price: 99.99,
          categoryId,
        })
        .expect(201);
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/v1/products')
        .send({
          name: 'Unauthorized Product',
          slug: 'unauthorized-product',
          price: 99.99,
        })
        .expect(401);
    });

    it('should fail with invalid data', () => {
      return request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '',
          slug: '',
        })
        .expect(400);
    });
  });
});
