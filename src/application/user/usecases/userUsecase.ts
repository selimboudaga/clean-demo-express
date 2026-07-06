import User from "../../../domain/entities/user";
import IUserRepository from "../../../domain/abstracts/IuserRepository";
import CreateUserDto from "../dtos/createUserDto";
import UpdateUserDto from "../dtos/updateUserDto";
import UserFactory from "../factories/userFactory";

class UserUsecase {
  constructor(private readonly userRepository: IUserRepository) {}

  async create(dto: CreateUserDto): Promise<User> {
    const user = UserFactory.create(dto);
    return this.userRepository.create(user);
  }

  async getById(id: string): Promise<User | null> {
    if (!id) {
      throw new Error("id is required");
    }
    return this.userRepository.findById(id);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User | null> {
    if (!id) {
      throw new Error("id is required");
    }

    const existing = await this.userRepository.findById(id);
    if (!existing) {
      return null;
    }

    const updated = UserFactory.update(existing, dto);
    return this.userRepository.update(updated);
  }
}

export default UserUsecase;
