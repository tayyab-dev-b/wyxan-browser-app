import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { VisitsService } from './visits.service.js';
import { CreateVisitDto } from './create-visit.dto.js';

@Controller('visits')
export class VisitsController {
  constructor(private readonly visitsService: VisitsService) {}

  @Post()
  create(@Body() dto: CreateVisitDto) {
    return this.visitsService.create(dto);
  }

  @Get()
  findByPerson(@Query('person') person: string) {
    return this.visitsService.findByPerson(person);
  }
}
