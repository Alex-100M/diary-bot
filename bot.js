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
    'Твой личный ежедневный инструмент.\n\n' +
    '<i>Помни: постоянство = трансформация</i>',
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
    entry: loadEntry(),
    messageId: null
  };

  const msg = await ctx.editMessageText(
    '📝 <b>ДНЕВНИК (1/4)</b>\n\n' +
    '✨ Что хорошего я сделал сегодня?',
    { parse_mode: 'HTML' }
  );
  
  userState[userId].messageId = msg.message_id;
  ctx.answerCbQuery();
});

bot.action('view', async ctx => {
  const entry = loadEntry();
  
  if (!entry.done) {
    await ctx.editMessageText(
      '📭 <b>Нет записей на сегодня</b>',
      { parse_mode: 'HTML', ...mainMenuKeyboard }
    );
  } else {
    await ctx.editMessageText(
      '📖 <b>ДНЕВНИК</b> ' + entry.date + '\n\n' +
      `✨ ${entry.done}\n` +
      `🙏 ${entry.grateful}\n` +
      `📌 Завтра: ${entry.goalsToday}\n` +
      `📅 Неделя: ${entry.goalsWeek}\n` +
      `📆 Месяц: ${entry.goalsMonth}\n` +
      `💡 ${entry.beliefs}`,
      {
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: '← Назад', callback_data: 'back' }]
          ]
        }
      }
    );
  }
  
  ctx.answerCbQuery();
});

bot.action('list', async ctx => {
  const files = fs.readdirSync(diaryDir)
    .filter(f => f.endsWith('.json'))
    .sort()
    .reverse();
  
  if (files.length === 0) {
    await ctx.editMessageText(
      '📭 <b>Записей нет</b>',
      { parse_mode: 'HTML', ...mainMenuKeyboard }
    );
    ctx.answerCbQuery();
    return;
  }

  // Создаём кнопки для каждой даты
  const buttons = files.slice(0, 20).map(f => {
    const date = f.replace('.json', '');
    return [{ text: '📝 ' + date, callback_data: 'view_' + date }];
  });

  await ctx.editMessageText(
    '📚 <b>ВСЕ ЗАПИСИ</b>\n\n' +
    'Нажми на дату для просмотра:',
    {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          ...buttons,
          [{ text: '← Назад', callback_data: 'back' }]
        ]
      }
    }
  );
  
  ctx.answerCbQuery();
});

// Просмотр конкретной даты
bot.action(/^view_(.+)$/, async ctx => {
  const date = ctx.match[1];
  const entry = loadEntry(date);
  
  if (!entry.done) {
    await ctx.answerCbQuery('Нет данных', true);
    return;
  }

  await ctx.editMessageText(
    '📖 <b>ДНЕВНИК</b> ' + date + '\n\n' +
    `✨ <b>Хорошее:</b>\n${entry.done}\n\n` +
    `🙏 <b>Благодарность:</b>\n${entry.grateful}\n\n` +
    `📌 <b>Завтра:</b>\n${entry.goalsToday}\n\n` +
    `📅 <b>Неделя:</b>\n${entry.goalsWeek}\n\n` +
    `📆 <b>Месяц:</b>\n${entry.goalsMonth}\n\n` +
    `💡 <b>Установка:</b>\n${entry.beliefs}`,
    {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: '← Все записи', callback_data: 'list' }],
          [{ text: '← На главную', callback_data: 'back' }]
        ]
      }
    }
  );
  
  ctx.answerCbQuery();
});

// Назад на главное меню
bot.action('back', async ctx => {
  await ctx.editMessageText(
    '📔 <b>ДНЕВНИК УСПЕХА</b>\n\n' +
    'Твой личный ежедневный инструмент.',
    {
      parse_mode: 'HTML',
      ...mainMenuKeyboard
    }
  );
  ctx.answerCbQuery();
});

