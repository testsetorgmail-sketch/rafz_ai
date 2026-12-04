# RAFZ AI — Cloudflare Workers edition

Versi ini menggunakan Cloudflare Workers + Static Assets. API key provider AI disimpan sebagai **Worker Secret**, bukan di file HTML/JavaScript yang bisa dilihat pengunjung.

## Deploy dari Termux

1. Ekstrak ZIP ke Termux, lalu masuk folder:
```bash
termux-setup-storage
cd ~/storage/downloads
unzip rafz-ai-cloudflare.zip
cd rafz-ai-cloudflare
```

2. Install Node.js (jika belum):
```bash
pkg update -y
pkg install nodejs -y
```

3. Login ke Cloudflare:
```bash
npx wrangler login
```
Ikuti halaman browser yang terbuka dan izinkan akses akun Cloudflare.

4. Pasang API key provider AI sebagai secret:
```bash
npx wrangler secret put AI_API_KEY
```
Saat diminta, tempel API key provider AI lalu tekan Enter. Input secret tidak perlu ditulis di file website atau dikirim ke chat.

5. Deploy:
```bash
npx wrangler deploy
```

Wrangler akan menampilkan alamat website `https://rafz-ai.<subdomain>.workers.dev` (nama/subdomain mengikuti akun dan ketersediaan).

## Mengubah provider/model

Default:
- Base URL: `https://api.openai.com/v1`
- Model: `gpt-4o-mini`

Untuk provider yang kompatibel dengan OpenAI Chat Completions, ubah nilai `AI_BASE_URL` dan `AI_MODEL` pada `wrangler.json`, lalu deploy ulang:
```bash
npx wrangler deploy
```
Pastikan endpoint provider mendukung `/chat/completions`.

## Keamanan
- Jangan taruh API key provider di `public/app.js`, `public/index.html`, atau file publik.
- Jangan mengirim API key ke siapa pun.
- `AI_API_KEY` adalah Cloudflare Worker Secret dan hanya dibaca oleh kode Worker.
- Jangan membagikan akses edit Worker kepada orang yang tidak dipercaya; penggunaan API dapat menimbulkan biaya.
