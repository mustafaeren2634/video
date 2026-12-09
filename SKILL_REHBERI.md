# YouTube için 33 Claude Skill — Kurulum Durumu ve Kullanım

Kaynak: "YouTube İçin 33 Claude Skill'i: Kurulum Rehberi" (PDF, Aralık 2026).
Bu depoya kurulanlar `.claude/skills/` (skill'ler) ve `.mcp.json` (MCP sunucuları) içinde.
Bu depoyu açan her Claude Code oturumu bu skill'leri otomatik görür.

**Durum işaretleri:** ✅ kuruldu · 🔑 kuruldu ama API anahtarı / Google OAuth ister · 📄 uygulama, ayrıca kurulum ister · ⚠️ not var

## Skill'ler (`.claude/skills/`)

| # | Madde | Durum | Skill adı(ları) | Nasıl kullanılır |
|---|-------|-------|-----------------|------------------|
| 01, 25 | Yüzsüz animasyon / hareketli grafik (Remotion) | ✅ | `remotion-best-practices`, `remotion-create`, `remotion-captions`, `remotion-render`, `remotion-studio`, `remotion-multimedia`, `remotion-elements`, `remotion-maps`, `remotion-markup`, `remotion-interactivity`, `remotion-docs`, `remotion-saas`, `remotion-upgrade`, `remotion-license` | Metin + seslendirme ver, "Remotion ile anlatım videosuna çevir" de |
| 02 | Yazarak video (Remotion) | ✅ | `remotion-create` | Yeni proje: `npx create-video@latest` |
| 03 | CapCut projesinde edit | ✅ | `capcut-edit` | CapCut kapalıyken proje adını ver. CapCut masaüstü dosyaları gerekir (kendi bilgisayarında) |
| 05 | Uzun videodan Shorts | ✅ | `clipify` | "[VİDEO] üzerinde clipify'ı kullan, en güçlü 5 anı bul" |
| 09 | Gerçek veriden video fikri | ✅ | `youtube-marketing` (`/youtube ideate` vb.) | `/youtube ideate` + konu |
| 12 | Tek komutla kanal denetimi | ✅ | `claude-youtube` | `/youtube audit` |
| 13 | İzleyiciyi kaybettiğin yer | ✅ | `creator-lens` | Retention grafiği ekran görüntüsü + zaman damgalı metin |
| 14 | Kanca doktoru | ⚠️ | `youtube-content`, `youtube-research`, `hook-writer` | Depodaki `youtube-video-hook` skill'i kaldırılmış; aynı depodaki yerine geçen `youtube-content` (kanca/başlık/kapak) ve `youtube-research` kuruldu |
| 15 | Senin gibi konuşan metinler | ✅ | `brand-voice` | En iyi 10 transkriptini ver, ses profilini çıkarsın |
| 18 | A/B testi için kapaklar | ✅ | `youtube-thumbnail` | Konu ver, 3 farklı kapak fikri iste |
| 20 | HeyGen avatar | 🔑 | `heygen-avatar`, `heygen-video`, `heygen-translate` | HeyGen MCP (`https://mcp.heygen.com/mcp/v1/`) ya da HeyGen CLI + `HEYGEN_API_KEY` gerekir |
| 24 | Kendi skill'lerini yazmak | ✅ | `skill-creator` | Bu ortamda zaten yerleşik (`anthropic-skills:skill-creator`) |
| 30, 32 | İçerik dönüştürme, medya kiti (pm-creator paketi) | ✅ | `content-repurposer`, `creator-media-kit`, `hook-writer`, `youtube-script`, `short-form-script`, `creator-brand-kit`, `content-pillar-audit`, `creator-weekly-review`, `newsletter-writer`, `save-worthiness-scorer`, `instagram-insights-verifier` | Transkript + link ver, karusel/X/LinkedIn'e çevirsin |
| 31 | Her gün video sistemi | ⚠️ | — | `dgalarza/claude-code-workflows` deposunda `youtube-strategy` skill'i artık yok. Yerine `youtube-content` + `youtube-script` kullan |

## MCP sunucuları (`.mcp.json`)

| # | Madde | Durum | Not |
|---|-------|-------|-----|
| 06 | Kanal şablonu çıkarmak (transkript) | ✅ `youtube-transcript` | Anahtarsız. Test edildi, `get_transcript` aracı çalışıyor |
| 10 | Sıra dışı video avı | 🔑 `youtube-data` (`@kirbah/mcp-youtube`) | `YOUTUBE_API_KEY` ortam değişkeni gerekir (Google Cloud Console → YouTube Data API v3) |
| 04 | Rakip yorumları | 🔑 ⚠️ | PDF "anahtarsız" diyor ama depo `YOUTUBE_API_KEY` istiyor. Aynı işi `youtube-data` sunucusu da yapıyor |
| 08 | Hiç uyumayan araştırmacı (`space-cadet/yt-mcp`) | 🔑 | Google OAuth: `npx yt-mcp-auth auth` |
| 11 | CTR analizi (`yt-analytics-mcp`) | 🔑 | Go uygulaması, Google OAuth ister |
| 26 | Toplu video güncelleme (`youtube-mcp-server`) | 🔑 | Madde 09 ile aynı depo (yönlendirme). OAuth ister, kanala yazar: önce liste dışı videoda dene |
| 28 | Yorumlara cevap (`@miller-joe/youtube-mcp`) | 🔑 | `npx @miller-joe/youtube-mcp --client-secret-file ./client_secret.json` |
| 27 | Doğrudan yükleme (`claude-youtube-automation`) | 🔑 | Google OAuth `client-secrets.youtube.json` (depodaki dosya boş şablon) |
| 29 | Dublaj (ElevenLabs) | ✅ | ElevenLabs bu oturumda **connector olarak zaten bağlı**; ayrıca kurmaya gerek yok |

OAuth isteyenler kanalına erişir: kendi bilgisayarında, kendi Google hesabınla kurulmalı. Anahtarları sohbete yapıştırma.

## Komut satırı araçları

| # | Araç | Durum |
|---|------|-------|
| 07 | `yt-dlp` | ✅ kuruldu (2026.12.06) |
| 16 | `openai-whisper` + FFmpeg | FFmpeg ✅ var · Whisper: aşağıdaki nota bak |
| 21 | `auto-editor` | ✅ kuruldu (31.12.0) |
| 22 | `seedprod/video-editor-for-claude-code` | 📄 tek Python betiği; ekran kaydı için kendi bilgisayarında çalıştır |

> Bulut oturumu geçicidir: pip ile kurulan araçlar oturum bitince gider. Kalıcı olsun istersen ortamın setup script'ine şunu ekle: `pip install yt-dlp auto-editor openai-whisper`

## Uygulamalar (ayrı kurulum)

| # | Madde | Not |
|---|-------|-----|
| 17 | `claude-youtube-editor` | Kendi pipeline'ı olan tam bir depo (122 MB). Ayrı klonla, kendi `.claude/skills` klasörüyle gelir |
| 19 | Kapak makinesi | Kurmadan dene: https://paradite.github.io/youtube-thumbnail-maker/ |
| 23 | MoneyPrinterTurbo | Docker/Python uygulaması, LLM + Pexels anahtarı ister |
| 33 | PeerTube | Kendi sunucu gerekir (VPS) |

## Güvenlik kontrolü

Kurulan skill dosyaları tarandı: şüpheli komut (gizli veri gönderme, `curl | sh` ile bilinmeyen kaynak) yok. Tek `curl | bash` HeyGen'in kendi resmi CLI kurulumu (`static.heygen.ai`). Kurulmadan önce Claude'a sorulmadan hiçbir şey çalıştırılmaz.
