import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '@prisma/client';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { QueryProductDto } from './dto/query-product.dto.js';

/**
 * 商品服务
 * 处理商品及 SKU 的增删改查、分页筛选等
 */
@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 自动生成 slug
   * 将名称转换为 URL 友好的格式
   * @param name 原始名称
   * @returns 格式化后的 slug
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\u4e00-\u9fff-]/g, '');
  }

  /**
   * 确保 slug 唯一，如果冲突则添加时间戳后缀
   * @param slug 原始 slug
   * @returns 唯一的 slug
   */
  private async ensureUniqueSlug(slug: string): Promise<string> {
    let finalSlug = slug;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { slug: finalSlug },
      });
      if (!existing) break;

      // 如果 slug 已存在，添加数字后缀
      finalSlug = `${slug}-${counter}`;
      counter++;
    }

    return finalSlug;
  }

  /**
   * 创建商品
   * 自动生成 slug，同时创建关联的 SKU
   * @param dto 创建商品数据
   * @param authorId 创建者用户 ID
   * @returns 创建的商品（含 SKU）
   */
  async create(dto: CreateProductDto, authorId: string) {
    // 自动生成 slug（如果未提供）
    const slug = await this.ensureUniqueSlug(this.generateSlug(dto.name));

    // 构建 SKU 创建数据
    const skuData = dto.skus?.map((sku) => ({
      skuCode: sku.skuCode,
      name: sku.name,
      price: new Prisma.Decimal(sku.price),
      stock: sku.stock,
      image: sku.image,
      attrs: sku.attrs ?? {},
    }));

    // 构建标签关联
    const tagConnect = dto.tagIds?.length
      ? { connect: dto.tagIds.map((id) => ({ id })) }
      : undefined;

    return this.prisma.product.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        content: dto.content,
        coverImage: dto.coverImage,
        images: dto.images ?? [],
        price: new Prisma.Decimal(dto.price),
        status: dto.status ?? true,
        sort: dto.sort ?? 0,
        categoryId: dto.categoryId,
        authorId,
        tags: tagConnect,
        skus: skuData
          ? {
              create: skuData,
            }
          : undefined,
      },
      include: {
        category: true,
        tags: true,
        skus: true,
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  /**
   * 分页查询商品列表
   * 支持关键词搜索、分类筛选、标签筛选、价格区间、上架状态等
   * @param query 查询参数
   * @returns 分页结果 { items, meta }
   */
  async findAll(query: QueryProductDto) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      keyword,
      categoryId,
      tagId,
      status,
      minPrice,
      maxPrice,
    } = query;

    // 构建查询条件
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
    };

    // 关键词搜索
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    // 分类筛选
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // 标签筛选
    if (tagId) {
      where.tags = { some: { id: tagId } };
    }

    // 上架状态筛选
    if (status !== undefined) {
      where.status = status;
    }

    // 价格区间筛选
    if (minPrice !== undefined || maxPrice !== undefined) {
      /* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment */
      const priceFilter: any = {};
      if (minPrice !== undefined) {
        priceFilter.gte = new Prisma.Decimal(minPrice);
      }
      if (maxPrice !== undefined) {
        priceFilter.lte = new Prisma.Decimal(maxPrice);
      }
      where.price = priceFilter;
      /* eslint-enable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment */
    }

    // 查询总数
    const total = await this.prisma.product.count({ where });

    // 查询分页数据
    const items = await this.prisma.product.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        tags: {
          select: { id: true, name: true, slug: true },
        },
        skus: {
          select: {
            id: true,
            skuCode: true,
            name: true,
            price: true,
            stock: true,
            image: true,
          },
        },
        author: {
          select: { id: true, name: true },
        },
        _count: {
          select: { reviews: true },
        },
      },
      orderBy: {
        [sortBy]: sortOrder,
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    // 计算分页元数据
    const totalPages = Math.ceil(total / limit);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * 按 slug 查找商品详情
   * 查询后自动增加浏览量 viewCount + 1
   * @param slug 商品 slug
   * @returns 商品详情
   */
  async findOne(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug, deletedAt: null },
      include: {
        category: true,
        tags: true,
        skus: true,
        reviews: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
        },
        author: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: { reviews: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`商品 "${slug}" 不存在`);
    }

    // 浏览量 +1（异步执行，不阻塞返回）
    this.prisma.product
      .update({
        where: { id: product.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {
        // 忽略浏览量更新失败
      });

    return product;
  }

  /**
   * 按 ID 查找商品
   * @param id 商品 ID
   * @returns 商品详情
   */
  async findById(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        tags: true,
        skus: true,
        reviews: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
        },
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`商品 "${id}" 不存在`);
    }

    return product;
  }

  /**
   * 更新商品
   * @param id 商品 ID
   * @param dto 更新数据
   * @param userId 当前用户 ID
   * @param userRole 当前用户角色
   * @returns 更新后的商品
   */
  async update(
    id: string,
    dto: UpdateProductDto,
    userId: string,
    userRole: string,
  ) {
    // 检查商品是否存在
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException(`商品 "${id}" 不存在`);
    }

    // 权限校验：只有作者本人或管理员可以更新
    if (product.authorId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('您没有权限修改此商品');
    }

    // 构建更新数据
    const updateData: Prisma.ProductUpdateInput = {};

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.content !== undefined) updateData.content = dto.content;
    if (dto.coverImage !== undefined) updateData.coverImage = dto.coverImage;
    if (dto.images !== undefined) updateData.images = dto.images;
    if (dto.price !== undefined)
      updateData.price = new Prisma.Decimal(dto.price);
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.sort !== undefined) updateData.sort = dto.sort;

    // 更新分类关联
    if (dto.categoryId !== undefined) {
      updateData.category = { connect: { id: dto.categoryId } };
    }

    // 更新标签关联（替换）
    if (dto.tagIds !== undefined) {
      updateData.tags = {
        set: dto.tagIds.map((tagId) => ({ id: tagId })),
      };
    }

    // 更新 SKU（如果提供了新的 SKU 列表，则先删除旧的再创建新的）
    if (dto.skus !== undefined) {
      // 先删除该商品的所有旧 SKU
      await this.prisma.sku.deleteMany({
        where: { productId: id },
      });

      // 创建新的 SKU
      updateData.skus = {
        create: dto.skus.map((sku) => ({
          skuCode: sku.skuCode,
          name: sku.name,
          price: new Prisma.Decimal(sku.price),
          stock: sku.stock,
          image: sku.image,
          attrs: sku.attrs ?? {},
        })),
      };
    }

    return this.prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        tags: true,
        skus: true,
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  /**
   * 软删除商品
   * 设置 deletedAt 字段为当前时间
   * @param id 商品 ID
   * @param userId 当前用户 ID
   * @param userRole 当前用户角色
   */
  async remove(id: string, userId: string, userRole: string) {
    // 检查商品是否存在
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException(`商品 "${id}" 不存在`);
    }

    // 权限校验：只有作者本人或管理员可以删除
    if (product.authorId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('您没有权限删除此商品');
    }

    return this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * 查找当前用户的草稿商品
   * status = false 表示草稿状态
   * @param userId 用户 ID
   * @returns 草稿商品列表
   */
  async findDrafts(userId: string) {
    return this.prisma.product.findMany({
      where: {
        authorId: userId,
        status: false,
        deletedAt: null,
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        tags: {
          select: { id: true, name: true },
        },
        _count: {
          select: { skus: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }
}
