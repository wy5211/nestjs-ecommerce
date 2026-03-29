import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';

/**
 * 用户服务
 * 处理用户的 CRUD 操作，包括分页查询、软删除等
 */
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  /**
   * 创建用户（管理员使用）
   * @param dto 创建用户信息
   * @returns 创建的用户信息（不含密码）
   */
  async create(dto: CreateUserDto) {
    // 检查邮箱是否已被注册
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('该邮箱已被注册');
    }

    // 如果提供了手机号，检查是否已被使用
    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (existingPhone) {
        throw new ConflictException('该手机号已被使用');
      }
    }

    // 使用 bcrypt 哈希密码
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // 创建用户
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        name: dto.name,
        phone: dto.phone,
        avatar: dto.avatar,
        role: dto.role,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  /**
   * 分页查询用户列表
   * @param page 页码（从 1 开始）
   * @param limit 每页数量
   * @param keyword 搜索关键词（匹配邮箱、用户名、手机号）
   * @returns 分页结果
   */
  async findAll(page: number = 1, limit: number = 10, keyword?: string) {
    // 构建查询条件
    const where: Prisma.UserWhereInput = {
      deletedAt: null, // 排除已软删除的用户
    };

    // 如果有搜索关键词，添加模糊搜索条件
    if (keyword) {
      where.OR = [
        { email: { contains: keyword, mode: 'insensitive' } },
        { name: { contains: keyword, mode: 'insensitive' } },
        { phone: { contains: keyword } },
      ];
    }

    // 计算跳过的记录数
    const skip = (page - 1) * limit;

    // 并行查询数据和总数
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          avatar: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 根据 ID 查找用户
   * @param id 用户 ID
   * @returns 用户信息（不含密码）
   */
  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return user;
  }

  /**
   * 根据邮箱查找用户
   * @param email 用户邮箱
   * @returns 用户信息（包含密码，用于认证验证）
   */
  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    return user;
  }

  /**
   * 更新用户信息
   * @param id 用户 ID
   * @param dto 更新信息
   * @returns 更新后的用户信息
   */
  async update(id: string, dto: UpdateUserDto) {
    // 检查用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user || user.deletedAt) {
      throw new NotFoundException('用户不存在');
    }

    // 如果更新手机号，检查是否已被其他用户使用
    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (existingPhone && existingPhone.id !== id) {
        throw new ConflictException('该手机号已被其他用户使用');
      }
    }

    // 更新用户
    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name,
        phone: dto.phone,
        avatar: dto.avatar,
        role: dto.role,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }

  /**
   * 软删除用户
   * 设置 deletedAt 字段为当前时间，而不是真正删除记录
   * @param id 用户 ID
   */
  async remove(id: string) {
    // 检查用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (user.deletedAt) {
      throw new BadRequestException('该用户已被删除');
    }

    // 软删除：设置 deletedAt 为当前时间
    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: '用户已删除' };
  }

  /**
   * 恢复软删除的用户
   * 将 deletedAt 字段设置为 null
   * @param id 用户 ID
   */
  async restore(id: string) {
    // 检查用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (!user.deletedAt) {
      throw new BadRequestException('该用户未被删除，无需恢复');
    }

    // 恢复用户：清除 deletedAt 字段
    const restoredUser = await this.prisma.user.update({
      where: { id },
      data: { deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return restoredUser;
  }
}
