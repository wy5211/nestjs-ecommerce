import { PrismaClient, Role } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean up existing data
  await prisma.refreshToken.deleteMany();
  await prisma.orderStatusLog.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.review.deleteMany();
  await prisma.uploadChunk.deleteMany();
  await prisma.upload.deleteMany();
  await prisma.sku.deleteMany();
  await prisma.product.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.user.deleteMany();

  // ============================================
  // Create admin user
  // ============================================
  const adminPassword = await hash('Admin123!', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      password: adminPassword,
      name: '系统管理员',
      role: Role.ADMIN,
      isActive: true,
    },
  });
  console.log(`Created admin user: ${admin.email}`);

  // ============================================
  // Create categories
  // ============================================
  const categoryPhones = await prisma.category.create({
    data: {
      name: '手机',
      slug: 'phones',
      description: '智能手机分类',
      sort: 1,
      isActive: true,
    },
  });

  const categoryComputers = await prisma.category.create({
    data: {
      name: '电脑',
      slug: 'computers',
      description: '笔记本电脑、台式机',
      sort: 2,
      isActive: true,
    },
  });

  const categoryAccessories = await prisma.category.create({
    data: {
      name: '配件',
      slug: 'accessories',
      description: '手机配件、电脑配件等',
      sort: 3,
      isActive: true,
    },
  });

  console.log('Created categories: 手机, 电脑, 配件');

  // ============================================
  // Create tags
  // ============================================
  const tagHot = await prisma.tag.create({
    data: {
      name: '热卖',
      slug: 'hot',
    },
  });

  const tagNew = await prisma.tag.create({
    data: {
      name: '新品',
      slug: 'new',
    },
  });

  const tagPromo = await prisma.tag.create({
    data: {
      name: '促销',
      slug: 'promo',
    },
  });

  console.log('Created tags: 热卖, 新品, 促销');

  // ============================================
  // Create sample products with SKUs
  // ============================================
  const product1 = await prisma.product.create({
    data: {
      name: 'iPhone 15 Pro Max',
      slug: 'iphone-15-pro-max',
      description: 'Apple iPhone 15 Pro Max 智能手机',
      content: '<p>Apple iPhone 15 Pro Max，搭载 A17 Pro 芯片，钛金属设计。</p>',
      coverImage: '/uploads/images/iphone15promax.jpg',
      images: ['/uploads/images/iphone15promax-1.jpg', '/uploads/images/iphone15promax-2.jpg'],
      price: 9999.0,
      status: true,
      sort: 1,
      categoryId: categoryPhones.id,
      authorId: admin.id,
      tags: {
        connect: [{ id: tagHot.id }, { id: tagNew.id }],
      },
      skus: {
        create: [
          {
            skuCode: 'IPHONE15PM-256-NATURAL',
            name: '原色钛金属 256GB',
            price: 9999.0,
            stock: 100,
            attrs: { color: '原色钛金属', storage: '256GB' },
          },
          {
            skuCode: 'IPHONE15PM-512-BLUE',
            name: '蓝色钛金属 512GB',
            price: 11499.0,
            stock: 50,
            attrs: { color: '蓝色钛金属', storage: '512GB' },
          },
          {
            skuCode: 'IPHONE15PM-1TB-BLACK',
            name: '黑色钛金属 1TB',
            price: 13999.0,
            stock: 30,
            attrs: { color: '黑色钛金属', storage: '1TB' },
          },
        ],
      },
    },
  });

  const product2 = await prisma.product.create({
    data: {
      name: 'MacBook Pro 16 寸',
      slug: 'macbook-pro-16',
      description: 'Apple MacBook Pro 16 英寸笔记本电脑',
      content: '<p>MacBook Pro 16 英寸，M3 Pro/Max 芯片，Liquid Retina XDR 显示屏。</p>',
      coverImage: '/uploads/images/macbookpro16.jpg',
      images: ['/uploads/images/macbookpro16-1.jpg'],
      price: 19999.0,
      status: true,
      sort: 2,
      categoryId: categoryComputers.id,
      authorId: admin.id,
      tags: {
        connect: [{ id: tagHot.id }],
      },
      skus: {
        create: [
          {
            skuCode: 'MBP16-M3PRO-18-512',
            name: 'M3 Pro / 18GB / 512GB',
            price: 19999.0,
            stock: 40,
            attrs: { chip: 'M3 Pro', memory: '18GB', storage: '512GB' },
          },
          {
            skuCode: 'MBP16-M3MAX-36-1TB',
            name: 'M3 Max / 36GB / 1TB',
            price: 27999.0,
            stock: 20,
            attrs: { chip: 'M3 Max', memory: '36GB', storage: '1TB' },
          },
        ],
      },
    },
  });

  const product3 = await prisma.product.create({
    data: {
      name: 'AirPods Pro 2',
      slug: 'airpods-pro-2',
      description: 'Apple AirPods Pro 第二代',
      content: '<p>AirPods Pro 2，自适应音频，个性化空间音频。</p>',
      coverImage: '/uploads/images/airpodspro2.jpg',
      images: [],
      price: 1899.0,
      status: true,
      sort: 3,
      categoryId: categoryAccessories.id,
      authorId: admin.id,
      tags: {
        connect: [{ id: tagPromo.id }, { id: tagNew.id }],
      },
      skus: {
        create: [
          {
            skuCode: 'AIRPODSPRO2-USB-C',
            name: 'USB-C 充电盒',
            price: 1899.0,
            stock: 200,
            attrs: { chargingCase: 'USB-C' },
          },
        ],
      },
    },
  });

  console.log(`Created ${3} sample products with SKUs`);

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
