import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Site, SiteDocument } from './site.schema.js';

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

@Injectable()
export class SearchService {
  constructor(
    @InjectModel(Site.name) private siteModel: Model<SiteDocument>,
  ) {}

  async search(q: string) {
    const query = (q ?? '').trim().toLowerCase();
    if (!query) return [];
    const sites = await this.siteModel.find().exec();
    const results: { address: string; title: string; snippet: string }[] = [];

    for (const site of sites) {
      const text = stripTags(site.html);
      const haystack = (site.title + ' ' + text).toLowerCase();
      if (!haystack.includes(query)) continue;

      const textIdx = text.toLowerCase().indexOf(query);
      let snippet: string;
      if (textIdx === -1) {
        snippet = text.slice(0, 90) + (text.length > 90 ? '...' : '');
      } else {
        const start = Math.max(0, textIdx - 35);
        const end = Math.min(text.length, textIdx + query.length + 55);
        snippet =
          (start > 0 ? '...' : '') +
          text.slice(start, end) +
          (end < text.length ? '...' : '');
      }
      results.push({ address: site.address, title: site.title, snippet });
    }
    return results;
  }
}
