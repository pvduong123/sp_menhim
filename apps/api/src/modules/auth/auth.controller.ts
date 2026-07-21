import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('refresh')
  refresh() {
    return { message: 'Refresh token rotation will be implemented with persisted sessions.' };
  }

  @Post('logout')
  logout() {
    return { success: true };
  }

  @Get('me')
  me() {
    return { message: 'Attach JWT guard to return current user.' };
  }
}
