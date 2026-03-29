import { IsString, IsInt, IsOptional } from 'class-validator';

/**
 * 分片上传 DTO
 * 用于上传单个文件分片
 */
export class UploadChunkDto {
  /** 整个文件的哈希值，用于关联分片 */
  @IsString()
  fileHash: string;

  /** 当前分片索引（从 0 开始） */
  @IsInt()
  chunkIndex: number;

  /** 总分片数 */
  @IsInt()
  totalChunks: number;

  /** 原始文件名 */
  @IsString()
  filename: string;

  /** 文件 MIME 类型 */
  @IsString()
  @IsOptional()
  mimeType?: string;

  /** 文件总大小（字节） */
  @IsInt()
  @IsOptional()
  fileSize?: number;
}
