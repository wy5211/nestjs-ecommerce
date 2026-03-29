import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateTagDto } from './dto/create-tag.dto.js';
import { UpdateTagDto } from './dto/update-tag.dto.js';

/**
 * 标签服务
 * 处理标签的增删改查
 */
@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 创建标签
   * @param dto 创建标签数据
   * @returns 创建的标签
   */
  async create(dto: CreateTagDto) {
    // 检查 slug 是否已存在
    const existingSlug = await this.prisma.tag.findUnique({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new ConflictException(`标签别名 "${dto.slug}" 已存在`);
    }

    // 检查名称是否已存在
    const existingName = await this.prisma.tag.findUnique({
      where: { name: dto.name },
    });
    if (existingName) {
      throw new ConflictException(`标签名称 "${dto.name}" 已存在`);
    }

    return this.prisma.tag.create({
      data: dto,
    });
  }

  /**
   * 获取标签列表
   * @returns 标签列表
   */
  async findAll() {
    return this.prisma.tag.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * 按 ID 查找标签
   * @param id 标签 ID
   * @returns 标签详情
   */
  async findOne(id: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!tag) {
      throw new NotFoundException(`标签 "${id}" 不存在`);
    }

    return tag;
  }

  /**
   * 更新标签
   * @param id 标签 ID
   * @param dto 更新数据
   * @returns 更新后的标签
   */
  async update(id: string, dto: UpdateTagDto) {
    // 检查标签是否存在
    await this.findOne(id);

    // 如果更新了 slug，检查是否冲突
    if (dto.slug) {
      const existing = await this.prisma.tag.findFirst({
        where: { slug: dto.slug, NOT: { id } },
      });
      if (existing) {
        throw new ConflictException(`标签别名 "${dto.slug}" 已存在`);
      }
    }

    // 如果更新了 name，检查是否冲突
    if (dto.name) {
      const existingName = await this.prisma.tag.findFirst({
        where: { name: dto.name, NOT: { id } },
      });
      if (existingName) {
        throw new ConflictException(`标签名称 "${dto.name}" 已存在`);
      }
    }

    return this.prisma.tag.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * 删除标签
   * @param id 标签 ID
   */
  async remove(id: string) {
    // 检查标签是否存在
    await this.findOne(id);

    return this.prisma.tag.delete({
      where: { id },
    });
  }
}