bot.action('help', async ctx => {
  await ctx.editMessageText(
    '📔 <b>ДНЕВНИК УСПЕХА</b>\n\n' +
    '✍️ <b>Новый дневник</b>\n' +
    '👁️ <b>Просмотр</b> - сегодня\n' +
    '📚 <b>Все записи</b> - история\n\n' +
    '<b>4 вопроса:</b>\n' +
    '1. Что хорошего?\n' +
    '2. За что благодарен?\n' +
    '3. Цели (завтра/неделя/месяц)\n' +
    '4. Установка',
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
  
  if (!userState[userId] || !userState[userId].step) {
    return;
  }

  const state = userState[userId];
  const step = state.step;
  const text = ctx.message.text;

  try {
    // Step 1: Хорошее
    if (step === 1) {
      state.entry.done = text;
      state.step = 2;
      
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        state.messageId,
        null,
        '📝 <b>ДНЕВНИК (2/4)</b>\n\n' +
        '🙏 За что я благодарен?',
        { parse_mode: 'HTML' }
      );
      
      // Удаляем ответ пользователя
      await ctx.deleteMessage();
      return;
    }

    // Step 2: Благодарность
    if (step === 2) {
      state.entry.grateful = text;
      state.step = 3;
      
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        state.messageId,
        null,
        '📝 <b>ДНЕВНИК (3/4)</b>\n\n' +
        '📌 Мои цели на ЗАВТРА?',
        { parse_mode: 'HTML' }
      );
      
      await ctx.deleteMessage();
      return;
    }

    // Step 3: Цели на завтра
    if (step === 3) {
      state.entry.goalsToday = text;
      state.step = 3.5;
      
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        state.messageId,
        null,
        '📝 <b>ДНЕВНИК (3/4)</b>\n\n' +
        '📅 Мои цели на НЕДЕЛЮ?',
        { parse_mode: 'HTML' }
      );
      
      await ctx.deleteMessage();
      return;
    }

    // Step 3.5: Цели на неделю
    if (step === 3.5) {
      state.entry.goalsWeek = text;
      state.step = 3.7;
      
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        state.messageId,
        null,
        '📝 <b>ДНЕВНИК (3/4)</b>\n\n' +
        '📆 Мои цели на МЕСЯЦ?',
        { parse_mode: 'HTML' }
      );
      
      await ctx.deleteMessage();
      return;
    }

    // Step 3.7: Цели на месяц
    if (step === 3.7) {
      state.entry.goalsMonth = text;
      state.step = 4;
      
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        state.messageId,
        null,
        '📝 <b>ДНЕВНИК (4/4)</b>\n\n' +
        '💡 Моя установка на сегодня?',
        { parse_mode: 'HTML' }
      );
      
      await ctx.deleteMessage();
      return;
    }

    // Step 4: Установка (финал)
    if (step === 4) {
      state.entry.beliefs = text;
      state.entry.updatedAt = new Date().toISOString();
      
      // Save
      saveEntry(state.entry);
      
      // Show final message
      const entry = state.entry;
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        state.messageId,
        null,
        '✅ <b>ДНЕВНИК СОХРАНЁН</b>\n\n' +
        `✨ <b>Хорошее:</b>\n${entry.done}\n\n` +
        `🙏 <b>Благодарность:</b>\n${entry.grateful}\n\n` +
        `📌 <b>Завтра:</b>\n${entry.goalsToday}\n\n` +
        `📅 <b>Неделя:</b>\n${entry.goalsWeek}\n\n` +
        `📆 <b>Месяц:</b>\n${entry.goalsMonth}\n\n` +
        `💡 <b>Установка:</b>\n${entry.beliefs}`,
        {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [{ text: '✓ Закрыть', callback_data: 'back' }]
            ]
          }
        }
      );
      
      await ctx.deleteMessage();
      
      // Clear state
      delete userState[userId];
      return;
    }
  } catch (err) {
    console.error('Error:', err);
  }
});

bot.launch();
console.log('✅ Diary bot v2 - clean history mode');

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
