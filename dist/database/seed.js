"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const connection_1 = __importDefault(require("./connection"));
async function seedDatabase() {
    try {
        await connection_1.default.connect();
        console.log('Seeding database with initial data...');
        // Insert default projects
        await connection_1.default.run(`
      INSERT OR IGNORE INTO projects (name, emoji, color) VALUES 
        ('Personal', '🏠', '#3B82F6'),
        ('Work', '💼', '#10B981'),
        ('Shopping', '🛒', '#F59E0B')
    `);
        // Insert default tags
        await connection_1.default.run(`
      INSERT OR IGNORE INTO tags (name, color) VALUES 
        ('urgent', '#EF4444'),
        ('meeting', '#8B5CF6'),
        ('report', '#06B6D4'),
        ('review', '#84CC16'),
        ('personal', '#6B7280'),
        ('work', '#059669'),
        ('shopping', '#D97706')
    `);
        // Insert default user preferences
        await connection_1.default.run(`
      INSERT OR IGNORE INTO user_preferences (id) VALUES (1)
    `);
        // Insert sample tasks
        await connection_1.default.run(`
      INSERT OR IGNORE INTO tasks (title, description, priority, project_id) VALUES 
        ('Welcome to HungxNaver Task!', 'This is a sample task to get you started. You can edit or delete it.', 2, 1),
        ('Try AI parsing', 'Type something like "Call client tomorrow at 2pm #urgent" in the AI parse field', 3, 2),
        ('Organize your projects', 'Create custom projects with emojis and colors', 1, 1)
    `);
        console.log('✓ Database seeded successfully');
    }
    catch (error) {
        console.error('Database seeding failed:', error);
        throw error;
    }
}
// Run seeding if this file is executed directly
if (require.main === module) {
    seedDatabase()
        .then(() => {
        console.log('Database seeding completed');
        process.exit(0);
    })
        .catch((error) => {
        console.error('Database seeding failed:', error);
        process.exit(1);
    });
}
exports.default = seedDatabase;
//# sourceMappingURL=seed.js.map