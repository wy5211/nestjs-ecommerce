import { IsString, IsInt, IsOptional } from 'class-validator';

/**
 * 合并分片 DTO
 * 用于请求服务端将已上传的所有分片合并为完整文件
 */
export class MergeChunksDto {
  /** 文件哈希值，用于定位分片目录 */
  @IsString()
  fileHash: string;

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

  /** 总分片数 */
  @IsInt()
  totalChunks: number;
}
