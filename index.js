const { Telegraf, Markup } = require('telegraf');
const axios = require('axios');
const cheerio = require('cheerio');
require('dotenv').config();

// تهيئة البوت
const bot = new Telegraf(process.env.BOT_TOKEN);

// User Agents عشوائية
const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
];

// تخزين حالة المستخدمين
const userStates = new Map();

class SocialMediaService {
    getRandomUserAgent() {
        return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
    }

    async downloadImage(url) {
        try {
            const response = await axios({
                method: 'GET',
                url: url,
                responseType: 'arraybuffer',
                headers: {
                    'User-Agent': this.getRandomUserAgent()
                },
                timeout: 15000
            });
            return Buffer.from(response.data);
        } catch (error) {
            return null;
        }
    }

    extractCreationDate(text) {
        try {
            const dateMatch = text.match(/\d{4}-\d{2}-\d{2}/);
            return dateMatch ? dateMatch[0] : "غير متوفر";
        } catch (error) {
            return "غير متوفر";
        }
    }
}

// خدمة Instagram
class InstagramService extends SocialMediaService {
    async getInfo(username) {
        const url = `https://www.instagram.com/${username}/`;
        const headers = {
            'User-Agent': this.getRandomUserAgent(),
            'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8'
        };

        try {
            const response = await axios.get(url, { headers, timeout: 15000 });
            const $ = cheerio.load(response.data);

            const title = $('title').text() || 'N/A';
            const description = $('meta[name="description"]').attr('content') || 'N/A';
            
            let profileImage = '';
            $('meta[property="og:image"]').each((i, elem) => {
                const content = $(elem).attr('content');
                if (content && content.includes('instagram')) {
                    profileImage = content;
                }
            });

            const info = `
📊 <b>معلومات حساب Instagram</b>
━━━━━━━━━━━━━━━━
🆔 <b>اسم المستخدم:</b> @${username}
👤 <b>الاسم:</b> ${title.replace('• Instagram', '').trim()}
📝 <b>البايو:</b> ${description.split('•')[0]?.trim() || 'لا يوجد'}

📈 <b>الإحصائيات:</b>
• المتابعون: ${this.extractFollowers(description)}
• يتابع: ${this.extractFollowing(description)}
• المنشورات: ${this.extractPosts(description)}

🌐 <b>رابط الحساب:</b> https://instagram.com/${username}
━━━━━━━━━━━━━━━━
            `.trim();

            let photoBuffer = null;
            if (profileImage) {
                photoBuffer = await this.downloadImage(profileImage);
            }

            return { info, photoBuffer };

        } catch (error) {
            throw new Error('الحساب غير موجود أو تم حظر الوصول');
        }
    }

    extractFollowers(description) {
        const matches = description.match(/(\d+(?:,\d+)*)\s*(متابع|Followers)/);
        return matches ? matches[1] : 'غير متوفر';
    }

    extractFollowing(description) {
        const matches = description.match(/(\d+(?:,\d+)*)\s*(يتبع|Following)/);
        return matches ? matches[1] : 'غير متوفر';
    }

    extractPosts(description) {
        const matches = description.match(/(\d+(?:,\d+)*)\s*(منشور|Post)/);
        return matches ? matches[1] : 'غير متوفر';
    }
}

// خدمة Twitter
class TwitterService extends SocialMediaService {
    async getInfo(username) {
        const url = `https://twitter.com/${username}`;
        const headers = {
            'User-Agent': this.getRandomUserAgent(),
            'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8'
        };

        try {
            const response = await axios.get(url, { headers, timeout: 15000 });
            const $ = cheerio.load(response.data);

            const title = $('title').text() || 'N/A';
            const description = $('meta[name="description"]').attr('content') || 'N/A';
            
            let profileImage = '';
            $('img').each((i, elem) => {
                const src = $(elem).attr('src');
                if (src && src.includes('profile_images')) {
                    profileImage = src;
                }
            });

            if (profileImage && !profileImage.startsWith('http')) {
                profileImage = `https:${profileImage}`;
            }

            const info = `
🐦 <b>معلومات حساب Twitter</b>
━━━━━━━━━━━━━━━━
🔹 <b>اسم المستخدم:</b> @${username}
🔸 <b>الاسم:</b> ${title.replace(' على X', '').replace(' on X', '').trim()}
🔗 <b>الوصف:</b> ${description.substring(0, 150)}${description.length > 150 ? '...' : ''}

🌐 <b>رابط الحساب:</b> https://twitter.com/${username}
━━━━━━━━━━━━━━━━
            `.trim();

            let photoBuffer = null;
            if (profileImage) {
                photoBuffer = await this.downloadImage(profileImage);
            }

            return { info, photoBuffer };

        } catch (error) {
            throw new Error('الحساب غير موجود أو تم حظر الوصول');
        }
    }
}

