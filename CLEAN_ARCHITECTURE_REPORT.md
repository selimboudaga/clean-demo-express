# Clean Architecture in this Project — A Beginner's Step-by-Step Guide

This document explains, step by step, how **Clean Architecture** is set up in this small Express + TypeScript project. It is written for someone who has never used Clean Architecture before. We will go through every layer, in the exact order we built them, and explain **what each piece does**, **why it exists**, and **how the layers talk to each other**.

By the end you should be able to look at any file in `src/` and know which layer it belongs to and why.

---

## Table of Contents

1. [The big idea (why bother?)](#1-the-big-idea-why-bother)
2. [The Dependency Rule (the one rule to remember)](#2-the-dependency-rule-the-one-rule-to-remember)
3. [Project folder structure](#3-project-folder-structure)
4. [Layer 1 — Domain (the heart)](#4-layer-1--domain-the-heart)
5. [Layer 2 — Infrastructure (the details)](#5-layer-2--infrastructure-the-details)
6. [Layer 3 — Application (the use cases)](#6-layer-3--application-the-use-cases)
7. [Layer 4 — Presentation (the outside world)](#7-layer-4--presentation-the-outside-world)
8. [The Composition Root — wiring it all together](#8-the-composition-root--wiring-it-all-together)
9. [A full request, traced end to end](#9-a-full-request-traced-end-to-end)
10. [Summary cheat sheet](#10-summary-cheat-sheet)

---

## 1. The big idea (why bother?)

Imagine your application as a set of **circles inside circles** (like an onion).

- In the **very center** are the things that are most important and least likely to change: your business rules — *what a "User" is*, *what it means to create one*.
- On the **outside** are the things that change often and are just "details": the web framework (Express), the database, the file system, the JSON format of an HTTP request.

Clean Architecture keeps the **center pure** and pushes all the "messy details" to the **outside**. The benefit: you could swap Express for another framework, or swap the file storage for a real database, **without touching your business rules at all**.

We separate the code into four layers:

```
        ┌─────────────────────────────────────────┐
        │           Presentation                  │   ← Express controllers (outermost)
        │   ┌─────────────────────────────────┐   │
        │   │         Application             │   │   ← Use cases, DTOs, factories
        │   │   ┌─────────────────────────┐   │   │
        │   │   │        Domain           │   │   │   ← Entities + repository interfaces (innermost)
        │   │   └─────────────────────────┘   │   │
        │   └─────────────────────────────────┘   │
        └─────────────────────────────────────────┘
              Infrastructure implements the interfaces
              defined in Domain (it "plugs in" from outside)
```

---

## 2. The Dependency Rule (the one rule to remember)

> **Source code dependencies always point INWARD. Nothing in an inner layer knows anything about an outer layer.**

In plain words:

- The **Domain** knows nothing about the Application, Presentation, or the database.
- The **Application** may use the Domain, but knows nothing about Express or the file system.
- The **Presentation** (Express) may use the Application, but the Application never imports Express.

How do we let the center *use* a database if it isn't allowed to *know* about the database? With an **interface** (a contract). The Domain **defines** the contract (`IUserRepository`), and the outer Infrastructure layer **implements** it. This trick is called **Dependency Inversion**, and it is the secret that makes everything work.

---

## 3. Project folder structure

```
src/
├── domain/                         ← Layer 1: the heart (no dependencies)
│   ├── entities/
│   │   └── user.ts                 ← the User entity
│   └── abstracts/
│       └── IuserRepository.ts      ← the repository CONTRACT (interface)
│
├── infrastructure/                 ← Layer 2: the "detail" that implements the contract
│   └── repositories/
│       └── userRepository.ts       ← file-based implementation of IUserRepository
│
├── application/                    ← Layer 3: the use cases (what the app can DO)
│   └── user/
│       ├── dtos/
│       │   ├── createUserDto.ts    ← shape of data coming IN for "create"
│       │   └── updateUserDto.ts    ← shape of data coming IN for "update"
│       ├── factories/
│       │   └── userFactory.ts      ← builds/updates User entities from DTOs
│       └── usecases/
│           └── userUsecase.ts      ← create / getById / update logic
│
├── presentation/                   ← Layer 4: the outside world (HTTP)
│   └── user/
│       └── userController.ts       ← Express routes + request/response handling
│
└── index.ts                        ← the Composition Root (wires everything together)
```

Now let's build it up **from the inside out**, exactly the order the project was created.

---

## 4. Layer 1 — Domain (the heart)

The Domain is the **center of the onion**. It contains the pure business concepts. It imports **nothing** from any other layer — no Express, no `fs`, no DTOs. If you deleted the rest of the project, the Domain would still make sense on its own.

We built two things here: **the entity** and **the repository interface**.

### 4.1 The Entity — `src/domain/entities/user.ts`

An **entity** is a business object: the thing your application is fundamentally *about*. Here it is a `User`, which has an `id` and a `name`.

```typescript
class User {
  id: string;
  name: string;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
  }
}

export default User;
```

**What to notice:**

- It is a plain class. No database annotations, no framework imports. It doesn't know *how* it will be stored or *how* it arrived. It just represents "a User in our system."
- This purity is the whole point. A `User` means the same thing whether it came from a file, a database, or a test.

### 4.2 The Repository Interface — `src/domain/abstracts/IuserRepository.ts`

Here is the clever part. The Domain **needs a way to save and load users**, but it is not allowed to know about files or databases (those are outer details). So instead of a real implementation, the Domain defines a **contract** — an interface — describing *what* operations must exist, without saying *how*.

```typescript
import User from "../entities/user";

interface IUserRepository {
  create(user: User): Promise<User>;
  findById(id: string): Promise<User | null>;
  update(user: User): Promise<User>;
}

export default IUserRepository;
```

**What to notice:**

- It only talks in terms of the `User` entity. No mention of files, SQL, or JSON.
- The `I` prefix is a common convention meaning "Interface."
- This interface is a **promise**: "Someone, somewhere, will provide these three methods. I (the Domain/Application) will just call them and trust that they work."
- Because the *interface* lives in the inner layer but the *implementation* lives in an outer layer, the dependency arrow is **inverted** — the outer layer depends on the inner one, never the reverse. This is **Dependency Inversion** in action.

> **Beginner takeaway:** The Domain says *"I need something that can create/find/update users"* — like writing a job description. It does **not** hire the actual worker. That happens next, in Infrastructure.

---

## 5. Layer 2 — Infrastructure (the details)

Infrastructure is where the **real, messy, technology-specific code** lives: talking to a database, reading files, calling external APIs. It sits on the **outside** of the onion.

Its job here is to **fulfill the contract** the Domain defined. It provides the actual worker for the "job description" `IUserRepository`.

### The Repository Implementation — `src/infrastructure/repositories/userRepository.ts`

In this demo, we "persist" users to a JSON file on disk (`data/users.json`). In a real app this would be PostgreSQL, MongoDB, etc. — but the Domain and Application **would not care**, because they only ever see the interface.

```typescript
import { promises as fs } from "fs";
import path from "path";
import User from "../../domain/entities/user";
import IUserRepository from "../../domain/abstracts/IuserRepository";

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
```

**What to notice:**

- The line `class UserRepository implements IUserRepository` is the contract being fulfilled. TypeScript will now **force** this class to have exactly the `create`, `findById`, and `update` methods the interface demands. If we forget one, or get a type wrong, compilation fails. The interface is enforced, not just documentation.
- All the "dirty" technical detail — file paths, `fs`, `JSON.parse`, the "file not found = empty list" handling — is **trapped inside this file**. None of it leaks into the inner layers.
- Notice the dependency direction: this outer file **imports from the Domain** (`User`, `IUserRepository`). That's allowed — dependencies point inward. The Domain never imports from here.

> **Beginner takeaway:** If tomorrow you switch from a JSON file to MongoDB, you write a **new** class `MongoUserRepository implements IUserRepository` and change **one line** in the composition root (Section 8). Nothing else in the app changes. That is the payoff of all this structure.

---

## 6. Layer 3 — Application (the use cases)

The Application layer describes **what your app can actually do** — its features, as steps. If the Domain is "what a User *is*," the Application is "how we *create*, *fetch*, and *update* a User."

This layer orchestrates: it takes input, applies rules, calls the repository (through the interface!), and returns a result. It knows about the Domain, but still knows **nothing** about Express or files.

We built three kinds of things here: **DTOs**, **factories**, and **use cases**.

### 6.1 DTOs — `src/application/user/dtos/`

**DTO** stands for **Data Transfer Object**. It is a simple shape describing the data that comes *into* a use case. It exists so that the raw, untrusted outside data has a defined structure before we act on it.

`createUserDto.ts` — the data needed to create a user:

```typescript
interface CreateUserDto {
  name: string;
}

export default CreateUserDto;
```

`updateUserDto.ts` — the data allowed when updating (name is optional, because an update may be partial):

```typescript
interface UpdateUserDto {
  name?: string;
}

export default UpdateUserDto;
```

**What to notice:**

- A DTO is **not** an entity. `CreateUserDto` has no `id` — because the client doesn't get to choose the id; the system generates it. The DTO models "what the caller may send," while the entity models "what a User truly is."
- Keeping these separate protects the Domain from being shaped by whatever the outside world happens to send.

### 6.2 Factory — `src/application/user/factories/userFactory.ts`

A **factory** is a helper whose single responsibility is to **build entities correctly**. Rather than scattering "how to create a valid User" all over the code, we put those rules in one place.

```typescript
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
```

**What to notice:**

- `create` turns a **DTO into a new User entity**: it validates the name, generates a fresh `id` (`randomUUID()`), and returns a `User`. This is where a DTO "becomes" a real domain object.
- `update` takes an **existing** User plus an update DTO and returns a **new** User with the change applied. It only touches `name` if the caller actually provided one (`dto.name !== undefined`), which is what makes a *partial* update possible.
- Validation rules ("name is required," "name cannot be empty") live here, close to entity creation — not in the controller, and not in the database.

### 6.3 Use Case — `src/application/user/usecases/userUsecase.ts`

A **use case** represents an action a user of the system can perform. It is the "conductor" of the orchestra: it uses DTOs (input), factories (to build entities), and the repository interface (to persist/load), tying them together into one meaningful operation.

In this project the three user operations are grouped into a single `UserUsecase` class with one method each.

```typescript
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
```

**What to notice — this is the most important file to understand:**

- **The constructor asks for `IUserRepository` — the INTERFACE, not the concrete file-based class.** This is the heart of Clean Architecture. The use case says, *"give me anything that fulfills this contract, and I'll use it."* It has no idea whether that thing is a JSON file, a database, or a fake used in a test. This is called **Dependency Injection** (the dependency is handed *in* from outside, not created inside).
- Look at `create`: it doesn't build the `User` itself, and it doesn't write any file. It **delegates**: the factory builds the entity, the repository saves it. The use case just coordinates the steps.
- Look at `update`: it shows a real business *flow* — first load the existing user; if it doesn't exist, return `null` (a signal the caller will turn into a "404 Not Found"); otherwise apply the change via the factory and save. This decision logic belongs here in the Application layer, not in the controller and not in the database.
- Still **no Express, no `fs` here.** This whole layer could run in a unit test with a fake in-memory repository, and it would work identically.

> **Beginner takeaway:** A use case is a recipe. The DTO is the list of ingredients you're handed, the factory is the technique for combining them, and the repository is the pantry/fridge. The use case follows the recipe — it doesn't grow the vegetables or build the fridge.

---

## 7. Layer 4 — Presentation (the outside world)

The Presentation layer is the **doorway** between the outside world (HTTP clients, browsers, mobile apps) and your application. Here — and **only** here — do we deal with Express, HTTP methods, status codes, and JSON request/response bodies.

Its job is narrow but important:
1. Receive an HTTP request.
2. Pull the relevant data out of it (`req.body`, `req.params`).
3. Call the right **use case**.
4. Translate the result (or an error) back into an **HTTP response** (status code + JSON).

### The Controller — `src/presentation/user/userController.ts`

```typescript
import { Request, Response, Router } from "express";
import UserUsecase from "../../application/user/usecases/userUsecase";

class UserController {
  public readonly router: Router;

  constructor(private readonly userUsecase: UserUsecase) {
    this.router = Router();
    this.registerRoutes();
  }

  private registerRoutes(): void {
    this.router.post("/", this.create);
    this.router.get("/:id", this.getById);
    this.router.patch("/:id", this.update);
  }

  private create = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userUsecase.create({ name: req.body?.name });
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  private getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userUsecase.getById(String(req.params.id));
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  private update = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userUsecase.update(String(req.params.id), {
        name: req.body?.name,
      });
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
}

export default UserController;
```

**What to notice:**

- The controller depends on `UserUsecase` (the Application layer). Dependencies still point **inward**. The use case never imports the controller.
- **Routes are mapped to handlers** in `registerRoutes`: `POST /` → create, `GET /:id` → fetch, `PATCH /:id` → update. The `router` is exposed so the app can mount it (see Section 8).
- **Each handler is thin.** It extracts data (`req.body?.name`, `req.params.id`), calls **one** use-case method, and shapes the response. It contains **no business logic** — no validation of the name, no "does this user exist" logic. That all lives in the Application/Domain layers. This is deliberate: keeping controllers thin means the real logic is reusable and testable without HTTP.
- **Translating results into HTTP:**
  - Success on create → `201 Created`.
  - Success on read/update → `200 OK`.
  - Use case returned `null` (user not found) → `404 Not Found`.
  - Use case threw an error (e.g. "name is required") → `400 Bad Request` with the message.
- This mapping from "application result" to "HTTP meaning" is exactly the Presentation layer's responsibility, and it belongs nowhere else.

> **Beginner takeaway:** The controller is a translator/receptionist. It speaks "HTTP" on one side and "use case method calls" on the other. If you built a CLI or a gRPC interface instead of a web API, you'd write a new Presentation layer and **reuse the exact same use cases**.

---

## 8. The Composition Root — wiring it all together

We've built four independent layers. But notice a problem: everyone asks for their dependency through an **interface** or a constructor argument, and **nobody creates the concrete objects**. The use case wants an `IUserRepository` but never does `new UserRepository()`. The controller wants a `UserUsecase` but never creates one.

So *who* actually builds the real objects and plugs them together? A single place called the **Composition Root**. In this project it is `src/index.ts`. This is where "abstract" meets "concrete."

### `src/index.ts`

```typescript
import express from "express";

// Infrastructure
import UserRepository from "./infrastructure/repositories/userRepository";
// Application (user)
import UserUsecase from "./application/user/usecases/userUsecase";
// Presentation (user)
import UserController from "./presentation/user/userController";

// --- Composition root: build the dependency graph from the outside in ---
const userRepository = new UserRepository();
const userUsecase = new UserUsecase(userRepository);
const userController = new UserController(userUsecase);

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/users", userController.router);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

export default app;
```

**What to notice — read these three lines slowly, they are the whole architecture in miniature:**

```typescript
const userRepository = new UserRepository();          // 1. build the CONCRETE detail
const userUsecase   = new UserUsecase(userRepository); // 2. inject it where an IUserRepository is needed
const userController = new UserController(userUsecase); // 3. inject the use case into the controller
```

- **Line 1** creates the *concrete* `UserRepository` (the file-based one). This is the **only** place in the entire app that knows which specific implementation we're using.
- **Line 2** hands that repository into the use case. The use case's constructor type is `IUserRepository`, and `UserRepository implements IUserRepository`, so TypeScript is happy. The use case still doesn't know it's a file — it just sees the interface.
- **Line 3** hands the use case into the controller.

This assembling of objects "from the inside out" and injecting them via constructors is called **Dependency Injection**, and doing it all in one central place is the **Composition Root** pattern.

- `app.use("/users", userController.router)` mounts the controller's routes under the `/users` path. So `POST /` inside the controller actually becomes `POST /users`, `GET /:id` becomes `GET /users/:id`, and so on.
- **Want to switch to a real database?** Write `MongoUserRepository implements IUserRepository`, then change **only line 1** to `const userRepository = new MongoUserRepository();`. Every other file stays untouched. *That* is the reward for all this separation.

---

## 9. A full request, traced end to end

Let's follow one real request — **creating a user** — through every layer, so you can see the pieces cooperate.

**Request:** `POST /users` with JSON body `{ "name": "Alice" }`

```
┌────────────────────────────────────────────────────────────────────────────┐
│ 1. PRESENTATION — userController.create()                                    │
│    • Express matches POST /users → the create handler.                       │
│    • Reads req.body.name  →  "Alice"                                         │
│    • Calls  userUsecase.create({ name: "Alice" })                           │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                 ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ 2. APPLICATION — UserUsecase.create(dto)                                     │
│    • Calls  UserFactory.create(dto)  to build a valid User entity           │
│    • Then calls  userRepository.create(user)  (via the IUserRepository       │
│      interface — it does NOT know it's a file)                               │
└───────────────┬──────────────────────────────────┬───────────────────────────┘
                ▼                                    ▼
┌───────────────────────────────┐   ┌──────────────────────────────────────────┐
│ 2a. APPLICATION — UserFactory │   │ 3. INFRASTRUCTURE — UserRepository.create │
│   • Trims/validates the name  │   │   • Reads data/users.json                 │
│   • Generates a UUID for id   │   │   • Checks the id isn't taken             │
│   • Returns new User(id,name) │   │   • Appends the user, writes the file     │
│           ▲                   │   │   • Returns the saved User                │
│           │ uses              │   └──────────────────────────────────────────┘
│           ▼                   │
│   DOMAIN — User entity        │  ← the pure business object flows through it all
└───────────────────────────────┘
                                 ▲
                                 │ returns the saved User back up
                                 ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ 4. BACK IN PRESENTATION — userController.create()                            │
│    • Use case returned the created User                                      │
│    • res.status(201).json(user)  →  sent to the client                       │
│    • If anything threw → res.status(400).json({ error: message })           │
└────────────────────────────────────────────────────────────────────────────┘
```

Notice how the data flows **inward** (HTTP → controller → use case → factory/repository) and the result flows **back outward**, and how each layer only ever talks to its immediate neighbor through a clean boundary. The Domain `User` object rides through all of them, unchanged and framework-free.

---

## 10. Summary cheat sheet

| Layer | Folder | What lives here | Depends on | Knows about Express/files? |
|-------|--------|-----------------|------------|----------------------------|
| **Domain** | `domain/` | `User` entity, `IUserRepository` interface | Nothing | ❌ No |
| **Infrastructure** | `infrastructure/` | `UserRepository` (file-based impl) | Domain | ✅ Yes (files) — that's its job |
| **Application** | `application/` | `UserUsecase`, DTOs, `UserFactory` | Domain (interface only) | ❌ No |
| **Presentation** | `presentation/` | `UserController` (Express routes) | Application | ✅ Yes (HTTP) — that's its job |
| **Composition Root** | `index.ts` | Builds & injects everything, starts server | All layers | ✅ Yes |

### The order we built it (and why)

1. **Domain first** — define *what a User is* (`User`) and *what we need to do with storage* (`IUserRepository`). Start from the stable core.
2. **Infrastructure** — provide the *real* storage that fulfills the contract (`UserRepository implements IUserRepository`).
3. **Application** — define *what the app can do* (`UserUsecase`), using DTOs for input and the factory to build entities, calling storage only through the interface.
4. **Presentation** — expose those actions to the outside world over HTTP (`UserController`).
5. **Composition Root** — in `index.ts`, create the concrete objects and inject them together, then start the server.

### The three ideas that make it "Clean"

1. **The Dependency Rule** — code dependencies always point inward; inner layers never import outer ones.
2. **Dependency Inversion** — inner layers define interfaces (`IUserRepository`); outer layers implement them. This is what lets the pure center "use" the messy outside without depending on it.
3. **Dependency Injection at the Composition Root** — one central place (`index.ts`) builds the concrete objects and hands them in, so every other file stays decoupled and easily testable.

Master those three ideas and you understand this entire project — and Clean Architecture in general.
