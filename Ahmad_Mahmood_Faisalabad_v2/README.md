# Ahmad Mahmood – Travel & Visa, Faisalabad (Website)

Static website + ek chhota backend (`api/lead.js`). Contact form ka har message aap ke **WhatsApp number** aur **Gmail** par aata hai.

## Files
- `index.html` – poori website (prices, services, FAQ, contact form)
- `images/` – WebP images (tez load hoti hain)
- `api/lead.js` – backend (Vercel serverless function): form -> Email + WhatsApp (+ Telegram optional)
- `vercel.json`, `package.json`, `.env.example`, `.gitignore`

## 1) GitHub par upload
1. github.com par new repository banayein (e.g. `ahmad-travel-site`).
2. "Add file -> Upload files" mein zip ki saari files (folders `api` aur `images` samet) drag karein -> Commit.
   (`.env` file kabhi upload na karein – secrets sirf Vercel mein jayenge.)

## 2) Vercel par live karna (free)
1. vercel.com par GitHub se login -> "Add New -> Project" -> apni repo Import karein.
2. Framework Preset: **Other**. Build command / Output folder khali chhor dein -> Deploy.
3. Site live ho jayegi (`https://xxxx.vercel.app`). Apna domain: Project -> Settings -> Domains.

> Note: GitHub Pages par backend nahi chalta (form sirf WhatsApp link kholega). Messages aane ke liye **Vercel** use karein.

## 3) Messages aap ke number + email par laana
Vercel -> Project -> Settings -> **Environment Variables** mein ye dalein, phir **Redeploy** karein.

### Email (Resend, free)
1. resend.com par **ahmaddeveloper506@gmail.com** se sign up karein.
2. API Keys -> Create -> key copy karein.
3. Variables: `RESEND_API_KEY` = (key), `TO_EMAIL` = `ahmaddeveloper506@gmail.com`
   (Bina domain verify kiye Resend sirf usi email par bhejta hai jis se sign up kiya – isliye wohi Gmail use karein.)
   Mail kabhi kabhi Spam folder mein aa sakti hai – pehli baar "Not spam" kar dein.

### WhatsApp (aap ke number 0320 566 0509 par, CallMeBot free)
1. Apne phone mein contact save karein: **+34 644 52 74 88**.
2. Us ko WhatsApp par ye message bhejein: `I allow callmebot to send me messages`
3. Jawab mein **apikey** milegi.
4. Variables: `CALLMEBOT_PHONE` = `923205660509`, `CALLMEBOT_APIKEY` = (apikey)
   (CallMeBot ek free third-party service hai; agar kabhi band ho to Telegram wala option use karein.)

### Telegram (optional, sab se pakka backup)
`@BotFather` se bot banayein -> `TELEGRAM_BOT_TOKEN`; `@userinfobot` se apna chat id -> `TELEGRAM_CHAT_ID`.

Test: site par Contact form bharein. Agar koi bhi channel kaam kar raha ho to message aa jayega; agar backend na mile to form khud WhatsApp khol deta hai.

## 4) Prices badalna
`index.html` mein `const PRICES = [...]` dhoondein (Ctrl+F). Har country ki `price:32000` (PKR) badal dein.
Services ki "from" price `const SERVICES` mein `from:'PKR 180,000'` hai. GitHub par file edit karke Commit karte hi Vercel khud update kar deta hai.

## Speed
WebP images, non-blocking font, phone par halki animations, caching headers (`vercel.json`).