// خدمة Snapchat
class SnapchatService extends SocialMediaService {
    async getInfo(username) {
        const url = `https://www.snapchat.com/add/${username}`;
        const headers = {
            'User-Agent': this.getRandomUserAgent(),
            'Accept': 'text/html',
            'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8'
        };

        try {
            const response = await axios.get(url, { headers, timeout: 15000 });
            const $ = cheerio.load(response.data);

            const title = $('title').text() || 'N/A';
            const description = $('meta[name="description"]').attr('content') || 'N/A';

            const info = `
👻 <b>معلومات حساب Snapchat</b>
━━━━━━━━━━━━━━━━
🔹 <b>اسم المستخدم:</b> ${username}
🔸 <b>الاسم:</b> ${title.replace(' on Snapchat', '').trim()}
🔗 <b>الوصف:</b> ${description}

📱 <b>رابط الإضافة:</b> ${url}
━━━━━━━━━━━━━━━━
            `.trim();

            return { info };

        } catch (error) {
            throw new Error('الحساب غير موجود أو تم حظر الوصول');
        }
    }
}

// خدمة YouTube
class YouTubeService extends SocialMediaService {
    async getInfo(username) {
        const url = `https://www.youtube.com/@${username}`;
        const headers = {
            'User-Agent': this.getRandomUserAgent()
        };

        try {
            const response = await axios.get(url, { headers, timeout: 15000 });
            const $ = cheerio.load(response.data);

            const title = $('title').text() || 'N/A';
            const description = $('meta[name="description"]').attr('content') || 'N/A';
            
            let channelImage = '';
            $('link[rel="image_src"], meta[property="og:image"]').each((i, elem) => {
                const href = $(elem).attr('href') || $(elem).attr('content');
                if (href && href.includes('ytimg')) {
                    channelImage = href;
                }
            });

            const info = `
📺 <b>معلومات قناة YouTube</b>
━━━━━━━━━━━━━━━━
🔹 <b>اسم القناة:</b> @${username}
🔸 <b>العنوان:</b> ${title.replace(' - YouTube', '').trim()}
🔗 <b>الوصف:</b> ${description.substring(0, 150)}${description.length > 150 ? '...' : ''}

🌐 <b>رابط القناة:</b> ${url}
━━━━━━━━━━━━━━━━
            `.trim();

            let photoBuffer = null;
            if (channelImage) {
                photoBuffer = await this.downloadImage(channelImage);
            }

            return { info, photoBuffer };

        } catch (error) {
            throw new Error('القناة غير موجودة أو تم حظر الوصول');
        }
    }
}

// خدمة Telegram
class TelegramService extends SocialMediaService {
    async getInfo(username) {
        const url = `https://t.me/${username}`;
        const headers = {
            'User-Agent': this.getRandomUserAgent()
        };

        try {
            const response = await axios.get(url, { headers, timeout: 15000 });
            const $ = cheerio.load(response.data);

            const title = $('meta[property="og:title"]').attr('content') || 'N/A';
            const description = $('meta[property="og:description"]').attr('content') || 'N/A';
            const image = $('meta[property="og:image"]').attr('content') || '';

            const info = `
🔮 <b>معلومات حساب Telegram</b>
━━━━━━━━━━━━━━━━
🔹 <b>اسم المستخدم:</b> @${username}
🔸 <b>الاسم:</b> ${title}
🔗 <b>الوصف:</b> ${description}

🌐 <b>رابط الحساب:</b> ${url}
━━━━━━━━━━━━━━━━
            `.trim();

            let photoBuffer = null;
            if (image) {
                photoBuffer = await this.downloadImage(image);
            }

            return { info, photoBuffer };

        } catch (error) {
            throw new Error('الحساب غير موجود أو تم حظر الوصول');
        }
    }
}

