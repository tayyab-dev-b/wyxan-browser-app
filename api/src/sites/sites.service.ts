import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Site, SiteDocument } from './site.schema.js';
import { CreateSiteDto } from './create-site.dto.js';
import { sanitizeAndRewriteLinks } from './sanitize.js';

@Injectable()
export class SitesService {
  constructor(
    @InjectModel(Site.name) private siteModel: Model<SiteDocument>,
  ) {}

  async findByAddress(address: string) {
    const normalized = address.trim().toLowerCase();
    const site = await this.siteModel
      .findOne({ address: normalized }, { _id: 0, __v: 0 })
      .exec();
    if (!site) {
      throw new NotFoundException('No site lives at ' + normalized);
    }
    return site;
  }

  async create(dto: CreateSiteDto) {
    const address = (dto.address ?? '').trim().toLowerCase();
    const title = (dto.title ?? '').trim();
    const authorName = (dto.authorName ?? '').trim();
    const rawHtml = dto.html ?? '';

    if (!address || !title || !authorName || !rawHtml.trim()) {
      throw new BadRequestException(
        'address, title, html and authorName are all required',
      );
    }

    const existing = await this.siteModel.findOne({ address }).exec();
    if (existing) {
      throw new ConflictException('Address already taken: ' + address);
    }

    const html = sanitizeAndRewriteLinks(rawHtml);
    const saved = await new this.siteModel({
      address,
      title,
      html,
      authorName,
    }).save();

    return {
      address: saved.address,
      title: saved.title,
      html: saved.html,
      authorName: saved.authorName,
    };
  }
}
