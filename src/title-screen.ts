type Translate = (id:string, en:string) => string;

export function titleScreen(tr:Translate, icons:string) {
  return `
    <div class="menu-landscape" aria-hidden="true">
      <div class="menu-flock"><i></i><i></i><i></i></div>
      <div class="menu-train"></div>
    </div>
    <section id="menu">
      <div class="menu-brand">
        <img src="${icons}icon_train.png" alt="">
        <h1>RAIL U</h1>
      </div>
      <div class="menu-options">
        <label>${tr('Bahasa','Language')}
          <select id="lang"><option value="id">Indonesia</option><option value="en">English</option></select>
        </label>
        <label>${tr('Slot simpan','Save slot')}
          <select id="slot"><option>1</option><option>2</option><option>3</option></select>
        </label>
      </div>
      <div id="slot-summary" class="slot-summary" role="status"></div>
      <div class="actions">
        <button id="continue"><img src="${icons}icon_play.png" alt="">${tr('Lanjutkan','Continue')}</button>
      </div>
      <details class="new-game">
        <summary>${tr('Permainan baru','New game')}</summary>
        <label>${tr('Nama stasiun','Station name')}
          <input id="name" maxlength="40" value="${tr('Stasiun Embun','Dew Station')}">
        </label>
        <button id="new"><img src="${icons}icon_train.png" alt="">${tr('Mulai permainan','Start game')}</button>
      </details>
      <section id="account"></section>
      <p id="error" role="alert"></p>
      <div class="menu-links">
        <button id="settings-menu"><img src="${icons}icon_settings.png" alt="">${tr('Pengaturan','Settings')}</button>
        <button id="help-menu"><img src="${icons}icon_help.png" alt="">${tr('Panduan','Guide')}</button>
      </div>
      <small class="release-label">RAIL U · 1.0.0 RC11.3</small>
    </section>`;
}
