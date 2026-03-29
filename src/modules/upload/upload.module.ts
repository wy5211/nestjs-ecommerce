import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller.js';
import { UploadService } from './upload.service.js';
import { ChunkedUploadService } from './chunked-upload.service.js';

/**
 * 文件上传模块
 * 提供单文件/多文件上传、大文件切片上传（秒传、断点续传）等功能
 */
@Module({
  controllers: [UploadController],
  providers: [UploadService, ChunkedUploadService],
  exports: [UploadService, ChunkedUploadService],
})
export class UploadModule {}
