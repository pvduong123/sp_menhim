import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, Roles } from '../../common/auth.decorators';
import { AuthUser } from '../../common/auth.types';
import { PaginationDto } from '../../common/pagination.dto';
import { UsersService } from './users.service';
import { AssignShopDto, CreateUserDto, UpdateUserDto } from './users.dto';

@ApiTags('Users')
@Roles(UserRole.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(@Query() query: PaginationDto) {
    return this.usersService.list(query);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.usersService.detail(id);
  }

  @Post()
  create(@Body() dto: CreateUserDto, @CurrentUser() actor: AuthUser) {
    return this.usersService.create(dto, actor);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() actor: AuthUser) {
    return this.usersService.update(id, dto, actor);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.usersService.deactivate(id, actor);
  }

  @Post(':id/shops')
  assignShop(@Param('id') id: string, @Body() dto: AssignShopDto, @CurrentUser() actor: AuthUser) {
    return this.usersService.assignShop(id, dto, actor);
  }

  @Delete(':id/shops/:shopId')
  unassignShop(@Param('id') id: string, @Param('shopId') shopId: string, @CurrentUser() actor: AuthUser) {
    return this.usersService.unassignShop(id, shopId, actor);
  }
}
