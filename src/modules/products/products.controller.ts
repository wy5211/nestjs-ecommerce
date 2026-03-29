import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { QueryProductDto } from './dto/query-product.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';

/**
 * 商品控制器
 * 公开接口：分页列表、商品详情
 * 认证接口：创建、更新、删除
 */
@ApiTags('商品管理')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /**
   * 分页查询商品列表
   * 公开接口，支持关键词、分类、标签、价格区间、状态筛选
   */
  @Get()
  @ApiOperation({ summary: '获取商品列表' })
  findAll(@Query() query: QueryProductDto) {
    return this.productsService.findAll(query);
  }

  /**
   * 按 slug 获取商品详情
   * 公开接口，自动增加浏览量
   */
  @Get(':slug')
  @ApiOperation({ summary: '获取商品详情' })
  @ApiParam({ name: 'slug', description: '商品 slug' })
  findOne(@Param('slug') slug: string) {
    return this.productsService.findOne(slug);
  }

  /**
   * 创建商品
   * 需要 JWT 认证，自动关联当前用户为作者
   */
  @Post()
  @ApiOperation({ summary: '创建商品' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateProductDto, @Request() req: { user: JwtPayload }) {
    return this.productsService.create(dto, req.user.sub);
  }

  /**
   * 更新商品
   * 需要 JWT 认证，仅作者本人或管理员可操作
   */
  @Patch(':id')
  @ApiOperation({ summary: '更新商品' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', description: '商品 ID' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @Request() req: { user: JwtPayload },
  ) {
    return this.productsService.update(id, dto, req.user.sub, req.user.role);
  }

  /**
   * 删除商品（软删除）
   * 需要 JWT 认证，仅作者本人或管理员可操作
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除商品' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', description: '商品 ID' })
  remove(@Param('id') id: string, @Request() req: { user: JwtPayload }) {
    return this.productsService.remove(id, req.user.sub, req.user.role);
  }
}
