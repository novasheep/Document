/**
 * 扫描 docs/assets/music/songs/ 下的 mp3，生成 docs/assets/music/local.json。
 *
 * 用法：双击 scripts/music.bat，或 `node scripts/build_music.js`
 *
 * 文件名约定：「歌名 - 歌手.mp3」，例如 `晴天 - 周杰伦.mp3`。
 * 只写歌名也行（`晴天.mp3`），歌手会留空。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SONGS_DIR = path.join(ROOT, 'docs', 'assets', 'music', 'songs');
const OUT_FILE = path.join(ROOT, 'docs', 'assets', 'music', 'local.json');

const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|wav|flac)$/i;

function main() {
  if (!fs.existsSync(SONGS_DIR)) {
    fs.mkdirSync(SONGS_DIR, { recursive: true });
    console.log('已创建目录：docs/assets/music/songs/');
    console.log('把 mp3 放进去，再运行一次本脚本即可。');
  }

  const files = fs.readdirSync(SONGS_DIR).filter(f => AUDIO_EXT.test(f));
  if (!files.length) {
    console.log('songs/ 目录里还没有音频文件。');
  }

  const tracks = files.map(file => {
    const base = file.replace(AUDIO_EXT, '');
    // 「歌名 - 歌手」或「歌手 - 歌名」都按第一个连字符切
    const parts = base.split(/\s+[-–—]\s+/);
    const name = (parts[0] || base).trim();
    const artist = (parts[1] || '').trim();
    return {
      name: name,
      artist: artist,
      src: './assets/music/songs/' + file
    };
  });

  // 按文件名自然排序（1、2、10 而不是 1、10、2）
  tracks.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true }));

  const data = {
    title: '本地歌单',
    note: '把音频放进 docs/assets/music/songs/，文件名写成「歌名 - 歌手.mp3」，运行 scripts/music.bat 自动生成。',
    count: tracks.length,
    tracks: tracks
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(data, null, 1), 'utf8');

  console.log('已生成 docs/assets/music/local.json');
  console.log('共 ' + tracks.length + ' 首：');
  tracks.forEach((t, i) => {
    console.log('  ' + String(i + 1).padStart(2, ' ') + '. ' + t.name + (t.artist ? ' — ' + t.artist : ''));
  });
}

main();
