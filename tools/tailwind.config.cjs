// 版本固定 3.4.17；改了這裡或 index.html 的 class，要重跑 node tools/build-css.mjs
module.exports = {
  content: [require('path').join(__dirname, '../index.html')],
  theme: {
    extend: {
      colors: {
        // 次要說明文字：深色底上最暗、但在每種卡片底色都仍有 4.5:1 對比的灰
        muted: '#8593a9'
      }
    }
  }
};
