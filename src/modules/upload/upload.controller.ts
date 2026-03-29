import {
  Controller,
  Post,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { UploadService } from './upload.service.js';
import { ChunkedUploadService } from './chunked-upload.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CheckFileDto } from './dto/check-file.dto.js';
import { UploadChunkDto } from './dto/upload-chunk.dto.js';
import { MergeChunksDto } from './dto/merge-chunks.dto.js';

/**
 * 文件上传控制器
 * 提供图片上传、头像上传、文件删除、大文件切片上传等接口
 */
@Controller('upload')
@UseGuards(AuthGuard('jwt'))
export class UploadController {
  constructor(
    private readonly uploadService: UploadService,
    private readonly chunkedUploadService: ChunkedUploadService,
  ) {}

  /**
   * 单图上传
   * POST /upload/image
   * 使用 Multer FileInterceptor 处理单文件上传，存储到 uploads/images/ 目录
   */
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 限制 5MB
    }),
  )
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }
    return this.uploadService.uploadFile(file, userId);
  }

  /**
   * 多图上传
   * POST /upload/images
   * 使用 Multer FilesInterceptor 处理多文件上传，最多 5 张
   */
  @Post('images')
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      limits: { fileSize: 5 * 1024 * 1024 }, // 每张限制 5MB
    }),
  )
  async uploadImages(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser('id') userId: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('请选择要上传的图片');
    }
    return this.uploadService.uploadMultiple(files, userId);
  }

  /**
   * 头像上传
   * POST /upload/avatar
   * 上传用户头像，存储到 uploads/avatars/ 目录
   */
  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 }, // 头像限制 2MB
    }),
  )
  async uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的头像');
    }
    return this.uploadService.uploadFile(file, userId);
  }

  /**
   * 删除文件
   * DELETE /upload/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteFile(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.uploadService.deleteFile(id, userId);
  }

  /**
   * 秒传/断点续传检查
   * POST /upload/check
   * 根据文件哈希检查文件是否已存在（秒传），以及已上传的分片索引（断点续传）
   */
  @Post('check')
  async checkFile(@Body() checkFileDto: CheckFileDto) {
    // 先检查秒传
    const fileCheck = await this.chunkedUploadService.checkFile(
      checkFileDto.fileHash,
    );

    if (fileCheck.exists) {
      return {
        exists: true,
        upload: fileCheck.upload,
        uploadedChunks: [],
      };
    }

    // 文件不存在，检查断点续传（已上传的分片）
    const { uploadedChunks } = await this.chunkedUploadService.checkChunks(
      checkFileDto.fileHash,
    );

    return {
      exists: false,
      uploadedChunks,
    };
  }

  /**
   * 分片上传
   * POST /upload/chunk
   * 接收单个分片文件和分片元数据
   */
  @Post('chunk')
  @UseInterceptors(FileInterceptor('file'))
  async uploadChunk(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: UploadChunkDto,
    @CurrentUser('id') userId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的分片文件');
    }

    return this.chunkedUploadService.uploadChunk(
      body.fileHash,
      body.chunkIndex,
      body.totalChunks,
      body.filename,
      body.mimeType || 'application/octet-stream',
      body.fileSize || 0,
      file.buffer,
    );
  }

  /**
   * 合并分片
   * POST /upload/merge
   * 将所有已上传的分片合并为完整文件
   */
  @Post('merge')
  async mergeChunks(
    @Body() mergeChunksDto: MergeChunksDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.chunkedUploadService.mergeChunks(
      mergeChunksDto.fileHash,
      mergeChunksDto.filename,
      mergeChunksDto.mimeType || 'application/octet-stream',
      mergeChunksDto.fileSize || 0,
      mergeChunksDto.totalChunks,
      userId,
    );
  }
}
