# Website Guide — chalana, logins aur har feature

Ye guide batati hai ke website kaise chalani hai, login kya hain, aur har feature kaise use hota hai. Technical setup aur deployment ki poori detail [README.md](README.md) mein hai.

---

## 1. Website chalana

Terminal mein project folder kholein:

```bash
cd ~/Desktop/Projects/author-website
```

**Roz ke kaam ke liye (development mode):**

```bash
npm run dev
```
Phir browser mein kholein: **http://localhost:3000**

> Dev mode mein har page **pehli dafa** khulne pe 2–5 second leta hai, kyunki Next.js us waqt page compile karta hai. Doosri dafa wahi page fast khulta hai. Ye sirf development ki baat hai, asli website pe nahi hota.

**Asli speed dekhne ke liye (production mode):**

```bash
npm run build
npm start
```
Is mode mein pages ~20–30 milliseconds mein khulte hain.

**Speed ke baare mein:** website aur admin dono ke pages ~20–250 milliseconds mein khulte hain. Admin page ka waqt zyada tar ek database round trip (~230ms) hai, kyunki database US (us-east-2) mein hai. Site ko Vercel ke US region mein deploy karne se ye aur kam ho jata hai.

**Kuch aur baatein:**
- Neon ka free database 5 minute idle rehne ke baad **so jata hai**. Uske baad pehli request ko 3–4 second lagte hain, phir sab fast.
- Agar "port 3000 already in use" aaye, to pehle se koi server chal raha hai. Use band karein ya `PORT=3001 npm run dev` chalayein.

---

## 2. Logins / credentials

| Kya | Kahan | Login |
|---|---|---|
| **Admin panel** | http://localhost:3000/admin/login (live site pe: `https://<aap-ka-domain>/admin/login`) | Email: `admin@example.com` · Password: `.env` file mein `ADMIN_PASSWORD` |
| **Member account** (testing ke liye) | http://localhost:3000/account/register | Khud register karein (koi bhi email, password 10+ characters) |

**Admin password badalna** ho to:
- Admin → **My profile** → Password, ya
- Terminal: `npm run admin:create -- --email aap@email.com --name "Aap ka naam" --password "naya-lamba-password"`

**Database aur image storage ke credentials** `.env` file mein hain:

| Variable | Kis cheez ke liye |
|---|---|
| `DATABASE_URL` | Neon database: pooled connection, jo website use karti hai |
| `DIRECT_URL` | Neon database: direct connection, jo migrations ke liye hai |
| `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET` | Neon storage, jahan uploaded images jati hain (bucket: `uploads`) |

> ⚠️ `.env` ko kabhi GitHub pe upload na karein ya kisi ko na bhejein (ye `.gitignore` mein hai). Neon ka password aur storage key chat mein share ho chuki hain, is liye site live karne se pehle Neon dashboard se **dono rotate** karein: naya database password aur nayi storage access key banayein, phir `.env` mein update karein.

---

## 3. Website pe kya kya hai (visitor ki nazar se)

### Homepage
- **Hero:** right side pe kitaab tairti hui nazar aati hai. **Scroll karein** to wo neeche aa kar left jati hai, cover khulta hai aur pages palatte hain. Phir right side pe kitaab ki details aur "Add to cart" aata hai.
- Neeche **featured essays**, **latest writing**, aur **"Read the first pages"**: yahan kitaab ke **cover pe click** karein to wo khulti hai. **Right page pe click** karein to agla page, **left page pe click** karein to pichla page. Neeche ← → buttons aur keyboard ke arrow keys bhi chalte hain.
- Books ka carousel: kisi kitaab pe mouse le jayein to cover thora sa khulta hai.
- Author introduction: scroll karte hue text ke words ek ek kar ke roshan hote hain.
- Newsletter signup, membership aur social links.

