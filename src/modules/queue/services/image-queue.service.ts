import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

/**
 * 图片处理队列服务
 * 作为生产者向 'image' 队列添加图片处理任务
 */
@Injectable()
export class ImageQueueService {
  constructor(
    @InjectQueue('image') private readonly imageQueue: Queue,
  ) {}

  /**
   * 添加图片处理任务
   * 上传图片后调用，执行压缩和格式转换
   * @param data 图片处理数据
   * @param data.inputPath 源文件路径
   * @param data.outputPath 输出文件路径（可选）
   * @param data.quality 压缩质量（可选，默认 80）
   */
  async processImage(data: {
    inputPath: string;
    outputPath?: string;
    quality?: number;
  }) {
    return this.imageQueue.add('compress', data, {
      // 重试策略：最多 3 次，指数退避
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 3000, // 图片处理初始延迟 3 秒
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }

  /**
   * 添加缩略图生成任务
   * 上传图片后调用，生成指定尺寸的缩略图
   * @param data 缩略图生成数据
   * @param data.inputPath 源文件路径
   * @param data.outputPath 输出文件路径（可选）
   * @param data.width 缩略图宽度（可选，默认 200）
   * @param data.height 缩略图高度（可选，默认 200）
   */
  async generateThumbnail(data: {
    inputPath: string;
    outputPath?: string;
    width?: number;
    height?: number;
  }) {
    return this.imageQueue.add('thumbnail', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 3000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  }
}
