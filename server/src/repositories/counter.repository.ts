import { Counter, type CounterDoc } from '../models/counter.model';
import type { CounterKey } from '../models/constants';
import { toDTO, type WithId } from './mapper';

export type CounterDTO = WithId<CounterDoc>;

export const counterRepository = {
  async next(restaurantId: string, key: CounterKey): Promise<number> {
    const doc = await Counter.findOneAndUpdate(
      { restaurantId, key },
      { $inc: { seq: 1 } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    ).lean();

    return doc?.seq ?? 1;
  },

  async peek(restaurantId: string, key: CounterKey): Promise<number> {
    const doc = await Counter.findOne({ restaurantId, key });
    return doc?.seq ?? 0;
  },

  async reset(restaurantId: string, key: CounterKey, seq = 0): Promise<CounterDTO> {
    const doc = await Counter.findOneAndUpdate(
      { restaurantId, key },
      { $set: { seq } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    );
    return toDTO<CounterDoc>(doc);
  },
};