### Kitaab kharidna (Add to cart → Checkout)
1. **Books** page → koi kitaab kholein.
2. Kitaab ke page pe cover pe click kar ke **andar ke pages parh** sakte hain.
3. **Add to cart** dabayein. Header mein bag icon pe count aa jata hai. Ya **Buy now** dabayein, jo seedha checkout pe le jata hai.
4. Bag icon → **Cart**: yahan quantity + / − karein, ya Remove.
5. **Checkout** → naam, email, phone, address, city likhein → **Place order**.
6. Order number milta hai (jaise `ORD-261030-ZV5CV4`). Payment **cash on delivery** hai.

Cart browser mein save rehta hai, page band kar ke wapas aayein to bhi rehta hai. Checkout pe server har kitaab ki asli price aur stock dobara check karta hai, is liye koi browser mein price badal kar sasti kitaab nahi le sakta.

### Membership
1. **Membership** page → plan chunein (Monthly / Yearly) → register ya login.
2. **My account** mein bank transfer ki details nazar aati hain. Payment kar ke **transaction reference** likh kar submit karein.
3. Admin payment verify karta hai, aur membership active ho jati hai. Phir "Members" wale essays khul jate hain.
4. Member apne account se **cancel** kar sakta hai (period khatam hone tak access rehta hai) ya cancellation undo kar sakta hai.

### Baqi pages
- **Journal:** articles, search, category aur tag filters.
- **About:** author ki bio, achievements, publications.
- **Contact:** form bhejne pe message Admin → Messages mein aata hai.

---

## 4. Admin panel guide

Login: **/admin/login**

| Kaam | Kahan jayein |
|---|---|
| Naya article likhna / edit / schedule | **Articles** → New article. Status: Draft, Published, ya Scheduled (future date dein, khud publish ho jayega). Visibility "Members only" se paid content banta hai. |
| Categories / tags | **Categories & tags** |
| Author ki bio, photo, achievements | **Author profile** |
| Images upload / dekhna | **Media library** (har jagah ke uploads yahan aate hain) |
| Nayi kitaab / price / stock | **Books** → Add book |
| **3D kitaab ke andar ke pages** | Books → kitaab kholein → **"Preview pages (inside the 3D book)"**. Har page ke beech **ek khaali line** chhorein. Italic ke liye `*word*` likhein. |
| Orders dekhna, status badalna | **Orders** → order kholein → Status (Pending → Confirmed → Processing → Shipped → Delivered / Cancelled). Cancel karne se stock wapas aa jata hai. **Export CSV** se Excel file milti hai. |
| Membership payments verify | **Payments** → reference check karein → **Verify** (ya Reject) |
| Kisi ko khud membership dena | **Members** → "Manually activate" (email + plan) |
| Plans aur prices | **Plans** |
| Newsletter subscribers | **Subscribers** (search, add, export CSV) |
| Contact messages | **Messages** |
| Homepage hero, buttons, sections ka order | **Homepage**. "Hero visual" mein **Opening book** (animated) ya **Author portrait** chunein. Sections ko tick kar ke dikhayein/chhupayein, aur arrows se upar/neeche karein. |
| Colours, fonts, buttons, layout, **animations**, **rounded corners** | **Design**. Live preview ke saath. "Animations" mein Full / Subtle / Off. "Corner radius" mein Square / Subtle / Soft (default) / Round. |
| Site name, logo, contact, currency, shipping fee, SEO | **Settings** |
| Instagram, Facebook, LinkedIn, YouTube, X, TikTok | **Social media** (khaali chhoren to wo platform site pe nahi dikhega) |
| Payment ka tareeqa / bank details | **Payments setup** |
| Naye admin / editor banana | **Admin users** (sirf Owner) |

**Roles:**
- **Owner:** sab kuch.
- **Admin:** sab kuch, sirf admin users manage nahi kar sakta.
- **Editor:** sirf articles, author profile aur media.

Admin se kuch bhi save karein to website pe **foran** update hota hai. Agar database ko seedha Neon console se badlein, to website pe aane mein zyada se zyada 5 minute lagte hain (speed ke liye data cache hota hai).

