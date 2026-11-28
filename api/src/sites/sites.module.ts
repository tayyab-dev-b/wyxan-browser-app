import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Site, SiteSchema } from './site.schema';
import { SitesService } from './sites.service';
import { SitesController } from './sites.controller';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Site.name, schema: SiteSchema }]),
  ],
  controllers: [SitesController, SearchController],
  providers: [SitesService, SearchService],
  exports: [SitesService],
})
export class SitesModule {}
