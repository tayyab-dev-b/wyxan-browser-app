import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { SitesService } from './sites.service.js';
import { CreateSiteDto } from './create-site.dto.js';

@Controller('sites')
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Get(':address')
  findByAddress(@Param('address') address: string) {
    return this.sitesService.findByAddress(address);
  }

  @Post()
  create(@Body() dto: CreateSiteDto) {
    return this.sitesService.create(dto);
  }
}