---

## 5. Images

- Sample photos **Unsplash** se hain. Unsplash License mein website pe free use ki ijazat hai. Google Images ki photos copyrighted hoti hain, is liye wo use nahi ki.
- Book covers isi project ke liye design kiye gaye hain (photo + title).
- Sab images **Neon storage** (`uploads` bucket) mein hain aur Admin → Media library mein nazar aati hain.
- Apni images lagane ke liye: admin mein kisi bhi image field pe **Upload / Replace** dabayein (JPG, PNG, WebP, 5 MB tak).
- **Author portrait abhi ek sample photo hai** (likhte hue haath). Asli author ki photo Admin → Author profile mein lagayein.

| Kahan | Photographer | Link |
|---|---|---|
| Author portrait | Alejandro Escamilla | https://unsplash.com/photos/y83Je1OC6Wc |
| The Quiet Hours Before Dawn | petradr | https://unsplash.com/photos/8hgm6mKK04U |
| Notes on a Lighthouse | Tony Naccarato | https://unsplash.com/photos/-kEr-QltARg |
| Reading Slowly | Alejandro Escamilla | https://unsplash.com/photos/cZhUxIQjILg |
| The Drafts I Didn’t Keep | Alejandro Escamilla | https://unsplash.com/photos/BbQLHCpVUqA |
| Letter from the Desk: October | petradr | https://unsplash.com/photos/WqK_xV_hbug |
| In Praise of Marginalia | Luke Chesser | https://unsplash.com/photos/KR2mdHJ5qMg |
| On Revision | Galymzhan Abdugalimov | https://unsplash.com/photos/ICW6QYOcdlg |
| Hero accent image | Paul Jarvis | https://unsplash.com/photos/I_9ILwtsl_k |
| Media library (desk) | Aleks Dorohovich | https://unsplash.com/photos/nJdwUHmaY8A |
| Cover: The Salt Archive | Paul Jarvis | https://unsplash.com/photos/3MtiSMdnoCo |
| Cover: Small Weathers | Allyson Souza | https://unsplash.com/photos/JabLtzJl8bc |
| Cover: The Glasshouse Year | Arvee Marie | https://unsplash.com/photos/YnfGtpt2gf4 |
| Cover: Tidewater | Mouly Kumar | https://unsplash.com/photos/TuOiIpkIea8 |

---

## 6. Agar kuch masla ho

| Masla | Hal |
|---|---|
| Pehla page bohat der se khula | Neon database so raha tha, 3–4 second mein jaag jata hai. Dev mode mein pehli dafa compile bhi hota hai. |
| Images nazar nahi aa rahi | `.env` mein `STORAGE_DRIVER="s3"` aur S3 values check karein, phir server restart karein. |
| Admin mein save kiya par site pe nahi badla | Page refresh karein. Agar database seedha Neon console se badla tha, to 5 minute tak purana data dikh sakta hai. |
| Animations nahi chal rahi | Admin → Design → Animations "Full" hona chahiye. Computer/phone pe "Reduce motion" on ho to animations jaan boojh kar band rehti hain. |
| `npm run dev` pe database error | Internet check karein. `.env` mein `DATABASE_URL` sahi hai? |
| Database mein naye tables / columns chahiye (code update ke baad) | `npx prisma migrate deploy` phir `npx prisma generate` |

---

## 7. Website live karna (short)

1. Code GitHub pe daalein (`.env` ke baghair).
2. **Vercel** pe project import karein.
3. Vercel → Settings → Environment Variables mein `.env` wali saari values daalein, aur `NEXT_PUBLIC_SITE_URL` mein apna domain (jaise `https://ameliahart.com`).
4. Build command: `prisma migrate deploy && npm run build`
5. Vercel ka region **Washington, D.C. (iad1 / us-east)** rakhein, taake server Neon database (us-east-2) ke qareeb ho aur site fast rahe.

Poori detail: [README.md](README.md) → Deployment.
