const { Telegraf } = require('telegraf');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const bot = new Telegraf(process.env.BOT_TOKEN);

// Diary state tracking
const userState = {};

const diaryDir = path.join(__dirname, 'entries');
if (!fs.existsSync(diaryDir)) fs.mkdirSync(diaryDir);

const getToday = () => new Date().toISOString().split('T')[0];
const getDiaryPath = (date = getToday()) => path.join(diaryDir, `${date}.json`);

const loadEntry = (date = getToday()) => {
  const filePath = getDiaryPath(date);
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  }
  return { 
    date, 
    done: '', 
    grateful: '', 
    goalsToday: '',
    goalsWeek: '',
    goalsMonth: '',
    beliefs: '', 
    createdAt: new Date().toISOString() 
  };
};

const saveEntry = (entry) => {
  const filePath = getDiaryPath(entry.date);
  fs.writeFileSync(filePath, JSON.stringify(entry, null, 2));
};

// Main menu keyboard
const mainMenuKeyboard = {
  reply_markup: {
    inline_keyboard: [
      [
        { text: '✍️ Новый дневник', callback_data: 'diary' },
        { text: '👁️ Просмотр', callback_data: 'view' }
      ],
      [
        { text: '📚 Все записи', callback_data: 'list' },
        { text: '❓ Помощь', callback_data: 'help' }
      ]
    ]
  }
};

// Start
bot.command('start', ctx => {
  ctx.reply(
    '📔 <b>ДНЕВНИК УСПЕХА</b>\n\n' +
    'Твой ежедневный инструмент для трансформации.\n\n' +
    '<i>Помни: 4 записи в день = изменение жизни</i>',
    {
      parse_mode: 'HTML',
      ...mainMenuKeyboard
    }
  );
});

// Callback queries for buttons
bot.action('diary', async ctx => {
  const userId = ctx.from.id;
  
  userState[userId] = {
    step: 1,
    entry: loadEntry()
  };

  await ctx.editMessageText(
    '📝 <b>ДНЕВНИК УСПЕХА (4 вопроса)</b>\n\n' +
    '1️⃣ Что хорошего я сделал сегодня?\n\n' +
    '<i>Пиши ответ...</i>',
    { parse_mode: 'HTML' }
  );
  
  ctx.answerCbQuery();
});

bot.action('view', async ctx => {
  const entry = loadEntry();
  
  if (!entry.done) {
    await ctx.editMessageText(
      '📭 <b>Нет записей на сегодня</b>\n\n' +
      'Нажми "Новый дневник" чтобы начать',
      { parse_mode: 'HTML', ...mainMenuKeyboard }
    );
  } else {
    await ctx.editMessageText(
      '📖 <b>ДНЕВНИК СЕГОДНЯ</b>\n\n' +
      `📅 <b>${entry.date}</b>\n\n` +
      `✨ <b>Хорошее:</b>\n<code>${entry.done}</code>\n\n` +
      `🙏 <b>Благодарность:</b>\n<code>${entry.grateful}</code>\n\n` +
      `🎯 <b>Цели:</b>\n` +
      `  📌 Завтра: <code>${entry.goalsToday}</code>\n` +
      `  📅 Неделя: <code>${entry.goalsWeek}</code>\n` +
      `  📆 Месяц: <code>${entry.goalsMonth}</code>\n\n` +
      `💡 <b>Установка:</b>\n<code>${entry.beliefs}</code>`,
      {
        parse_mode: 'HTML',
        ...mainMenuKeyboard
      }
    );
  }
  
  ctx.answerCbQuery();
});

bot.action('list', async ctx => {
  const files = fs.readdirSync(diaryDir).sort().reverse().slice(0, 7);
  
  if (files.length === 0) {
    await ctx.editMessageText(
      '📭 <b>Записей нет</b>\n\nНачни с "Новый дневник"',
      { parse_mode: 'HTML', ...mainMenuKeyboard }
    );
  } else {
    let msg = '📚 <b>ПОСЛЕДНИЕ ЗАПИСИ</b>\n\n';
    files.forEach((f, i) => {
      msg += `${i + 1}. 📝 ${f.replace('.json', '')}\n`;
    });
    
    await ctx.editMessageText(msg, {
      parse_mode: 'HTML',
      ...mainMenuKeyboard
    });
  }
  
  ctx.answerCbQuery();
});

