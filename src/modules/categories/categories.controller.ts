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
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

/**
 * 分类控制器
 * 公开接口：列表、树形结构、详情
 * 管理接口：创建（ADMIN/EDITOR）、更新（ADMIN/EDITOR）、删除（ADMIN）
 */
@ApiTags('分类管理')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  /**
   * 获取分类列表（平铺结构）
   * 公开接口，无需认证
   */
  @Get()
  @ApiOperation({ summary: '获取分类列表' })
  findAll() {
    return this.categoriesService.findAll();
  }

  /**
   * 获取树形分类结构
   * 公开接口，无需认证
   */
  @Get('tree')
  @ApiOperation({ summary: '获取树形分类结构' })
  findTree() {
    return this.categoriesService.findTree();
  }

  /**
   * 获取分类详情
   * 公开接口，支持按 ID 或 slug 查询
   */
  @Get(':id')
  @ApiOperation({ summary: '获取分类详情' })
  @ApiParam({ name: 'id', description: '分类 ID 或 slug' })
  findOne(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  /**
   * 创建分类
   * 需要 ADMIN 或 EDITOR 角色
   */
  @Post()
  @ApiOperation({ summary: '创建分类' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  /**
   * 更新分类
   * 需要 ADMIN 或 EDITOR 角色
   */
  @Patch(':id')
  @ApiOperation({ summary: '更新分类' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'EDITOR')
  @ApiParam({ name: 'id', description: '分类 ID' })
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }

  /**
   * 删除分类（软删除）
   * 仅 ADMIN 可操作
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除分类' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiParam({ name: 'id', description: '分类 ID' })
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
