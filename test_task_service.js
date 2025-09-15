const path = require('path');

// Set up the environment to load TypeScript
require('ts-node/register');

// Set the correct working directory
process.chdir(path.join(__dirname, 'src'));

// Now we can import and test TaskService
const { TaskService } = require('./src/services/TaskService');

async function testTaskService() {
  try {
    console.log('Testing TaskService...');
    
    const taskService = new TaskService();
    
    // Test getting tags for a task (this was failing before)
    console.log('Testing getTaskTags method...');
    const tags = await taskService.getTaskTags(1);
    console.log('✓ getTaskTags method works! Tags:', tags);
    
    // Test creating a simple task
    console.log('Testing createTask method...');
    const newTask = await taskService.createTask({
      title: 'Test Task',
      description: 'Testing database connection',
      priority: 1,
      completed: false
    });
    console.log('✓ createTask method works! New task ID:', newTask.id);
    
    console.log('All tests passed! Database is working correctly.');
    
  } catch (error) {
    console.error('Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

testTaskService();