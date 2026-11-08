import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SiteDocument = HydratedDocument<Site>;

@Schema()
export class Site {
  @Prop({ required: true, unique: true, trim: true })
  address!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  html!: string;

  @Prop({ required: true, trim: true })
  authorName!: string;
}

export const SiteSchema = SchemaFactory.createForClass(Site);
