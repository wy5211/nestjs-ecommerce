import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

/**
 * 大文件切片上传服务
 * 支持秒传、断点续传、分片合并等功能
 */
@Injectable()
export class ChunkedUploadService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 秒传检查
   * 根据文件哈希查询数据库，判断文件是否已上传过
   * @param fileHash 文件 MD5 哈希
   * @returns 如果文件已存在则返回上传记录，否则返回 null
   */
  async checkFile(fileHash: string) {
    // 根据哈希查找已有的上传记录
    const existingUpload = await this.prisma.upload.findFirst({
      where: { uploadHash: fileHash },
    });

    if (existingUpload) {
      return {
        exists: true,
        upload: existingUpload,
      };
    }

    return { exists: false };
  }

  /**
   * 断点续传检查
   * 查询指定文件哈希下已上传的分片索引列表
   * @param fileHash 文件哈希
   * @returns 已上传的分片索引数组
   */
  async checkChunks(fileHash: string) {
    // 查询该文件所有已上传的分片记录
    const chunks = await this.prisma.uploadChunk.findMany({
      where: { fileHash },
      select: { chunkIndex: true },
      orderBy: { chunkIndex: 'asc' },
    });

    // 返回已上传的分片索引列表
    const uploadedChunks = chunks.map((chunk) => chunk.chunkIndex);
    return { uploadedChunks };
  }

  /**
   * 上传单个分片
   * 将分片保存到 uploads/chunks/{fileHash}/ 目录，并记录到数据库
   * @param fileHash 文件哈希
   * @param chunkIndex 分片索引
   * @param totalChunks 总分片数
   * @param filename 原始文件名
   * @param mimeType 文件 MIME 类型
   * @param fileSize 文件总大小
   * @param chunkData 分片二进制数据
   * @returns 分片记录
   */
  async uploadChunk(
    fileHash: string,
    chunkIndex: number,
    totalChunks: number,
    filename: string,
    mimeType: string,
    fileSize: number,
    chunkData: Buffer,
  ) {
    // 分片存储目录
    const chunkDir = path.join(process.cwd(), 'uploads', 'chunks', fileHash);
    if (!fs.existsSync(chunkDir)) {
      fs.mkdirSync(chunkDir, { recursive: true });
    }

    // 分片文件路径
    const chunkPath = path.join(chunkDir, `${chunkIndex}`);

    // 写入分片文件
    fs.writeFileSync(chunkPath, chunkData);

    // 在数据库中创建或更新分片记录（使用 upsert 防止重复上传）
    const chunkRecord = await this.prisma.uploadChunk.upsert({
      where: {
        fileHash_chunkIndex: {
          fileHash,
          chunkIndex,
        },
      },
      update: {
        chunkPath,
        isCompleted: true,
      },
      create: {
        fileHash,
        chunkIndex,
        totalChunks,
        chunkPath,
        isCompleted: true,
        filename,
        mimeType,
        fileSize,
      },
    });

    return chunkRecord;
  }

  /**
   * 合并所有分片
   * 验证所有分片已上传后，使用流式合并生成完整文件
   * @param fileHash 文件哈希
   * @param filename 原始文件名
   * @param mimeType 文件 MIME 类型
   * @param fileSize 文件总大小
   * @param totalChunks 总分片数
   * @param userId 上传用户 ID（可选）
   * @returns 合并后的上传记录
   */
  async mergeChunks(
    fileHash: string,
    filename: string,
    mimeType: string,
    fileSize: number,
    totalChunks: number,
    userId?: string,
  ) {
    // 查询该文件所有已完成上传的分片
    const chunks = await this.prisma.uploadChunk.findMany({
      where: { fileHash, isCompleted: true },
      orderBy: { chunkIndex: 'asc' },
    });

    // 验证分片数量是否完整
    if (chunks.length !== totalChunks) {
      throw new BadRequestException(
        `分片不完整，期望 ${totalChunks} 个分片，实际已上传 ${chunks.length} 个`,
      );
    }

    // 确保上传目录存在
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // 生成合并后的文件名
    const ext = path.extname(filename) || this.getExtFromMime(mimeType);
    const mergedFilename = `${crypto.randomUUID()}${ext}`;
    const mergedFilePath = path.join(uploadDir, mergedFilename);

    // 使用流式合并：逐个读取分片并写入目标文件
    const writeStream = fs.createWriteStream(mergedFilePath);

    for (const chunk of chunks) {
      // 检查分片文件是否存在
      if (!fs.existsSync(chunk.chunkPath)) {
        throw new BadRequestException(`分片文件不存在: ${chunk.chunkIndex}`);
      }

      // 使用同步方式逐个分片写入（保证顺序）
      const chunkBuffer = fs.readFileSync(chunk.chunkPath);
      writeStream.write(chunkBuffer);
    }

    // 结束写入流并等待完成
    await new Promise<void>((resolve, reject) => {
      writeStream.end();
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    });

    // 生成访问 URL
    const url = `/uploads/${mergedFilename}`;

    // 创建 Upload 记录
    const upload = await this.prisma.upload.create({
      data: {
        filename: mergedFilename,
        originalName: filename,
        mimeType: mimeType || 'application/octet-stream',
        size: fileSize,
        path: mergedFilePath,
        url,
        uploadHash: fileHash,
        userId: userId || null,
      },
    });

    // 清理分片文件和目录
    const chunkDir = path.join(process.cwd(), 'uploads', 'chunks', fileHash);
    if (fs.existsSync(chunkDir)) {
      // 删除所有分片文件
      for (const chunk of chunks) {
        if (fs.existsSync(chunk.chunkPath)) {
          fs.unlinkSync(chunk.chunkPath);
        }
      }
      // 删除分片目录
      fs.rmSync(chunkDir, { recursive: true, force: true });
    }

    // 清理数据库中的分片记录
    await this.prisma.uploadChunk.deleteMany({
      where: { fileHash },
    });

    return upload;
  }

  /**
   * 根据 MIME 类型获取文件扩展名
   * @param mimeType MIME 类型
   * @returns 文件扩展名（带点号）
   */
  private getExtFromMime(mimeType: string): string {
    const mimeMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'image/svg+xml': '.svg',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'application/pdf': '.pdf',
      'application/zip': '.zip',
    };
    return mimeMap[mimeType] || '.bin';
  }
}
