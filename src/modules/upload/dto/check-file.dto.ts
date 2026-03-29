import { IsString, IsInt, IsOptional } from 'class-validator';

/**
 * 秒传/断点续传检查 DTO
 * 用于检查文件是否已存在，或哪些分片已上传
 */
export class CheckFileDto {
  /** 文件哈希值（MD5），用于唯一标识文件 */
  @IsString()
  fileHash: string;

  /** 原始文件名 */
  @IsString()
  filename: string;

  /** 文件总大小（字节） */
  @IsInt()
  fileSize: number;

  /** 文件 MIME 类型 */
  @IsString()
  @IsOptional()
  mimeType?: string;
}
