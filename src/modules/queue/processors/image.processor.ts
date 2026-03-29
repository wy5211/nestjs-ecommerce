import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

/**
 * 图片处理队列处理器
 * 使用 @Processor 装饰器注册为 'image' 队列的消费者
 * 负责图片压缩、缩略图生成等任务
 */
@Processor('image')
export class ImageProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageProcessor.name);

  /**
   * 处理图片处理任务
   * @param job 队列任务对象
   */
  async process(
    job: Job<Record<string, unknown>, void, string>,
  ): Promise<void> {
    this.logger.log(`开始处理图片任务 [${job.name}]，任务ID: ${job.id}`);

    try {
      switch (job.name) {
        case 'compress':
          await this.compressImage(job.data);
          break;
        case 'thumbnail':
          await this.generateThumbnail(job.data);
          break;
        default:
          this.logger.warn(`未知的图片任务类型: ${job.name}`);
      }

      this.logger.log(`图片任务 [${job.name}] 处理完成，任务ID: ${job.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(`图片任务 [${job.name}] 处理失败: ${message}`, stack);
      // 抛出异常以触发重试机制
      throw error;
    }
  }

  /**
   * 压缩图片
   * 使用 Sharp 库将图片转换为 WebP 格式，降低体积
   * @param data 包含源文件路径和输出路径的任务数据
   */
  private async compressImage(data: {
    inputPath: string;
    outputPath?: string;
    quality?: number;
  }) {
    const {
      inputPath,
      outputPath = inputPath.replace(
        path.extname(inputPath),
        '_compressed.webp',
      ),
      quality = 80,
    } = data;

    // 检查源文件是否存在
    if (!fs.existsSync(inputPath)) {
      throw new Error(`源文件不存在: ${inputPath}`);
    }

    // 使用 Sharp 进行图片压缩和格式转换
    await sharp(inputPath)
      .webp({ quality }) // 转为 WebP 格式，指定质量
      .toFile(outputPath);

    this.logger.log(
      `图片压缩完成: ${inputPath} -> ${outputPath}, 质量: ${quality}`,
    );

    return { inputPath, outputPath };
  }

  /**
   * 生成缩略图
   * 使用 Sharp 库将图片缩放到指定尺寸
   * @param data 包含源文件路径、输出路径和缩略图尺寸的任务数据
   */
  private async generateThumbnail(data: {
    inputPath: string;
    outputPath?: string;
    width?: number;
    height?: number;
  }) {
    const {
      inputPath,
      outputPath = inputPath.replace(
        path.extname(inputPath),
        '_thumbnail.webp',
      ),
      width = 200,
      height = 200,
    } = data;

    // 检查源文件是否存在
    if (!fs.existsSync(inputPath)) {
      throw new Error(`源文件不存在: ${inputPath}`);
    }

    // 使用 Sharp 生成缩略图
    await sharp(inputPath)
      .resize(width, height, {
        // 缩放模式：覆盖指定区域，可能裁剪
        fit: 'cover',
        // 裁剪位置：居中
        position: 'center',
      })
      .webp({ quality: 80 })
      .toFile(outputPath);

    this.logger.log(
      `缩略图生成完成: ${inputPath} -> ${outputPath}, 尺寸: ${width}x${height}`,
    );

    return { inputPath, outputPath, width, height };
  }
}
