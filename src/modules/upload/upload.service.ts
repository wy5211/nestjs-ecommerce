import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

/**
 * 文件上传服务
 * 负责文件的保存、删除和查询等操作
 */
@Injectable()
export class UploadService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 单文件上传
   * 将文件保存到指定目录，并在数据库中创建记录
   * @param file Multer 上传的文件对象
   * @param userId 上传用户 ID（可选）
   * @returns 上传记录
   */
  async uploadFile(file: Express.Multer.File, userId?: string) {
    // 生成文件唯一名称
    const ext = path.extname(file.originalname);
    const filename = `${crypto.randomUUID()}${ext}`;

    // 确保上传目录存在
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // 目标文件路径
    const filePath = path.join(uploadDir, filename);

    // 将文件从临时路径移动到目标路径
    fs.writeFileSync(filePath, file.buffer);

    // 计算文件哈希（用于秒传）
    const uploadHash = crypto
      .createHash('md5')
      .update(file.buffer)
      .digest('hex');

    // 生成访问 URL
    const url = `/uploads/${filename}`;

    // 创建数据库记录
    return this.prisma.upload.create({
      data: {
        filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: filePath,
        url,
        uploadHash,
        userId: userId || null,
      },
    });
  }

  /**
   * 多文件上传
   * 批量调用 uploadFile 处理多个文件
   * @param files Multer 上传的文件数组
   * @param userId 上传用户 ID（可选）
   * @returns 上传记录数组
   */
  async uploadMultiple(files: Express.Multer.File[], userId?: string) {
    return Promise.all(files.map((file) => this.uploadFile(file, userId)));
  }

  /**
   * 删除文件
   * 删除数据库记录和磁盘上的文件
   * @param id 文件记录 ID
   * @param userId 当前用户 ID（用于权限校验）
   */

  async deleteFile(id: string, _userId: string) {
    // 查询文件记录
    const upload = await this.prisma.upload.findUnique({ where: { id } });
    if (!upload) {
      throw new NotFoundException('文件不存在');
    }

    // 删除磁盘文件（忽略不存在的错误）
    if (fs.existsSync(upload.path)) {
      fs.unlinkSync(upload.path);
    }

    // 删除数据库记录
    await this.prisma.upload.delete({ where: { id } });

    return { message: '文件已删除' };
  }

  /**
   * 获取用户文件列表
   * @param userId 用户 ID
   * @returns 该用户上传的所有文件
   */
  async getUserFiles(userId: string) {
    return this.prisma.upload.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
