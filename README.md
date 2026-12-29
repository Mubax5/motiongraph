# motiongraph

Skill buat AI (Claude Code dan sejenisnya) untuk bikin film peluncuran 3D sekitar 40 detik: satu gerakan kamera tanpa potongan, dari ruangan yang dipindai cahaya, nembus logo, masuk ke UI asli produk, lalu keluar lagi bareng kertas yang beterbangan. Gayanya sama persis dengan film Laprakin. Yang diganti cuma isinya.

**Film aslinya, satu gambar per detik**

![Film Laprakin](references/frames/film-every-second.jpg)

**Mesin yang sama, produk karangan**

![Produk contoh](references/frames/other-product.jpg)

## Pasang

```
git clone https://github.com/Mubax5/motiongraph ~/.claude/skills/one-take-film
```

Lalu minta ke AI-nya, misalnya: "bikin video peluncuran 3D buat produk gue pakai one-take-film".

## Coba tanpa AI

```
cd assets/kit
npm install
node capture.mjs
node film.mjs still 2 10.3 23
python sheet.py film 3
```

Hasilnya di `out/film/sheet.png`. Butuh Node 20+, Chrome atau Edge, ffmpeg, dan Python (numpy, Pillow, opencv-python). Blender cuma kalau mau bikin ruangan baru.

## Isinya

| File | Buat apa |
| --- | --- |
| `SKILL.md` | Aturan main, urutan kerja, yang wajib dicek, larangan |
| `references/motion.md` | Gerak kamera dan waktu, dengan angka |
| `references/look.md` | Cahaya, warna, huruf, pelajaran dari film referensi |
| `references/capture.md` | Cara memotret UI produk |
| `references/variations.md` | Variasi: ruangan, benda terbang, urutan, durasi, format |
| `references/sound.md` | Lagu dan efek suara |
| `assets/kit` | Mesin filmnya. Yang diganti: `content.json`, `mark.svg`, `shots.mjs` |
