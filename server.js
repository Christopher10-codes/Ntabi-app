const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Data file paths
const dataPath = path.join(__dirname, 'tasks.json');
const affirmationsPath = path.join(__dirname, 'affirmations.json');
const bibleVersesPath = path.join(__dirname, 'bible-verses.json');

// Initialize files if they don't exist
if (!fs.existsSync(dataPath)) {
  fs.writeFileSync(dataPath, JSON.stringify({ tasks: [] }, null, 2));
}

if (!fs.existsSync(affirmationsPath)) {
  fs.writeFileSync(affirmationsPath, JSON.stringify({ 
    affirmations: [
      "You are capable of amazing things today.",
      "Your potential is limitless and your light shines bright.",
      "Today is a new opportunity to learn and grow."
    ] 
  }, null, 2));
}

if (!fs.existsSync(bibleVersesPath)) {
  fs.writeFileSync(bibleVersesPath, JSON.stringify({ 
    verses: [
      {
        "verse": "For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.",
        "reference": "Jeremiah 29:11"
      },
      {
        "verse": "I can do all things through Christ who strengthens me.",
        "reference": "Philippians 4:13"
      }
    ] 
  }, null, 2));
}

// Helper function to read JSON files
const readJSONFile = (filePath, defaultValue = {}) => {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return defaultValue;
  }
};

// Helper function to write JSON files
const writeJSONFile = (filePath, data) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
    return false;
  }
};

// Helper function to get daily item based on date
const getDailyItem = (items) => {
  const today = new Date();
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
  return items[dayOfYear % items.length];
};

// Routes for tasks (unchanged from previous version)
app.get('/tasks', (req, res) => {
  const tasks = readJSONFile(dataPath, { tasks: [] });
  res.json(tasks);
});

app.post('/tasks', (req, res) => {
  const tasks = readJSONFile(dataPath, { tasks: [] });
  const newTask = {
    id: Date.now().toString(),
    ...req.body,
    createdAt: new Date().toISOString(),
    completed: false
  };
  tasks.tasks.push(newTask);
  const success = writeJSONFile(dataPath, tasks);
  if (success) {
    res.json(newTask);
  } else {
    res.status(500).json({ error: 'Failed to save task' });
  }
});

app.put('/tasks/:id', (req, res) => {
  const tasks = readJSONFile(dataPath, { tasks: [] });
  const taskId = req.params.id;
  const taskIndex = tasks.tasks.findIndex(task => task.id === taskId);
  
  if (taskIndex !== -1) {
    tasks.tasks[taskIndex] = { ...tasks.tasks[taskIndex], ...req.body };
    const success = writeJSONFile(dataPath, tasks);
    if (success) {
      res.json(tasks.tasks[taskIndex]);
    } else {
      res.status(500).json({ error: 'Failed to update task' });
    }
  } else {
    res.status(404).json({ error: 'Task not found' });
  }
});

app.delete('/tasks/:id', (req, res) => {
  const tasks = readJSONFile(dataPath, { tasks: [] });
  const taskId = req.params.id;
  const taskIndex = tasks.tasks.findIndex(task => task.id === taskId);
  
  if (taskIndex !== -1) {
    const deletedTask = tasks.tasks.splice(taskIndex, 1);
    const success = writeJSONFile(dataPath, tasks);
    if (success) {
      res.json({ message: 'Task deleted successfully', task: deletedTask });
    } else {
      res.status(500).json({ error: 'Failed to delete task' });
    }
  } else {
    res.status(404).json({ error: 'Task not found' });
  }
});

// New routes for daily inspiration
app.get('/daily-affirmation', (req, res) => {
  const { affirmations } = readJSONFile(affirmationsPath, { affirmations: [] });
  const dailyAffirmation = getDailyItem(affirmations);
  res.json({ affirmation: dailyAffirmation });
});

app.get('/daily-verse', (req, res) => {
  const { verses } = readJSONFile(bibleVersesPath, { verses: [] });
  const dailyVerse = getDailyItem(verses);
  res.json(dailyVerse);
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});