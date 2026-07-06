import { promises as fs } from "fs";
import path from "path";
import User from "../../domain/entities/user";
import IUserRepository from "../../domain/abstracts/IuserRepository";

// Simple file-based persistence for the demo. Data is stored as a JSON array
// of users at data/users.json (relative to the project root).
const DATA_FILE = path.join(__dirname, "..", "..", "..", "data", "users.json");

class UserRepository implements IUserRepository {
  private async readAll(): Promise<User[]> {
    try {
      const raw = await fs.readFile(DATA_FILE, "utf-8");
      const records = JSON.parse(raw) as Array<{ id: string; name: string }>;
      return records.map((r) => new User(r.id, r.name));
    } catch (err: unknown) {
      // Missing file means an empty store; anything else is a real error.
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return [];
      }
      throw err;
    }
  }

  private async writeAll(users: User[]): Promise<void> {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2), "utf-8");
  }

  async create(user: User): Promise<User> {
    const users = await this.readAll();
    if (users.some((u) => u.id === user.id)) {
      throw new Error(`User with id "${user.id}" already exists`);
    }
    users.push(user);
    await this.writeAll(users);
    return user;
  }

  async findById(id: string): Promise<User | null> {
    const users = await this.readAll();
    return users.find((u) => u.id === id) ?? null;
  }

  async update(user: User): Promise<User> {
    const users = await this.readAll();
    const index = users.findIndex((u) => u.id === user.id);
    if (index === -1) {
      throw new Error(`User with id "${user.id}" not found`);
    }
    users[index] = user;
    await this.writeAll(users);
    return user;
  }
}

export default UserRepository;
