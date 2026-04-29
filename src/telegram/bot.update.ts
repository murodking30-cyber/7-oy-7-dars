// src/telegram/bot.update.ts
import { Update, Start, On, Command, Ctx } from 'nestjs-telegraf';
import { Context } from 'telegraf';
import { Injectable, Logger } from '@nestjs/common';
import { StorageService } from '../database/storage.service';
import { MathService } from '../math/math.service';
import { ConfigService } from '@nestjs/config';

@Update()
@Injectable()
export class BotUpdate {
  private readonly logger = new Logger(BotUpdate.name);

  constructor(
    private readonly storageService: StorageService,
    private readonly mathService: MathService,
    private readonly configService: ConfigService,
  ) {}

  // ─── Utils ───────────────────────────────────────────────

  private getTeacherIds(): number[] {
    const ids = this.configService.get<string>('TEACHER_IDS', '');
    return ids.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
  }

  private isTeacher(userId: number): boolean {
    return this.getTeacherIds().includes(userId);
  }

  // Maxsus belgilarni HTML uchun escape qilish
  private esc(text: string): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // ─── /start ──────────────────────────────────────────────

  @Start()
  async onStart(@Ctx() ctx: Context) {
    const userId = ctx.from.id;
    const firstName = ctx.from.first_name;
    const username = ctx.from.username;
    const role = this.isTeacher(userId) ? 'teacher' : 'student';

    let user = this.storageService.getUser(userId);
    if (!user) {
      user = this.storageService.createUser(userId, firstName, username, role);
    }

    if (role === 'teacher') {
      await ctx.reply(
        `<b>👨‍🏫 Xush kelibsiz, Ustoz!</b>\n\n` +
        `Studentlar sizga murojaat qilganda xabar keladi.\n` +
        `Kim yozgani ko'rsatiladi va "Javob berish" tugmasi orqali faqat shu studentga javob bera olasiz.\n\n` +
        `<b>📋 Buyruqlar:</b>\n` +
        `• /students — Studentlar ro'yxati`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    await ctx.reply(
      `<b>🎓 EduBot'ga xush kelibsiz!</b>\n\nSalom, <b>${this.esc(firstName)}</b>! Nima qilmoqchisiz?`,
      {
        parse_mode: 'HTML',
        reply_markup: {
          keyboard: [
            [{ text: '📚 Masalalar' }],
            [{ text: '👨‍🏫 Ustozga murojaat' }],
          ],
          resize_keyboard: true,
        },
      }
    );
  }

  // ─── /students ───────────────────────────────────────────

  @Command('students')
  async onStudents(@Ctx() ctx: Context) {
    if (!this.isTeacher(ctx.from.id)) {
      await ctx.reply('Bu buyruq faqat ustoz uchun!');
      return;
    }
    const students = this.storageService.getAllStudents();
    if (!students.length) {
      await ctx.reply("Hali hech bir student ro'yxatdan o'tmagan.");
      return;
    }
    let text = `<b>👨‍🎓 Studentlar (${students.length} ta):</b>\n\n`;
    for (const s of students) {
      const done = Object.values(s.blockScores).filter(b => b.completed).length;
      text += `• <b>${this.esc(s.firstName)}</b> | ID: <code>${s.userId}</code> | Bloklar: ${done}/4\n`;
    }
    await ctx.reply(text, { parse_mode: 'HTML' });
  }

  // ─── /cancel ─────────────────────────────────────────────

  @Command('cancel')
  async onCancel(@Ctx() ctx: Context) {
    const userId = ctx.from.id;
    this.storageService.updateUser(userId, { waitingForTeacher: false, inMathMode: false });
    if (this.isTeacher(userId)) this.storageService.clearTeacherReplyTarget(userId);
    await ctx.reply('❌ Bekor qilindi.', {
      reply_markup: this.isTeacher(userId)
        ? { remove_keyboard: true }
        : {
            keyboard: [[{ text: '📚 Masalalar' }], [{ text: '👨‍🏫 Ustozga murojaat' }]],
            resize_keyboard: true,
          },
    });
  }

  // ─── Callback queries ─────────────────────────────────────

  @On('callback_query')
  async onCallback(@Ctx() ctx: any) {
    const data = ctx.callbackQuery?.data as string;
    const userId = ctx.from.id;
    await ctx.answerCbQuery();

    if (data?.startsWith('block_')) {
      const blockNum = parseInt(data.split('_')[1]);
      await this.startBlock(ctx, userId, blockNum);
    } else if (data?.startsWith('next_block_')) {
      const blockNum = parseInt(data.split('_')[2]);
      await this.startBlock(ctx, userId, blockNum);
    } else if (data?.startsWith('retry_block_')) {
      const blockNum = parseInt(data.split('_')[2]);
      this.storageService.resetBlock(userId, blockNum);
      await this.startBlock(ctx, userId, blockNum);
    } else if (data?.startsWith('teacher_reply_')) {
      // format: teacher_reply_{studentId}_{firstName}
      const parts = data.split('_');
      const studentId = parseInt(parts[2]);
      const studentName = parts.slice(3).join('_');
      this.storageService.setTeacherReplyTarget(userId, studentId);
      await ctx.reply(
        `✍️ <b>${this.esc(studentName)}</b> ga javob yozing:\n<i>(Matn, rasm, video, ovoz — hammasi mumkin)</i>\n\nBekor qilish: /cancel`,
        { parse_mode: 'HTML' }
      );
    }
  }

  // ─── All messages ─────────────────────────────────────────

  @On('message')
  async onMessage(@Ctx() ctx: Context) {
    const userId = ctx.from.id;
    const msg = ctx.message;
    const text = 'text' in msg ? (msg.text as string) : null;

    let user = this.storageService.getUser(userId);
    if (!user) {
      user = this.storageService.createUser(
        userId,
        ctx.from.first_name,
        ctx.from.username,
        this.isTeacher(userId) ? 'teacher' : 'student',
      );
    }

    // ── TEACHER: javob yozish rejimi ──
    if (this.isTeacher(userId)) {
      const targetId = this.storageService.getTeacherReplyTarget(userId);
      if (targetId) {
        await this.sendToStudent(ctx, targetId);
        this.storageService.clearTeacherReplyTarget(userId);
        await ctx.reply('✅ Javob yuborildi!');
      }
      return;
    }

    // ── STUDENT: Ustozga murojaat tugmasi ──
    if (text === '👨‍🏫 Ustozga murojaat') {
      this.storageService.updateUser(userId, { waitingForTeacher: true, inMathMode: false });
      await ctx.reply(
        `✍️ <b>Ustozga xabar yozing:</b>\n<i>(Matn, rasm, video, ovoz — hammasi mumkin)</i>\n\nBekor qilish: /cancel`,
        { parse_mode: 'HTML', reply_markup: { remove_keyboard: true } }
      );
      return;
    }

    // ── STUDENT: Masalalar tugmasi ──
    if (text === '📚 Masalalar') {
      this.storageService.updateUser(userId, { waitingForTeacher: false, inMathMode: false });
      await this.showBlockMenu(ctx, userId);
      return;
    }

    // ── STUDENT: Ustozga xabar yozish rejimi ──
    if (user.waitingForTeacher) {
      await this.forwardToTeachers(ctx, user);
      this.storageService.updateUser(userId, { waitingForTeacher: false });
      await ctx.reply(
        `✅ <b>Xabaringiz ustozga yuborildi!</b>\nUstoz javob berganda sizga xabar keladi. 📩`,
        {
          parse_mode: 'HTML',
          reply_markup: {
            keyboard: [[{ text: '📚 Masalalar' }], [{ text: '👨‍🏫 Ustozga murojaat' }]],
            resize_keyboard: true,
          },
        }
      );
      return;
    }

    // ── STUDENT: Matematik javob ──
    if (user.inMathMode) {
      if (text) {
        await this.handleMathAnswer(ctx, userId, text);
      } else {
        await ctx.reply('❗ Iltimos, javobni raqam shaklida yozing!');
      }
      return;
    }

    // Default
    await ctx.reply('Tugmalardan foydalaning 👇', {
      reply_markup: {
        keyboard: [[{ text: '📚 Masalalar' }], [{ text: '👨‍🏫 Ustozga murojaat' }]],
        resize_keyboard: true,
      },
    });
  }

  // ─── Helpers ──────────────────────────────────────────────

  private async showBlockMenu(ctx: any, userId: number) {
    const user = this.storageService.getUser(userId);
    const blocks = this.mathService.getAllBlocks();

    let text = `<b>🧮 Matematika Mashqlari</b>\n\nQaysi blokni ishlaysiz?\n\n`;
    for (const b of blocks) {
      const score = user.blockScores[b.blockNumber];
      const status = score?.completed
        ? this.getStars(score.correct, score.total)
        : score?.total > 0
        ? '▶️ davom etmoqda'
        : '🔒 boshlanmagan';
      text += `${b.emoji} <b>${b.title}</b> — ${status}\n`;
    }

    await ctx.reply(text, {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: `🟢 Blok 1 ${user.blockScores[1]?.completed ? '✅' : ''}`, callback_data: 'block_1' },
            { text: `🟡 Blok 2 ${user.blockScores[2]?.completed ? '✅' : ''}`, callback_data: 'block_2' },
          ],
          [
            { text: `🟠 Blok 3 ${user.blockScores[3]?.completed ? '✅' : ''}`, callback_data: 'block_3' },
            { text: `🔴 Blok 4 ${user.blockScores[4]?.completed ? '✅' : ''}`, callback_data: 'block_4' },
          ],
        ],
      },
    });
  }

  private async startBlock(ctx: any, userId: number, blockNum: number) {
    const block = this.mathService.getBlock(blockNum);
    if (!block) return;

    this.storageService.resetBlock(userId, blockNum);
    this.storageService.updateUser(userId, { inMathMode: true, currentBlock: blockNum, currentProblem: 0 });

    await ctx.reply(
      `${block.emoji} <b>${block.title}</b>\n\n${block.description}\n\n10 ta masala. Har biriga raqam bilan javob yozing.\n\nBoshlaymiz! 🚀`,
      { parse_mode: 'HTML', reply_markup: { remove_keyboard: true } }
    );

    setTimeout(() => this.sendNextProblem(ctx, userId), 500);
  }

  private async sendNextProblem(ctx: any, userId: number) {
    const user = this.storageService.getUser(userId);
    const block = this.mathService.getBlock(user.currentBlock);
    const idx = user.currentProblem;

    if (idx >= block.problems.length) {
      await this.finishBlock(ctx, userId);
      return;
    }

    const problem = block.problems[idx];
    const bar = this.progressBar(idx, 10);

    await ctx.reply(
      `${bar}\n<b>Masala ${idx + 1}/10</b>\n\n🔢 <b>${problem.question}</b>`,
      { parse_mode: 'HTML' }
    );
  }

  private async handleMathAnswer(ctx: Context, userId: number, text: string) {
    const user = this.storageService.getUser(userId);
    const block = this.mathService.getBlock(user.currentBlock);
    const idx = user.currentProblem;
    const problem = block.problems[idx];

    const answer = parseFloat(text.trim().replace(',', '.'));
    if (isNaN(answer)) {
      await ctx.reply('❓ Faqat raqam yozing!');
      return;
    }

    const correct = Math.abs(answer - problem.answer) < 0.001;
    const score = user.blockScores[user.currentBlock];
    score.total += 1;
    if (correct) score.correct += 1;
    user.currentProblem += 1;
    this.storageService.updateUser(userId, user);

    if (correct) {
      await ctx.reply(`✅ <b>To'g'ri!</b> 🎉`, { parse_mode: 'HTML' });
    } else {
      await ctx.reply(
        `❌ <b>Noto'g'ri.</b>\nTo'g'ri javob: <b>${problem.answer}</b>\n💡 ${this.esc(problem.hint || '')}`,
        { parse_mode: 'HTML' }
      );
    }

    setTimeout(async () => {
      const updated = this.storageService.getUser(userId);
      if (updated.currentProblem >= block.problems.length) {
        await this.finishBlock(ctx, userId);
      } else {
        await this.sendNextProblem(ctx, userId);
      }
    }, 900);
  }

  private async finishBlock(ctx: any, userId: number) {
    const user = this.storageService.getUser(userId);
    const blockNum = user.currentBlock;
    const score = user.blockScores[blockNum];
    const block = this.mathService.getBlock(blockNum);

    score.completed = true;
    user.inMathMode = false;
    this.storageService.updateUser(userId, user);

    const pct = Math.round((score.correct / score.total) * 100);
    const stars = this.getStars(score.correct, score.total);
    const grade = this.getGrade(pct);

    let text =
      `🎊 <b>${block.title} yakunlandi!</b>\n\n` +
      `📊 Natija: <b>${score.correct}/${score.total}</b> (${pct}%)\n` +
      `${stars}\n\n${grade}`;

    const buttons: any[][] = [
      [{ text: `🔄 Qaytadan ishlash`, callback_data: `retry_block_${blockNum}` }],
    ];

    if (blockNum < 4) {
      const next = this.mathService.getBlock(blockNum + 1);
      buttons.push([{
        text: `➡️ Keyingi: ${next.emoji} ${next.title}`,
        callback_data: `next_block_${blockNum + 1}`,
      }]);
    } else {
      text += `\n\n🏆 <b>Barcha bloklarni tugatdingiz! Tabriklaymiz!</b>`;
    }

    await ctx.reply(text, {
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: buttons },
    });

    setTimeout(async () => {
      await ctx.reply('Bosh menyu 👇', {
        reply_markup: {
          keyboard: [[{ text: '📚 Masalalar' }], [{ text: '👨‍🏫 Ustozga murojaat' }]],
          resize_keyboard: true,
        },
      });
    }, 1000);
  }

  // ─── Teacher <-> Student messaging ───────────────────────

  private async forwardToTeachers(ctx: Context, studentUser: any) {
    const teacherIds = this.getTeacherIds();
    const msg = ctx.message;
    const name = studentUser.firstName;
    const uid = studentUser.userId;
    const uname = studentUser.username ? `@${studentUser.username}` : "username yo'q";

    // HTML ishlatiladi — maxsus belgilar xavfsiz
    const header =
      `📩 <b>Yangi murojaat!</b>\n\n` +
      `👤 <b>${this.esc(name)}</b>\n` +
      `🔗 ${this.esc(uname)}\n` +
      `🆔 <code>${uid}</code>\n` +
      `⏰ ${new Date().toLocaleString('uz-UZ')}`;

    const replyBtn = {
      reply_markup: {
        inline_keyboard: [[
          { text: `↩️ ${name}ga javob berish`, callback_data: `teacher_reply_${uid}_${name}` },
        ]],
      },
    };

    for (const tid of teacherIds) {
      try {
        await ctx.telegram.sendMessage(tid, header, { parse_mode: 'HTML' });

        if ('text' in msg && msg.text) {
          await ctx.telegram.sendMessage(tid, `💬 ${this.esc(msg.text)}`, replyBtn as any);
        } else if ('photo' in msg) {
          await ctx.telegram.sendPhoto(tid, (msg as any).photo.at(-1).file_id,
            { caption: (msg as any).caption || '', ...replyBtn } as any);
        } else if ('video' in msg) {
          await ctx.telegram.sendVideo(tid, (msg as any).video.file_id,
            { caption: (msg as any).caption || '', ...replyBtn } as any);
        } else if ('voice' in msg) {
          await ctx.telegram.sendVoice(tid, (msg as any).voice.file_id, replyBtn as any);
        } else if ('audio' in msg) {
          await ctx.telegram.sendAudio(tid, (msg as any).audio.file_id, replyBtn as any);
        } else if ('document' in msg) {
          await ctx.telegram.sendDocument(tid, (msg as any).document.file_id,
            { caption: (msg as any).caption || '', ...replyBtn } as any);
        } else if ('sticker' in msg) {
          await ctx.telegram.sendSticker(tid, (msg as any).sticker.file_id);
          await ctx.telegram.sendMessage(tid, `↩️ Javob berish:`, replyBtn as any);
        } else {
          await ctx.telegram.forwardMessage(tid, uid, msg.message_id);
          await ctx.telegram.sendMessage(tid, `↩️ Javob berish:`, replyBtn as any);
        }
      } catch (e) {
        this.logger.error(`Ustoz ${tid} ga xabar yuborib bo'lmadi: ${e.message}`);
      }
    }
  }

  private async sendToStudent(ctx: Context, studentId: number) {
    const msg = ctx.message;
    try {
      if ('text' in msg && msg.text) {
        await ctx.telegram.sendMessage(
          studentId,
          `👨‍🏫 <b>Ustoz javobi:</b>\n\n${this.esc(msg.text)}`,
          { parse_mode: 'HTML' }
        );
      } else if ('photo' in msg) {
        await ctx.telegram.sendPhoto(studentId, (msg as any).photo.at(-1).file_id,
          { caption: `👨‍🏫 Ustoz: ${(msg as any).caption || ''}` });
      } else if ('video' in msg) {
        await ctx.telegram.sendVideo(studentId, (msg as any).video.file_id,
          { caption: `👨‍🏫 Ustoz: ${(msg as any).caption || ''}` });
      } else if ('voice' in msg) {
        await ctx.telegram.sendVoice(studentId, (msg as any).voice.file_id,
          { caption: '👨‍🏫 Ustoz ovozli xabar yubordi' });
      } else if ('audio' in msg) {
        await ctx.telegram.sendAudio(studentId, (msg as any).audio.file_id);
      } else if ('document' in msg) {
        await ctx.telegram.sendDocument(studentId, (msg as any).document.file_id,
          { caption: `👨‍🏫 Ustoz: ${(msg as any).caption || ''}` });
      } else if ('sticker' in msg) {
        await ctx.telegram.sendSticker(studentId, (msg as any).sticker.file_id);
      }
    } catch (e) {
      await ctx.reply(`❌ Xabar yuborib bo'lmadi: ${e.message}`);
    }
  }

  // ─── UI Helpers ───────────────────────────────────────────

  private progressBar(current: number, total: number): string {
    const filled = Math.round((current / total) * 10);
    return `[${'█'.repeat(filled)}${'░'.repeat(10 - filled)}] ${current}/${total}`;
  }

  private getStars(correct: number, total: number): string {
    const p = (correct / total) * 100;
    if (p >= 90) return '⭐⭐⭐⭐⭐';
    if (p >= 80) return '⭐⭐⭐⭐';
    if (p >= 70) return '⭐⭐⭐';
    if (p >= 50) return '⭐⭐';
    return '⭐';
  }

  private getGrade(pct: number): string {
    if (pct >= 90) return '🏆 Ajoyib! Siz dahosiz!';
    if (pct >= 80) return "🎉 Zo'r natija!";
    if (pct >= 70) return '👍 Yaxshi! Davom eting!';
    if (pct >= 50) return "💪 Harakat qiling, qaytadan urinib ko'ring!";
    return "📚 Ko'proq mashq kerak. Qaytadan urinib ko'ring!";
  }
}