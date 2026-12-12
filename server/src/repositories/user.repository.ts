import { User, type UserDoc } from '../models/user.model';
import { toDTO, type WithId } from './mapper';

export type UserDTO = Omit<UserDoc, 'passwordHash'> & { id: string };
export type UserWithPasswordDTO = WithId<UserDoc>;
export type CreateUserInput = Omit<UserDoc, 'createdAt' | 'updatedAt'> & {
  restaurantId: string;
};
export type UpdateUserInput = Partial<
  Omit<UserDoc, 'restaurantId' | 'createdAt' | 'updatedAt'>
>;

function toUserDTO(doc: unknown): UserDTO {
  const { passwordHash: _passwordHash, ...rest } = toDTO<UserDoc>(doc);
  return rest;
}

export const userRepository = {
  async create(input: CreateUserInput): Promise<UserDTO> {
    const doc = await User.create(input as unknown as UserDoc);
    return toUserDTO(doc);
  },

  async findById(id: string): Promise<UserDTO | null> {
    const doc = await User.findById(id);
    return doc ? toUserDTO(doc) : null;
  },

  async findByEmail(restaurantId: string, email: string): Promise<UserWithPasswordDTO | null> {
    const doc = await User.findOne({ restaurantId, email: email.toLowerCase() }).select(
      '+passwordHash',
    );
    return doc ? toDTO<UserDoc>(doc) : null;
  },

  async findByEmailAnyRestaurant(email: string): Promise<UserWithPasswordDTO | null> {
    const doc = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    return doc ? toDTO<UserDoc>(doc) : null;
  },

  async listByRestaurant(restaurantId: string): Promise<UserDTO[]> {
    const docs = await User.find({ restaurantId }).sort({ name: 1 });
    return docs.map(toUserDTO);
  },

  async update(id: string, input: UpdateUserInput): Promise<UserDTO | null> {
    const doc = await User.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return doc ? toUserDTO(doc) : null;
  },

  async deleteById(id: string): Promise<boolean> {
    const result = await User.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