bot.action('help', async ctx => {
  await ctx.editMessageText(
    '📔 <b>ДНЕВНИК УСПЕХА</b>\n\n' +
    '✍️ <b>Новый дневник</b> - 4 вопроса\n' +
    '👁️ <b>Просмотр</b> - дневник на сегодня\n' +
    '📚 <b>Все записи</b> - история записей\n\n' +
    '<b>4 вопроса дневника:</b>\n' +
    '1️⃣ Что хорошего я сделал?\n' +
    '2️⃣ За что благодарен?\n' +
    '3️⃣ Цели (завтра/неделя/месяц)\n' +
    '6️⃣ Моя установка\n\n' +
    '<b>Как использовать:</b>\n' +
    '1. Нажми "Новый дневник"\n' +
    '2. Отвечай на каждый вопрос\n' +
    '3. После всех - сохранится автоматически\n\n' +
    '🚀 <i>Постоянство = результаты</i>',
    {
      parse_mode: 'HTML',
      ...mainMenuKeyboard
    }
  );
  
  ctx.answerCbQuery();
});

// Handle text messages for diary flow
bot.on('text', async ctx => {
  const userId = ctx.from.id;
  
  // Only process if user is in diary flow
  if (!userState[userId] || !userState[userId].step) {
    return;
  }

  const state = userState[userId];
  const step = state.step;

  // Step 1: Save answer 1
  if (step === 1) {
    state.entry.done = ctx.message.text;
    state.step = 2;
    
    await ctx.reply(
      '2️⃣ За что я благодарен сегодня?\n\n' +
      '<i>3-5 вещей, людей или событий</i>',
      { parse_mode: 'HTML' }
    );
    return;
  }

  // Step 2: Save answer 2
  if (step === 2) {
    state.entry.grateful = ctx.message.text;
    state.step = 3; // Подвопрос 1 в вопросе 3
    
    await ctx.reply(
      '3️⃣ <b>Мои ЦЕЛИ</b>\n\n' +
      '<b>📌 На ЗАВТРА</b> (1-3 конкретных дела)?\n\n' +
      '<i>Специфичные, выполнимые</i>',
      { parse_mode: 'HTML' }
    );
    return;
  }

  // Step 3: Цели на завтра (подвопрос 1)
  if (step === 3) {
    state.entry.goalsToday = ctx.message.text;
    state.step = 3.5; // Переход к подвопросу 2
    
    await ctx.reply(
      '<b>📅 На НЕДЕЛЮ</b> (2-3 амбициозные цели)?\n\n' +
      '<i>Стратегические, но достижимые</i>',
      { parse_mode: 'HTML' }
    );
    return;
  }

  // Step 3.5: Цели на неделю (подвопрос 2)
  if (step === 3.5) {
    state.entry.goalsWeek = ctx.message.text;
    state.step = 4; // Переход к подвопросу 3
    
    await ctx.reply(
      '<b>📆 На МЕСЯЦ</b> (большие цели, 3-5 штук)?\n\n' +
      '<i>Трансформационные, долгосрочные</i>',
      { parse_mode: 'HTML' }
    );
    return;
  }

  // Step 4: Цели на месяц (подвопрос 3) → переход к вопросу 4
  if (step === 4) {
    state.entry.goalsMonth = ctx.message.text;
    state.step = 5; // Финальный вопрос
    
    await ctx.reply(
      '4️⃣ Моя установка на сегодня?\n\n' +
      '<i>Ключевое убеждение или аффирмация</i>',
      { parse_mode: 'HTML' }
    );
    return;
  }

  // Step 5: Save answer 4 and finish
  if (step === 5) {
    state.entry.beliefs = ctx.message.text;
    state.entry.updatedAt = new Date().toISOString();
    
    // Save
    saveEntry(state.entry);
    
    // Show result with menu
    const entry = state.entry;
    await ctx.reply(
      '✅ <b>Дневник сохранён!</b>\n\n' +
      '📊 <b>Твои записи:</b>\n\n' +
      `✨ <b>Хорошее:</b>\n<code>${entry.done}</code>\n\n` +
      `🙏 <b>Благодарность:</b>\n<code>${entry.grateful}</code>\n\n` +
      `🎯 <b>Цели:</b>\n` +
      `  📌 Завтра: <code>${entry.goalsToday}</code>\n` +
      `  📅 Неделя: <code>${entry.goalsWeek}</code>\n` +
      `  📆 Месяц: <code>${entry.goalsMonth}</code>\n\n` +
      `💡 <b>Установка:</b>\n<code>${entry.beliefs}</code>\n\n` +
      '<i>Ты на пути к успеху 🚀</i>',
      {
        parse_mode: 'HTML',
        ...mainMenuKeyboard
      }
    );
    
    // Clear state
    delete userState[userId];
    return;
  }
});

bot.launch();
console.log('✅ Diary bot started - 4 questions (3 sub-questions in Q3)');

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
