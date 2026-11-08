import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type VisitDocument = HydratedDocument<Visit>;

@Schema()
export class Visit {
  @Prop({ required: true, trim: true })
  personName!: string;

  @Prop({ required: true, trim: true })
  address!: string;

  @Prop({ required: true })
  at!: Date;

  @Prop({ required: true })
  via!: string;
}

export const VisitSchema = SchemaFactory.createForClass(Visit);
