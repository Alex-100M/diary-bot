const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Load entries from last 7 days
const loadWeek = () => {
  const diaryDir = path.join(__dirname, 'entries');
  const entries = [];
  
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const filePath = path.join(diaryDir, `${dateStr}.json`);
    
    if (fs.existsSync(filePath)) {
      entries.push(JSON.parse(fs.readFileSync(filePath, 'utf-8')));
    }
  }
  
  return entries;
};

// Analyze week with AI
const analyzeWeek = async () => {
  const entries = loadWeek();
  
  if (entries.length === 0) {
    console.log('No entries to analyze');
    return;
  }

  const summary = entries
    .map((e, i) => `Day ${i + 1} (${e.date}):\n- Done: ${e.done}\n- Grateful: ${e.grateful}\n- Goals: ${e.goals}\n- Belief: ${e.beliefs}`)
    .join('\n\n');

  const prompt = `Ты - личный коуч Алекса. Проанализируй его дневник успеха за неделю и дай советы.

ЗАПИСИ:
${summary}

Дай:
1. Что хорошего происходит
2. Где он застревает
3. Ключевые паттерны
4. 3 совета для прорыва`;

  // Call Claude via API (uses session context)
  console.log('🤖 Analyzing week with AI...\n');
  console.log(prompt);
  
  // This would be called via your session context
  // For now, just save the prompt
  const analysisPath = path.join(__dirname, 'analysis-pending.txt');
  fs.writeFileSync(analysisPath, prompt);
  console.log('\n✅ Analysis prompt saved to analysis-pending.txt');
};

analyzeWeek();
