"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class GetUser {
    constructor(userRepository) {
        this.userRepository = userRepository;
    }
    async execute(id) {
        if (!id) {
            throw new Error("id is required");
        }
        return this.userRepository.findById(id);
    }
}
exports.default = GetUser;
//# sourceMappingURL=getUser.js.map