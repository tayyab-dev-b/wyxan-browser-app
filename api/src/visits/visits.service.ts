import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Visit, VisitDocument } from './visit.schema.js';
import { CreateVisitDto } from './create-visit.dto.js';

const ALLOWED_VIA = ['typed', 'link', 'back', 'forward', 'history', 'search'];

@Injectable()
export class VisitsService {
  constructor(
    @InjectModel(Visit.name) private visitModel: Model<VisitDocument>,
  ) {}

  async create(dto: CreateVisitDto) {
    const personName = (dto.personName ?? '').trim();
    const address = (dto.address ?? '').trim().toLowerCase();
    const via = (dto.via ?? '').trim();

    if (!personName || !address) {
      throw new BadRequestException('personName and address are required');
    }
    if (!ALLOWED_VIA.includes(via)) {
      throw new BadRequestException(
        'via must be one of: ' + ALLOWED_VIA.join(', '),
      );
    }

    const at = dto.at ? new Date(dto.at) : new Date();
    if (isNaN(at.getTime())) {
      throw new BadRequestException('at is not a valid date');
    }

    const saved = await new this.visitModel({
      personName,
      address,
      at,
      via,
    }).save();

    return {
      personName: saved.personName,
      address: saved.address,
      at: saved.at,
      via: saved.via,
    };
  }

  async findByPerson(person: string) {
    if (!person || !person.trim()) {
      throw new BadRequestException('person query parameter is required');
    }
    return this.visitModel
      .find({ personName: person.trim() }, { _id: 0, __v: 0 })
      .sort({ at: 1 })
      .exec();
  }
}
