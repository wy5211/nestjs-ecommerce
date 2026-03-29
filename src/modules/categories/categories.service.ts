import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

/**
 * 分类服务
 * 处理分类的增删改查及树形结构构建
 */
@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 创建分类
   * @param dto 创建分类数据
   * @returns 创建的分类
   */
  async create(dto: CreateCategoryDto) {
    // 检查 slug 是否已存在
    const existing = await this.prisma.category.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(`分类别名 "${dto.slug}" 已存在`);
    }

    // 检查名称是否已存在
    const existingName = await this.prisma.category.findUnique({
      where: { name: dto.name },
    });
    if (existingName) {
      throw new ConflictException(`分类名称 "${dto.name}" 已存在`);
    }

    return this.prisma.category.create({
      data: dto,
      include: {
        parent: true,
      },
    });
  }

  /**
   * 获取分类列表（平铺，包含父级关联）
   * 仅返回未软删除的分类
   * @returns 分类列表
   */
  async findAll() {
    return this.prisma.category.findMany({
      where: { deletedAt: null },
      include: {
        parent: {
          select: { id: true, name: true, slug: true },
        },
        _count: {
          select: { children: true, products: true },
        },
      },
      orderBy: [{ sort: 'asc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * 按 ID 或 slug 查找分类
   * @param idOrSlug 分类 ID 或 slug
   * @returns 分类详情
   */
  async findOne(idOrSlug: string) {
    // 先尝试按 ID 查找
    const category = await this.prisma.category.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        deletedAt: null,
      },
      include: {
        parent: {
          select: { id: true, name: true, slug: true },
        },
        children: {
          where: { deletedAt: null },
          orderBy: { sort: 'asc' },
        },
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(`分类 "${idOrSlug}" 不存在`);
    }

    return category;
  }

  /**
   * 更新分类
   * @param id 分类 ID
   * @param dto 更新数据
   * @returns 更新后的分类
   */
  async update(id: string, dto: UpdateCategoryDto) {
    // 检查分类是否存在
    await this.findOne(id);

    // 如果更新了 slug，检查是否冲突
    if (dto.slug) {
      const existing = await this.prisma.category.findFirst({
        where: { slug: dto.slug, NOT: { id } },
      });
      if (existing) {
        throw new ConflictException(`分类别名 "${dto.slug}" 已存在`);
      }
    }

    // 如果更新了 name，检查是否冲突
    if (dto.name) {
      const existingName = await this.prisma.category.findFirst({
        where: { name: dto.name, NOT: { id } },
      });
      if (existingName) {
        throw new ConflictException(`分类名称 "${dto.name}" 已存在`);
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: dto,
      include: {
        parent: true,
      },
    });
  }

  /**
   * 软删除分类
   * 设置 deletedAt 字段为当前时间
   * @param id 分类 ID
   */
  async remove(id: string) {
    // 检查分类是否存在
    await this.findOne(id);

    return this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * 获取树形分类结构
   * 将所有分类组织成父子树形结构返回
   * @returns 树形分类列表
   */
  async findTree() {
    // 获取所有未删除的分类
    const allCategories = await this.prisma.category.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: [{ sort: 'asc' }, { createdAt: 'desc' }],
    });

    // 构建树形结构
    const categoryMap = new Map<string, any>();
    const tree: any[] = [];

    // 第一遍：创建所有节点的映射
    allCategories.forEach((category) => {
      categoryMap.set(category.id, {
        ...category,
        children: [],
      });
    });

    // 第二遍：构建父子关系
    allCategories.forEach((category) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const node = categoryMap.get(category.id);
      if (category.parentId && categoryMap.has(category.parentId)) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
        categoryMap.get(category.parentId).children.push(node);
      } else {
        tree.push(node);
      }
    });

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return tree;
  }
}
