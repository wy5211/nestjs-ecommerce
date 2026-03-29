import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';

/**
 * UUID 正则表达式
 *
 * 匹配标准的 UUID v4 格式：xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 * 也支持不带连字符的格式。
 */
const UUID_REGEX =
  /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

/**
 * 自定义 UUID 解析管道
 *
 * 验证输入值是否为有效的 UUID 格式。
 * 如果格式无效，抛出 400 Bad Request 异常。
 *
 * 与内置的 ParseUUIDPipe 相比：
 * - 支持可选参数（通过 optional 标志）
 * - 提供自定义错误消息
 *
 * @example
 * // 必传参数
 * @Get(':id')
 findOne(@Param('id', new ParseUuidPipe()) id: string) { ... }
 *
 * // 可选参数（为空时返回 undefined）
 * @Get(':id')
 findOne(@Param('id', new ParseUuidPipe({ optional: true })) id?: string) { ... }
 */
@Injectable()
export class ParseUuidPipe implements PipeTransform<
  string,
  string | undefined
> {
  /** 是否为可选参数 */
  private readonly optional: boolean;

  /** 自定义错误消息 */
  private readonly errorMessage: string;

  constructor(options?: { optional?: boolean; errorMessage?: string }) {
    this.optional = options?.optional ?? false;
    this.errorMessage =
      options?.errorMessage ?? 'ID 格式无效，必须为有效的 UUID';
  }

  transform(value: string, _metadata: ArgumentMetadata): string | undefined {
    // 可选参数且值为空，直接返回 undefined
    if (
      this.optional &&
      (value === undefined || value === null || value === '')
    ) {
      return undefined;
    }

    // 非可选但值为空
    if (!value) {
      throw new BadRequestException('ID 不能为空');
    }

    // 验证 UUID 格式
    if (!UUID_REGEX.test(value)) {
      throw new BadRequestException(this.errorMessage);
    }

    // 返回标准化的 UUID（带连字符的小写格式）
    return value.toLowerCase();
  }
}
