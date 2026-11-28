import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Site, SiteSchema } from './site.schema.js';
import { SitesService } from './sites.service.js';
import { SitesController } from './sites.controller.js';
import { SearchService } from './search.service.js';
import { SearchController } from './search.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Site.name, schema: SiteSchema }]),
  ],
  controllers: [SitesController, SearchController],
  providers: [SitesService, SearchService],
  exports: [SitesService],
})
export class SitesModule {}
