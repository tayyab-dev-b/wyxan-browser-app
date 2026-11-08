import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Site, SiteDocument } from './site.schema';

@Injectable()
export class SitesService {
  constructor(
    @InjectModel(Site.name) private siteModel: Model<SiteDocument>,
  ) {}

  async findByAddress(address: string) {
    const site = await this.siteModel
      .findOne({ address }, { _id: 0, __v: 0 })
      .exec();
    if (!site) {
      throw new NotFoundException('No site lives at ' + address);
    }
    return site;
  }
}