// مدير الخدمات
class BotManager {
    constructor() {
        this.services = {
            'IG': new InstagramService(),
            'Tw': new TwitterService(),
            'Sn': new SnapchatService(),
            'YT': new YouTubeService(),
            'Tele': new TelegramService()
        };

        this.serviceNames = {
            'IG': 'انستقرام 💌',
            'Tw': 'تويتر 🐦', 
            'Sn': 'سناب شات 👻',
            'YT': 'يوتيوب 📺',
            'Tele': 'تلجرام 🔮'
        };
    }

    createMainMenu() {
        return Markup.inlineKeyboard([
            [
                Markup.button.callback('انستقرام 💌', 'IG'),
                Markup.button.callback('تويتر 🐦', 'Tw')
            ],
            [
                Markup.button.callback('سناب شات 👻', 'Sn'),
                Markup.button.callback('يوتيوب 📺', 'YT')
            ],
            [
                Markup.button.callback('تلجرام 🔮', 'Tele')
            ]
        ]);
    }

    async handleCallback(ctx) {
        const callbackData = ctx.callbackQuery.data;
        const userId = ctx.from.id;

        await ctx.answerCbQuery();

        if (this.services[callbackData]) {
            userStates.set(userId, { service: callbackData });
            await ctx.reply(`📥 أرسل اسم المستخدم ${this.serviceNames[callbackData]}`);
        }
    }

    async handleMessage(ctx) {
        const userId = ctx.from.id;
        const userState = userStates.get(userId);
        const messageText = ctx.message.text;

        if (!userState) {
            await this.showMainMenu(ctx);
            return;
        }

        if (!messageText || messageText.startsWith('/')) {
            await this.showMainMenu(ctx);
            return;
        }

        const service = this.services[userState.service];
        const username = messageText.replace('@', '').trim();

        if (!username) {
            await ctx.reply('❌ يرجى إرسال اسم مستخدم صحيح');
            return;
        }

        const waitMsg = await ctx.reply('⏳ جاري جمع المعلومات...');

        try {
            const result = await service.getInfo(username);
            
            await ctx.deleteMessage(waitMsg.message_id);

            if (result.photoBuffer) {
                await ctx.replyWithPhoto(
                    { source: result.photoBuffer },
                    { caption: result.info, parse_mode: 'HTML' }
                );
            } else {
                await ctx.reply(result.info, { parse_mode: 'HTML' });
            }

        } catch (error) {
            await ctx.deleteMessage(waitMsg.message_id);
            await ctx.reply(`❌ ${error.message}`);
        }

        userStates.delete(userId);
        await this.showMainMenu(ctx);
    }

    async showMainMenu(ctx) {
        const menu = this.createMainMenu();
        await ctx.reply(
            '🌟 مرحباً! اختر الخدمة المناسبة من القائمة أدناه:',
            {
                parse_mode: 'HTML',
                ...menu
            }
        );
    }

    async handleStart(ctx) {
        await this.showMainMenu(ctx);
    }
}

// تهيئة البوت
const botManager = new BotManager();

// معالجات الأحداث
bot.start((ctx) => botManager.handleStart(ctx));
bot.on('callback_query', (ctx) => botManager.handleCallback(ctx));
bot.on('message', (ctx) => botManager.handleMessage(ctx));

// معالجة الأخطاء
bot.catch((err, ctx) => {
    console.error('Bot error:', err);
});

// تشغيل البوت
console.log('🤖 البوت يعمل...');
bot.launch();

// إيقاف البوت بشكل أنيق
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));