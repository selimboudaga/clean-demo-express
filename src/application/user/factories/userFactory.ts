import { randomUUID } from "crypto";
import User from "../../../domain/entities/user";
import CreateUserDto from "../dtos/createUserDto";
import UpdateUserDto from "../dtos/updateUserDto";

// Maps DTOs onto domain entities. Owns the rules for building a new User and
// for applying a partial update to an existing one.
class UserFactory {
  static create(dto: CreateUserDto): User {
    const name = dto.name?.trim();
    if (!name) {
      throw new Error("name is required");
    }
    return new User(randomUUID(), name);
  }

  static update(user: User, dto: UpdateUserDto): User {
    const updated = new User(user.id, user.name);

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (!name) {
        throw new Error("name cannot be empty");
      }
      updated.name = name;
    }

    return updated;
  }
}

export default UserFactory;
