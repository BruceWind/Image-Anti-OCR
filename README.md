# Image Anti-OCR — Browser-Based Image Obfuscation Against Automated OCR

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-brightgreen.svg)](#tech-stack--architecture)
[![Vanilla JS](https://img.shields.io/badge/Stack-Pure%20HTML%20%2F%20CSS%20%2F%20JS-f7df1e.svg)](#tech-stack--architecture)
[![100% Client-Side](https://img.shields.io/badge/Privacy-100%25%20Local%20Browser-16a34a.svg)](#why-use-image-anti-ocr)

**Image Anti-OCR** is an ultra-lightweight, zero-dependency web tool that protects screenshots, documents, and images from **automated Optical Character Recognition (OCR)** and text scraping. Using pure **HTML5 Canvas** and **vanilla JavaScript**, it injects resolution-adaptive noise dots, interference lines, and subtle pixel grain directly inside your browser—keeping text readable for human eyes while disrupting OCR engines such as Tesseract, PaddleOCR, EasyOCR, and automated vision bots.

> **100% Privacy-First:** No files are ever uploaded to a server. Everything runs locally on your device and works completely offline.

---

## Table of Contents

- [Why Use Image Anti-OCR?](#why-use-image-anti-ocr)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
- [Presets & Parameter Tuning](#presets--parameter-tuning)
- [How the Anti-OCR Algorithm Works](#how-the-anti-ocr-algorithm-works)
- [Tech Stack & Architecture](#tech-stack--architecture)
- [Frequently Asked Questions (FAQ)](#frequently-asked-questions-faq)
- [Credits](#credits)
- [License](#license)
- [中文简介](#中文简介)

---

## Why Use Image Anti-OCR?

Automated OCR scrapers and content-scanning pipelines routinely extract text from shared screenshots, social media posts, contact details, and private images. **Image Anti-OCR** helps you:

- **Prevent unauthorized OCR scraping** of screenshots, chat logs, emails, or visual announcements.
- **Protect visual text privacy** without blurring or blacking out information humans still need to read.
- **Keep sensitive images completely offline**—zero backend servers, zero third-party APIs, zero tracking.
- **Deploy anywhere in seconds** as a static site (GitHub Pages, Cloudflare Pages, Netlify, or local `file://`).

---

## Key Features

- **Zero Frameworks & Tiny Footprint:** Pure semantic HTML5, modern CSS3, and vanilla JavaScript—no React, no Vue, no bundler, no `node_modules`.
- **100% Local Processing:** Runs entirely in the browser via the HTML5 Canvas 2D API.
- **Flexible Image Input:** Click to browse, drag & drop anywhere on the page, paste directly from clipboard (`Ctrl+V` / `Cmd+V`), or load a built-in sample image in one click.
- **Real-Time Parameter Tuning:** Adjust noise dot density, interference line density, stroke thickness, opacity, noise color mode (`Mixed`, `Black`, `Gray`, `Multi-Color RGB`), and optional subtle pixel grain with instant live preview.
- **Resolution-Adaptive Scaling:** Automatically scales dot size, line count, and stroke length to your image dimensions so both small screenshots and high-resolution images remain readable to humans.
- **Interactive Comparison Views:** Switch seamlessly between **Split Compare** (draggable before/after slider), **Side by Side**, and **Output Only**.
- **One-Click Export & Regeneration:** Re-randomize the pattern seed anytime, download lossless **PNG**, or copy the protected image directly to your clipboard.
- **Light & Dark Mode:** Automatic system theme detection with manual toggle.

---

## Quick Start

### Option 1: Run Locally with Python

```bash
git clone https://github.com/BruceWind/Image-Anti-OCR.git
cd Image-Anti-OCR
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser.

### Option 2: Open Directly in Browser

Because there is no build step or server requirement, you can also open `index.html` directly in any modern browser (Chrome, Firefox, Safari, Edge).

### Option 3: Deploy as a Static Site (GitHub Pages / Cloudflare Pages)

Fork or push this repository and enable **GitHub Pages** from the `main` branch root (`/`). Your live browser-based Anti-OCR tool will be ready immediately with zero configuration.

---

## Presets & Parameter Tuning

Different fonts, image resolutions, and target OCR systems respond differently to obfuscation. Use the built-in presets as a starting point, then fine-tune sliders for the best balance between **human legibility** and **OCR resistance**:

| Preset | Noise Dots | Interference Lines | Stroke Width | Opacity | Color Mode | Pixel Grain | Best For |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Light** | 25% | 25% | 1 px | 60% | Mixed | Off | High readability, light anti-scraping |
| **Balanced** *(Default)* | 45% | 45% | 1.5 px | 75% | Mixed | On | Everyday screenshots & text images |
| **Strong** | 75% | 75% | 2 px | 90% | Multi-Color RGB | On | Maximum disruption against OCR pipelines |
| **Classic** | 60% | 55% | 2 px | 95% | Classic Black | Off | Traditional high-contrast black noise style |

**Tips for Best Results:**
- Use **Multi-Color RGB** + **Pixel Grain** to interfere with automatic thresholding and binarization steps used by many OCR engines.
- For small or thin fonts, lower **Stroke Thickness** to `1 px`–`1.5 px` and increase **Noise Dots** slightly so characters stay easy for humans to read.
- Click **Regenerate Pattern** if a random line overlaps a critical digit or letter.

---

## How the Anti-OCR Algorithm Works

Traditional and neural OCR pipelines rely on clean character edges, binarization thresholds, and connected-component segmentation. **Image Anti-OCR** disrupts these stages in three lightweight Canvas passes:

1. **Subtle Pixel Grain (Optional):** Perturbs RGB channel values slightly across pixels to degrade clean binary thresholding while staying nearly imperceptible to humans.
2. **Resolution-Adaptive Noise Dots:** Scatters contrast dots proportional to image area and scale, breaking uniform backgrounds and character bounding-box detection.
3. **Random Interference Lines:** Draws multi-angle strokes sized relative to image dimensions to connect adjacent glyphs and confuse character segmentation.
4. **Deterministic Seed Rendering:** Uses a fast PRNG (`Mulberry32`) so slider adjustments smoothly scale the current pattern without chaotic flicker, while **Regenerate Pattern** creates a fresh layout on demand.

---

## Tech Stack & Architecture

```text
Image-Anti-OCR/
├── index.html   # Semantic HTML5 layout, SEO metadata, inline SVG icons
├── style.css    # Lightweight responsive CSS with light/dark theme variables
├── app.js       # Pure vanilla JS Canvas Anti-OCR engine & UI controller
├── LICENSE      # MIT License
└── README.md    # Documentation
```

- **Zero external libraries** (no CDN scripts, no CSS/UI frameworks, no fonts to download)
- **Fast Canvas rendering** powered by `requestAnimationFrame` and `Blob` URLs with proper memory cleanup

---

## Frequently Asked Questions (FAQ)

### Does Image Anti-OCR upload my images to any server?
No. All image loading, Canvas obfuscation, and PNG export happen 100% locally in your web browser. You can even disconnect from the internet after loading the page.

### What image formats are supported?
You can import **PNG**, **JPG / JPEG**, **WebP**, **GIF**, and **BMP** images via file upload, drag-and-drop, or clipboard paste. Output is exported as lossless **PNG** to preserve crisp noise patterns.

### Does this guarantee 100% protection against all OCR and AI vision models?
No visual obfuscation method can guarantee 100% immunity against every modern vision-language model while keeping text readable by humans. However, Image Anti-OCR significantly lowers recognition accuracy on conventional OCR engines (such as Tesseract, PaddleOCR, and automated screenshot scrapers) and lets you tune strength per image.

### Why did very large images become unreadable in older versions?
Earlier versions calculated dot and line counts directly from raw pixel count (`width * height / 32`), which overwhelmed high-resolution images. The updated engine normalizes coverage, stroke width, and line length to image dimensions and exposes interactive controls so you can preview legibility before downloading.

### Can I embed or self-host Image Anti-OCR?
Yes. It is MIT-licensed and consists of three static files (`index.html`, `style.css`, `app.js`), making it easy to host on any static web server or integrate into internal privacy tools.

---

## Credits

- Original anti-OCR concept inspired by [yuzu233/anti-ocr](https://github.com/yuzu233/anti-ocr).

---

## License

This project is open source and available under the [MIT License](LICENSE).

---

## 中文简介

**Image Anti-OCR** 是一款**纯前端、零依赖、超轻量**的图片防 OCR（反文字识别）工具，使用原生 HTML5 Canvas、CSS 和 Vanilla JavaScript 实现，无需任何前端 UI 框架。

- **100% 本地隐私处理**：所有图片噪点与干扰线均在浏览器本地生成，不上传服务器，支持离线使用。
- **防自动文字识别与防抓取**：通过自适应分辨率的随机噪点、干扰线条与微弱像素颗粒，有效干扰 Tesseract、PaddleOCR 等自动化 OCR 引擎识别，同时保持人眼可读。
- **实时可调参数与直观对比**：支持拖拽上传、剪贴板粘贴（`Ctrl+V`）、预设档位（轻度/均衡/强力/经典）、分屏滑动对比、一键重新生成及无损 PNG 导出。
