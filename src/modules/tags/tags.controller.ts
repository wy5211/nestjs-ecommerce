import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { TagsService } from './tags.service.js';
import { CreateTagDto } from './dto/create-tag.dto.js';
import { UpdateTagDto } from './dto/update-tag.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

/**
 * 标签控制器
 * 公开接口：列表、详情
 * 管理接口：创建（ADMIN/EDITOR）、更新（ADMIN/EDITOR）、删除（ADMIN）
 */
@ApiTags('标签管理')
@Controller('tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  /**
   * 获取标签列表
   * 公开接口，无需认证
   */
  @Get()
  @ApiOperation({ summary: '获取标签列表' })
  findAll() {
    return this.tagsService.findAll();
  }

  /**
   * 获取标签详情
   * 公开接口，无需认证
   */
  @Get(':id')
  @ApiOperation({ summary: '获取标签详情' })
  @ApiParam({ name: 'id', description: '标签 ID' })
  findOne(@Param('id') id: string) {
    return this.tagsService.findOne(id);
  }

  /**
   * 创建标签
   * 需要 ADMIN 或 EDITOR 角色
   */
  @Post()
  @ApiOperation({ summary: '创建标签' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  create(@Body() dto: CreateTagDto) {
    return this.tagsService.create(dto);
  }

  /**
   * 更新标签
   * 需要 ADMIN 或 EDITOR 角色
   */
  @Patch(':id')
  @ApiOperation({ summary: '更新标签' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @ApiParam({ name: 'id', description: '标签 ID' })
  update(@Param('id') id: string, @Body() dto: UpdateTagDto) {
    return this.tagsService.update(id, dto);
  }

  /**
   * 删除标签
   * 仅 ADMIN 可操作
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除标签' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiParam({ name: 'id', description: '标签 ID' })
  remove(@Param('id') id: string) {
    return this.tagsService.remove(id);
  }
}
