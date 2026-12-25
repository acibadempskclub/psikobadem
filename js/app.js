/**
 * PSIKOBADEM DERGISI - ACIBADEM UNIVERSITESI PSIKOLOJI KULUBU
 * Dynamic Interactive Dossier, Hybrid Flipbook Reader,
 * 30s Active Read Tracker & Per-Page Engagement Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
  const CONFIG = window.PSIKOBADEM_CONFIG || {};
  const DB = window.PsikobademDB;
  const READ_THRESHOLD_SEC = CONFIG.READ_THRESHOLD_SECONDS || 30;

  // =========================================================================
  // AUDIO SYNTHESIZER (Web Audio API - Paper & Calming Ambient Atmosphere)
  // =========================================================================
  let audioCtx = null;
  let isAmbientPlaying = false;
  let soundEnabled = true;
  let ambientNodes = [];

  function initAudioContext() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playPaperRustle() {
    if (!soundEnabled) return;
    try {
      initAudioContext();
      const bufferSize = audioCtx.sampleRate * 0.15;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const decay = Math.exp(-i / (bufferSize * 0.22));
        data[i] = (Math.random() * 2 - 1) * decay;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, audioCtx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(450, audioCtx.currentTime + 0.15);
      filter.Q.value = 2.2;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noise.start();
    } catch (e) {}
  }

  function playPageTurn() {
    if (!soundEnabled) return;
    try {
      initAudioContext();
      const bufferSize = audioCtx.sampleRate * 0.22;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const decay = Math.exp(-i / (bufferSize * 0.3));
        data[i] = (Math.random() * 2 - 1) * decay;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, audioCtx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(320, audioCtx.currentTime + 0.22);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.22);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noise.start();
    } catch (e) {}
  }

  function stopAmbientSound() {
    if (ambientNodes.length > 0) {
      ambientNodes.forEach(node => {
        try {
          if (node.gain) {
            node.gain.setTargetAtTime(0, audioCtx.currentTime, 0.35);
          }
          setTimeout(() => {
            try { node.stop(); } catch (e) {}
            try { node.disconnect(); } catch (e) {}
          }, 700);
        } catch (e) {}
      });
      ambientNodes = [];
    }
  }

  function startAmbientSound() {
    initAudioContext();
    stopAmbientSound();

    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.075, audioCtx.currentTime + 2.2);

    const masterFilter = audioCtx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(320, audioCtx.currentTime);
    masterFilter.Q.setValueAtTime(1.1, audioCtx.currentTime);

    const filterLfo = audioCtx.createOscillator();
    const filterLfoGain = audioCtx.createGain();
    filterLfo.frequency.setValueAtTime(0.07, audioCtx.currentTime);
    filterLfoGain.gain.setValueAtTime(75, audioCtx.currentTime);
    filterLfo.connect(masterFilter.frequency);
    filterLfo.start();

    masterFilter.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    const chordFrequencies = [130.81, 196.00, 246.94, 329.63, 392.00];
    chordFrequencies.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.detune.setValueAtTime((idx - 2) * 3.5, audioCtx.currentTime);

      const voiceGain = audioCtx.createGain();
      const baseVol = idx === 0 ? 0.38 : (idx === 1 ? 0.28 : 0.18);
      voiceGain.gain.setValueAtTime(baseVol, audioCtx.currentTime);

      const tremolo = audioCtx.createOscillator();
      const tremoloGain = audioCtx.createGain();
      tremolo.frequency.setValueAtTime(0.09 + idx * 0.025, audioCtx.currentTime);
      tremoloGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      tremolo.connect(voiceGain.gain);
      tremolo.start();

      osc.connect(voiceGain);
      voiceGain.connect(masterFilter);
      osc.start();

      ambientNodes.push(osc, tremolo, voiceGain);
    });

    ambientNodes.push(masterGain, masterFilter, filterLfo, filterLfoGain);
  }

  function toggleAmbientSound() {
    initAudioContext();
    const btn = document.getElementById('btn-ambient');
    if (isAmbientPlaying) {
      stopAmbientSound();
      isAmbientPlaying = false;
      btn.classList.remove('playing');
      btn.querySelector('.ambient-status').textContent = 'Ambiyans: Kapalı';
    } else {
      startAmbientSound();
      isAmbientPlaying = true;
      btn.classList.add('playing');
      btn.querySelector('.ambient-status').textContent = 'Ambiyans: Açık';
    }
  }

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const folderDossier = document.getElementById('folder-dossier');
  const readerModal = document.getElementById('reader-modal');
  const readerSwitcher = document.getElementById('reader-switcher');
  const btnBack = document.getElementById('btn-back');
  const btnClose = document.getElementById('btn-close');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnExternal = document.getElementById('btn-external');
  const btnSoundToggle = document.getElementById('btn-sound-toggle');
  const btnAmbient = document.getElementById('btn-ambient');

  const readerIssueNumber = document.getElementById('reader-issue-number');
  const readerIssueTheme = document.getElementById('reader-issue-theme');
  const iframeWrap = document.getElementById('iframe-wrap');
  const nativeWrap = document.getElementById('native-wrap');
  const iframeElement = document.getElementById('flipbook-iframe');
  const flipbookContainer = document.getElementById('flipbook-book');

  const btnPrevPage = document.getElementById('btn-prev-page');
  const btnNextPage = document.getElementById('btn-next-page');
  const pageCounter = document.getElementById('page-counter');

  // Engagement Drawer DOM
  const btnLikePage = document.getElementById('btn-like-page');
  const btnCommentsToggle = document.getElementById('btn-comments-toggle');
  const engagementDrawer = document.getElementById('engagement-drawer');
  const btnCloseDrawer = document.getElementById('btn-close-drawer');
  const drawerPageLabel = document.getElementById('drawer-page-label');
  const drawerPagePicker = document.getElementById('drawer-page-picker');
  const btnModeGeneral = document.getElementById('btn-mode-general');
  const btnModePage = document.getElementById('btn-mode-page');
  const pageStepperWrap = document.getElementById('page-stepper-wrap');
  const btnStepPrev = document.getElementById('btn-step-prev');
  const btnStepNext = document.getElementById('btn-step-next');
  const inputPageNum = document.getElementById('input-page-num');
  const btnDrawerLike = document.getElementById('btn-drawer-like');
  const drawerLikeText = document.getElementById('drawer-like-text');
  const tabCommentsPage = document.getElementById('tab-comments-page');
  const tabCommentsAll = document.getElementById('tab-comments-all');
  const commentsList = document.getElementById('comments-list');
  const commentForm = document.getElementById('comment-form');
  const nativeSpreadPicker = document.getElementById('native-spread-picker');
  const btnSpreadLeft = document.getElementById('btn-spread-left');
  const btnSpreadRight = document.getElementById('btn-spread-right');
  const commentAuthorInput = document.getElementById('comment-author');
  const commentContentInput = document.getElementById('comment-content');
  const commentCharCount = document.getElementById('comment-char-count');
  const btnSubmitComment = document.getElementById('btn-submit-comment');
  const readerToast = document.getElementById('reader-toast');

  // =========================================================================
  // APPLICATION STATE
  // =========================================================================
  let issuesList = [];
  let currentIssue = null;
  let pageFlipInstance = null;
  let folderLayers = [];
  let issueSwitcherPills = [];

  // Engagement state
  let visibleSpreadPages = [1];    // Native: [1] or [left, right]; Iframe: [activePageNumber]
  let activePageNumber = 1;        // Target page for submitting a comment (0 = Dergi Geneli, >= 1 = Sayfa No)
  let iframePickerMode = 'page';   // 'general' | 'page'
  let commentsFilterMode = 'page'; // 'page' | 'all'
  let isCurrentIssueLiked = false; // Issue-wide like state (page_number = 0 for all issues)
  let toastTimeout = null;

  // 30-second active reading tracker state
  let readTimerInterval = null;
  let activeReadSeconds = 0;
  let readRecordedForCurrent = false;

  // =========================================================================
  // UTILITY HELPERS
  // =========================================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    if (!readerToast) return;
    readerToast.textContent = message;
    readerToast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      readerToast.classList.remove('show');
    }, 2200);
  }

  function formatRelativeDate(isoStr) {
    try {
      const date = new Date(isoStr);
      const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
      if (diffSec < 60) return 'Az önce';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)} dk önce`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} sa önce`;
      return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  // =========================================================================
  // DYNAMIC FOLDER STACK RENDERER (Supports Unlimited Issues from Admin Panel)
  // =========================================================================
  function renderFolderDossier(issues) {
    if (!folderDossier || !issues.length) return;

    const N = issues.length;
    const palette = CONFIG.FOLDER_PALETTE || [['#844131', '#733729']];

    // Keep front folder's showcase anchored while cleanly expanding viewBox if > 11 issues
    const extraHeight = N > 11 ? (N - 11) * 36 : 0;
    const svgH = 760 + extraHeight;
    const frontTabTop = 384 + extraHeight;
    const frontBodyTop = 455 + extraHeight;
    const bottomY = svgH - 10;

    // Dynamic aspect ratio so folders never squash even with 15+ issues
    folderDossier.style.aspectRatio = `610 / ${svgH}`;

    const step = N > 1 ? Math.min(48, Math.floor((frontTabTop - 20) / (N - 1))) : 0;
    const badgeH = Math.min(34, Math.max(24, step - 10));

    let foldersHtml = '';
    let hitboxesHtml = '';

    issues.forEach((issue, idx) => {
      const isFront = idx === N - 1;
      const distFromFront = N - 1 - idx;

      const tabTop = isFront ? frontTabTop : frontTabTop - distFromFront * step;
      const bodyTop = isFront ? frontBodyTop : tabTop + Math.min(60, step + 18);
      const leftX = isFront
        ? 97
        : Math.max(12, Math.round(97 - distFromFront * Math.min(10, 84 / Math.max(1, N - 1))));

      const isWideTab = Boolean(issue.is_special || (issue.number_label || '').length > 4);
      const tabCurveStart = isWideTab ? 348 : 393;
      const tabCurveMid1 = isWideTab ? 370 : 415;
      const tabCurveMid2 = isWideTab ? 366 : 411;
      const tabCurveEnd = isWideTab ? 392 : 437;

      const badgeLeft = isWideTab ? 406 : 461;
      const badgeRight = isWideTab ? 536 : 537;
      const badgeTop = tabTop + (isFront ? 10 : 7);
      const bH = isFront ? 36 : badgeH;
      const badgeBottom = badgeTop + bH;
      const textX = (badgeLeft + badgeRight) / 2;
      const textY = badgeTop + bH * 0.64;

      const labelText = issue.number_label || `${idx + 1}.`;
      const fontSize = isWideTab
        ? (labelText.length > 10 ? 10.5 : 12.2)
        : (bH <= 26 ? 14.5 : 16);

      const [c1, c2] = palette[idx % palette.length];
      const gradId = `grad_issue_${issue.id}`;

      const pathD = `M ${leftX} ${bottomY} L ${leftX} ${bodyTop + 16} Q ${leftX} ${bodyTop} ${leftX + 16} ${bodyTop} L ${tabCurveStart} ${bodyTop} C ${tabCurveMid1} ${bodyTop}, ${tabCurveMid2} ${tabTop}, ${tabCurveEnd} ${tabTop} L 566 ${tabTop} Q 582 ${tabTop} 582 ${tabTop + 16} L 582 ${bottomY} Z`;

      const outerBadgeD = `M ${badgeLeft} ${badgeTop} L ${badgeRight} ${badgeTop} L ${badgeRight + 6} ${badgeTop + 6} L ${badgeRight + 6} ${badgeBottom - 6} L ${badgeRight} ${badgeBottom} L ${badgeLeft} ${badgeBottom} L ${badgeLeft - 6} ${badgeBottom - 6} L ${badgeLeft - 6} ${badgeTop + 6} Z`;
      const innerBadgeD = `M ${badgeLeft + 1} ${badgeTop + 3} L ${badgeRight - 1} ${badgeTop + 3} L ${badgeRight + 3} ${badgeTop + 7} L ${badgeRight + 3} ${badgeBottom - 7} L ${badgeRight - 1} ${badgeBottom - 3} L ${badgeLeft + 1} ${badgeBottom - 3} L ${badgeLeft - 3} ${badgeBottom - 7} L ${badgeLeft - 3} ${badgeTop + 7} Z`;

      // Front folder keeps the welcoming prompt text; other folders show their title
      const line1 = isFront ? 'okumak istediğiniz' : 'Psikobadem';
      const line2 = isFront ? 'sayıya tıklayın' : issue.title;
      const tooltipText = issue.theme ? `${issue.title}: ${issue.theme}` : issue.title;

      // Adjust showcase top percentage if viewBox expanded
      const showcaseTopPct = ((frontBodyTop - 62) / svgH * 100).toFixed(2);

      foldersHtml += `
        <article class="folder-item" data-issue-id="${issue.id}" style="z-index: ${idx + 1};" role="button" tabindex="0" aria-label="${escapeHtml(tooltipText)}">
          <svg viewBox="0 0 610 ${svgH}" class="folder-svg" aria-hidden="true">
            <defs>
              <linearGradient id="${gradId}" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="${c1}"/>
                <stop offset="100%" stop-color="${c2}"/>
              </linearGradient>
            </defs>
            <path class="folder-shape" d="${pathD}" fill="url(#${gradId})"/>
            <path class="folder-highlight" d="${pathD}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
            <g class="tab-badge-group">
              <path d="${outerBadgeD}" fill="#faf5ea" stroke="#703123" stroke-width="1.2"/>
              <path d="${innerBadgeD}" fill="none" stroke="#703123" stroke-width="0.8"/>
              <text x="${textX.toFixed(1)}" y="${textY.toFixed(1)}" font-family="'Playfair Display', Georgia, serif" font-size="${fontSize}" font-weight="bold" fill="#30130c" text-anchor="middle" letter-spacing="${isWideTab ? '0.8' : '0.5'}">${escapeHtml(labelText)}</text>
            </g>
          </svg>
          <div class="folder-tooltip">${escapeHtml(tooltipText)}</div>

          <div class="front-cover-showcase" style="top: ${showcaseTopPct}%;">
            <div class="magazine-preview-card" role="button" tabindex="0" title="${escapeHtml(issue.title)} okumak için tıklayın">
              <div class="paperclip" aria-hidden="true"></div>
              <img src="${escapeHtml(issue.cover_url)}" alt="${escapeHtml(issue.title)} Kapağı" width="185" height="262" loading="${isFront ? 'eager' : 'lazy'}">
              <div class="card-glare" aria-hidden="true"></div>
            </div>
            <div class="front-prompt-info" role="button" tabindex="0">
              <div class="prompt-badge">${escapeHtml(issue.badge_text || issue.title)}</div>
              <div class="prompt-title-group">
                <span class="prompt-line-1">${escapeHtml(line1)}</span>
                <span class="prompt-line-2">${escapeHtml(line2)}</span>
              </div>
              <div class="prompt-theme-sub">${escapeHtml(issue.theme || '')}</div>
              <button type="button" class="prompt-hint-pill" aria-label="${escapeHtml(issue.title)} Aç">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                </svg>
                <span>Tıklayarak oku</span>
              </button>
            </div>
          </div>
        </article>
      `;

      // Exact clickable hitbox overlay aligned with SVG tab
      const hitTopPct = ((tabTop / svgH) * 100).toFixed(2);
      const hitHeightPct = (((isFront ? 56 : Math.max(36, step)) / svgH) * 100).toFixed(2);
      const hitLeftPct = isWideTab ? '60%' : '68%';
      const hitWidthPct = isWideTab ? '36%' : '28%';

      hitboxesHtml += `
        <button
          type="button"
          class="tab-hitbox"
          data-issue-id="${issue.id}"
          style="top: ${hitTopPct}%; left: ${hitLeftPct}; width: ${hitWidthPct}; height: ${hitHeightPct}%;"
          title="${escapeHtml(tooltipText)}"
          aria-label="${escapeHtml(issue.title)} Sekmesi">
        </button>
      `;
    });

    folderDossier.innerHTML = `${foldersHtml}<nav class="tab-hitboxes-layer" aria-label="Klasör Sekmeleri">${hitboxesHtml}</nav>`;

    // Bind interactions
    folderLayers = Array.from(folderDossier.querySelectorAll('.folder-item'));
    const tabHitboxes = folderDossier.querySelectorAll('.tab-hitbox');

    tabHitboxes.forEach((hitbox) => {
      const issueId = Number(hitbox.getAttribute('data-issue-id'));
      hitbox.addEventListener('mouseenter', () => {
        activateFolderPreview(issueId);
        playPaperRustle();
      });
      hitbox.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openIssueById(issueId);
      });
      hitbox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openIssueById(issueId);
        }
      });
      hitbox.addEventListener('touchstart', () => {
        activateFolderPreview(issueId);
      }, { passive: true });
    });

    folderLayers.forEach((folder) => {
      const issueId = Number(folder.getAttribute('data-issue-id'));
      const clickableTargets = [
        folder.querySelector('.magazine-preview-card'),
        folder.querySelector('.front-prompt-info'),
        folder.querySelector('.prompt-hint-pill')
      ];
      clickableTargets.forEach((el) => {
        if (!el) return;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          openIssueById(issueId);
        });
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            openIssueById(issueId);
          }
        });
      });
    });
  }

  function renderReaderSwitcher(issues) {
    if (!readerSwitcher) return;
    readerSwitcher.innerHTML = issues.map((issue) => {
      const shortLabel = issue.is_special
        ? (issue.title.includes('Temmuz') ? 'Özel (Temmuz)' : (issue.title.includes('Eylül') ? 'Özel (Eylül)' : issue.title))
        : issue.title;
      return `<button class="switch-pill" data-issue-id="${issue.id}">${escapeHtml(shortLabel)}</button>`;
    }).join('');

    issueSwitcherPills = Array.from(readerSwitcher.querySelectorAll('.switch-pill'));
    issueSwitcherPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const id = Number(pill.getAttribute('data-issue-id'));
        if (!currentIssue || id !== currentIssue.id) {
          openIssueById(id);
        }
      });
    });
  }

  function activateFolderPreview(issueId) {
    folderLayers.forEach((folder) => {
      const id = Number(folder.getAttribute('data-issue-id'));
      folder.classList.toggle('is-hovered', id === issueId);
    });
  }

  function resetFolderDossier() {
    folderLayers.forEach((folder) => folder.classList.remove('is-hovered'));
  }

  if (folderDossier) {
    folderDossier.addEventListener('mouseleave', resetFolderDossier);
  }

  // =========================================================================
  // 30-SECOND ACTIVE READING TIMER (Counts silently; shown only in Admin Panel)
  // =========================================================================
  function stopReadTimer() {
    if (readTimerInterval) {
      clearInterval(readTimerInterval);
      readTimerInterval = null;
    }
  }

  function startReadTimer(issue) {
    stopReadTimer();
    activeReadSeconds = 0;
    readRecordedForCurrent = false;

    readTimerInterval = setInterval(() => {
      if (!readerModal.classList.contains('active')) return;
      if (document.visibilityState !== 'visible') return;
      if (!currentIssue || currentIssue.id !== issue.id) return;

      activeReadSeconds += 1;

      if (!readRecordedForCurrent && activeReadSeconds >= READ_THRESHOLD_SEC) {
        readRecordedForCurrent = true;
        DB.recordIssueRead(issue.id, activeReadSeconds);
        stopReadTimer();
      }
    }, 1000);
  }

  // =========================================================================
  // ENGAGEMENT DRAWER (ISSUE-WIDE LIKES & PAGE-BASED COMMENTS)
  // =========================================================================
  function getPageDisplayLabel(pageNum) {
    return pageNum === 0 ? 'Dergi Geneli' : `Sayfa ${pageNum}`;
  }

  function getVisibleSpreadLabel() {
    if (!currentIssue) return 'Dergi Geneli';
    if (currentIssue.issue_type === 'native') {
      if (visibleSpreadPages.length === 2) {
        return `Sayfa ${visibleSpreadPages[0]}–${visibleSpreadPages[1]}`;
      }
      return `Sayfa ${visibleSpreadPages[0] || 1}`;
    }
    return getPageDisplayLabel(activePageNumber);
  }

  function updateLikeButtonsUI() {
    btnLikePage.classList.toggle('liked', isCurrentIssueLiked);
    btnLikePage.title = isCurrentIssueLiked ? 'Dergiyi Beğendiniz' : 'Bu Dergiyi Beğen';

    btnDrawerLike.classList.toggle('liked', isCurrentIssueLiked);
    drawerLikeText.textContent = isCurrentIssueLiked ? 'Dergiyi Beğendiniz' : 'Bu Dergiyi Beğen';
  }

  function syncDrawerPageContext() {
    if (!currentIssue) return;
    const isNative = currentIssue.issue_type === 'native';
    const spreadLabel = getVisibleSpreadLabel();

    drawerPagePicker.classList.toggle('auto-mode', isNative);
    drawerPageLabel.textContent = isNative
      ? `${spreadLabel} (Otomatik)`
      : `Yorum Konumu: ${spreadLabel}`;

    btnModeGeneral.classList.toggle('active', iframePickerMode === 'general');
    btnModePage.classList.toggle('active', iframePickerMode === 'page');
    pageStepperWrap.style.display = iframePickerMode === 'page' ? 'flex' : 'none';

    if (!isNative && activePageNumber >= 1) {
      inputPageNum.value = activePageNumber;
    }

    // Native 2-page spread selector above comment composer
    if (isNative && visibleSpreadPages.length === 2) {
      const [leftP, rightP] = visibleSpreadPages;
      if (!visibleSpreadPages.includes(activePageNumber)) {
        activePageNumber = leftP;
      }
      nativeSpreadPicker.style.display = 'flex';
      btnSpreadLeft.textContent = `Sayfa ${leftP} (Sol)`;
      btnSpreadRight.textContent = `Sayfa ${rightP} (Sağ)`;
      btnSpreadLeft.classList.toggle('active', activePageNumber === leftP);
      btnSpreadRight.classList.toggle('active', activePageNumber === rightP);
    } else {
      nativeSpreadPicker.style.display = 'none';
      if (isNative) {
        activePageNumber = visibleSpreadPages[0] || 1;
      }
    }

    tabCommentsPage.textContent = spreadLabel;
    updateLikeButtonsUI();
  }

  async function refreshComments() {
    if (!currentIssue) return;
    commentsList.innerHTML = '<div class="comments-empty">Yorumlar yükleniyor...</div>';

    let pageFilter = null;
    if (commentsFilterMode === 'page') {
      pageFilter = currentIssue.issue_type === 'native'
        ? visibleSpreadPages
        : activePageNumber;
    }

    const comments = await DB.fetchComments(currentIssue.id, pageFilter);

    if (!comments || comments.length === 0) {
      commentsList.innerHTML = `
        <div class="comments-empty">
          ${commentsFilterMode === 'page'
            ? `${escapeHtml(getVisibleSpreadLabel())} için henüz yorum yok. İlk yorumu siz bırakın!`
            : 'Bu dergi için henüz yorum yapılmamış. İlk yorumu siz bırakın!'}
        </div>
      `;
      return;
    }

    commentsList.innerHTML = comments.map((c) => `
      <div class="comment-card">
        <div class="comment-meta">
          <span class="comment-author">${escapeHtml(c.author_name || 'Anonim')}</span>
          <div class="comment-right-meta">
            <span class="comment-page-tag">${escapeHtml(getPageDisplayLabel(Number(c.page_number)))}</span>
            <span class="comment-date">${escapeHtml(formatRelativeDate(c.created_at))}</span>
          </div>
        </div>
        <div class="comment-body">${escapeHtml(c.content)}</div>
      </div>
    `).join('');
  }

  async function initEngagementForIssue(issue, targetPage = null) {
    isCurrentIssueLiked = false;
    commentsFilterMode = 'page';
    tabCommentsPage.classList.add('active');
    tabCommentsAll.classList.remove('active');

    const startP = targetPage && targetPage >= 1 ? targetPage : 1;

    if (issue.issue_type === 'native') {
      const total = issue.total_pages || 1;
      const isMobile = window.innerWidth < 768;
      if (!isMobile && startP > 1 && startP < total) {
        const leftP = startP % 2 === 0 ? startP : startP - 1;
        const rightP = Math.min(total, leftP + 1);
        visibleSpreadPages = leftP === rightP ? [leftP] : [leftP, rightP];
      } else {
        visibleSpreadPages = [Math.min(startP, total)];
      }
      activePageNumber = Math.min(startP, total);
    } else {
      iframePickerMode = 'page';
      visibleSpreadPages = [startP];
      activePageNumber = startP;
      inputPageNum.value = startP;
    }

    syncDrawerPageContext();
    const likedSet = await DB.getMyLikes(issue.id);
    isCurrentIssueLiked = likedSet.has(0);
    updateLikeButtonsUI();

    if (engagementDrawer.classList.contains('open')) {
      refreshComments();
    }
  }

  async function handleLikeToggle() {
    if (!currentIssue) return;
    try {
      // Issue-wide like (page_number = 0) across ALL issues
      const { liked } = await DB.togglePageLike(currentIssue.id, 0);
      isCurrentIssueLiked = liked;
      showToast(liked ? 'Dergi beğenildi ❤️' : 'Beğeni kaldırıldı');
      updateLikeButtonsUI();
    } catch (err) {
      console.error('Like error:', err);
      showToast('Beğeni kaydedilemedi, tekrar deneyin.');
    }
  }

  function openEngagementDrawer() {
    engagementDrawer.classList.add('open');
    btnCommentsToggle.classList.add('active');
    syncDrawerPageContext();
    refreshComments();
  }

  function closeEngagementDrawer() {
    engagementDrawer.classList.remove('open');
    btnCommentsToggle.classList.remove('active');
  }

  btnLikePage.addEventListener('click', handleLikeToggle);
  btnDrawerLike.addEventListener('click', handleLikeToggle);

  btnCommentsToggle.addEventListener('click', () => {
    if (engagementDrawer.classList.contains('open')) {
      closeEngagementDrawer();
    } else {
      openEngagementDrawer();
    }
  });

  btnCloseDrawer.addEventListener('click', closeEngagementDrawer);

  // Native 2-page spread selector (Left vs Right page for new comment)
  btnSpreadLeft.addEventListener('click', () => {
    if (visibleSpreadPages.length >= 1) {
      activePageNumber = visibleSpreadPages[0];
      btnSpreadLeft.classList.add('active');
      btnSpreadRight.classList.remove('active');
    }
  });

  btnSpreadRight.addEventListener('click', () => {
    if (visibleSpreadPages.length === 2) {
      activePageNumber = visibleSpreadPages[1];
      btnSpreadRight.classList.add('active');
      btnSpreadLeft.classList.remove('active');
    }
  });

  // Manual page picker controls (for iframe issues)
  btnModeGeneral.addEventListener('click', () => {
    iframePickerMode = 'general';
    activePageNumber = 0;
    syncDrawerPageContext();
    if (commentsFilterMode === 'page') refreshComments();
  });

  btnModePage.addEventListener('click', () => {
    iframePickerMode = 'page';
    activePageNumber = Math.max(1, parseInt(inputPageNum.value, 10) || 1);
    syncDrawerPageContext();
    if (commentsFilterMode === 'page') refreshComments();
  });

  btnStepPrev.addEventListener('click', () => {
    const nextVal = Math.max(1, (parseInt(inputPageNum.value, 10) || 1) - 1);
    inputPageNum.value = nextVal;
    activePageNumber = nextVal;
    syncDrawerPageContext();
    if (commentsFilterMode === 'page') refreshComments();
  });

  btnStepNext.addEventListener('click', () => {
    const nextVal = Math.min(200, (parseInt(inputPageNum.value, 10) || 1) + 1);
    inputPageNum.value = nextVal;
    activePageNumber = nextVal;
    syncDrawerPageContext();
    if (commentsFilterMode === 'page') refreshComments();
  });

  inputPageNum.addEventListener('change', () => {
    const val = Math.min(200, Math.max(1, parseInt(inputPageNum.value, 10) || 1));
    inputPageNum.value = val;
    activePageNumber = val;
    syncDrawerPageContext();
    if (commentsFilterMode === 'page') refreshComments();
  });

  tabCommentsPage.addEventListener('click', () => {
    commentsFilterMode = 'page';
    tabCommentsPage.classList.add('active');
    tabCommentsAll.classList.remove('active');
    refreshComments();
  });

  tabCommentsAll.addEventListener('click', () => {
    commentsFilterMode = 'all';
    tabCommentsAll.classList.add('active');
    tabCommentsPage.classList.remove('active');
    refreshComments();
  });

  commentContentInput.addEventListener('input', () => {
    commentCharCount.textContent = `${commentContentInput.value.length} / 600`;
  });

  commentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentIssue) return;

    const content = commentContentInput.value.trim();
    const author = commentAuthorInput.value.trim();
    if (!content) return;

    btnSubmitComment.disabled = true;
    btnSubmitComment.textContent = 'Gönderiliyor...';
    try {
      await DB.postComment(currentIssue.id, activePageNumber, author, content);
      commentContentInput.value = '';
      commentCharCount.textContent = '0 / 600';
      showToast('Yorumunuz paylaşıldı 💬');
      await refreshComments();
    } catch (err) {
      console.error('Comment submit error:', err);
      showToast('Yorum gönderilemedi: ' + (err.message || 'Hata'));
    } finally {
      btnSubmitComment.disabled = false;
      btnSubmitComment.textContent = 'Yorum Gönder';
    }
  });

  // =========================================================================
  // OPEN / CLOSE ISSUE IN FLIPBOOK READER
  // =========================================================================
  function buildIframeUrlForPage(baseUrl, pageNum) {
    if (!baseUrl) return 'about:blank';
    const p = parseInt(pageNum, 10);
    if (!p || p < 1) return baseUrl;
    const clean = baseUrl.split('#')[0];
    if (clean.includes('heyzine.com')) {
      return `${clean}#page/${p}`;
    }
    if (clean.includes('fliphtml5.com')) {
      return `${clean}#p=${p}`;
    }
    return baseUrl;
  }

  function openIssueById(issueId, immediate = false, initialPage = null) {
    const data = issuesList.find((i) => Number(i.id) === Number(issueId));
    if (!data) return;

    const targetPage = initialPage && parseInt(initialPage, 10) >= 1 ? parseInt(initialPage, 10) : null;

    currentIssue = data;
    const targetFolder = document.querySelector(`.folder-item[data-issue-id="${data.id}"]`);
    if (targetFolder && !immediate) {
      targetFolder.classList.add('opening');
    }
    if (!immediate) playPaperRustle();

    const applyOpen = () => {
      readerIssueNumber.textContent = data.title;
      readerIssueTheme.textContent = data.theme || '';

      issueSwitcherPills.forEach((pill) => {
        const pillId = Number(pill.getAttribute('data-issue-id'));
        const isActive = pillId === Number(data.id);
        pill.classList.toggle('active', isActive);
        if (isActive) {
          try {
            pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          } catch (e) {}
        }
      });

      if (data.original_url) {
        btnExternal.style.display = 'flex';
        btnExternal.href = buildIframeUrlForPage(data.original_url, targetPage);
      } else {
        btnExternal.style.display = 'none';
      }

      if (data.issue_type === 'iframe') {
        nativeWrap.style.display = 'none';
        iframeWrap.style.display = 'flex';
        destroyNativeFlipbook();
        iframeElement.src = buildIframeUrlForPage(data.url, targetPage);
      } else if (data.issue_type === 'native') {
        iframeWrap.style.display = 'none';
        iframeElement.src = 'about:blank';
        nativeWrap.style.display = 'flex';
        initNativeFlipbook(data, targetPage ? targetPage - 1 : 0);
      }

      readerModal.classList.add('active');
      document.body.style.overflow = 'hidden';

      if (targetFolder) {
        targetFolder.classList.remove('opening');
      }

      // Initialize Engagement & 30s Active Read Tracker
      initEngagementForIssue(data, targetPage);
      startReadTimer(data);
    };

    if (immediate) {
      applyOpen();
    } else {
      setTimeout(applyOpen, 240);
    }
  }

  function closeReader() {
    stopReadTimer();
    closeEngagementDrawer();
    readerModal.classList.remove('active');
    document.body.style.overflow = '';
    iframeElement.src = 'about:blank';
    destroyNativeFlipbook();
    playPaperRustle();
  }

  btnBack.addEventListener('click', closeReader);
  btnClose.addEventListener('click', closeReader);

  // =========================================================================
  // NATIVE STPAGEFLIP ENGINE (Local & Admin-Uploaded PDF Issues)
  // =========================================================================
  function destroyNativeFlipbook() {
    if (pageFlipInstance) {
      try {
        pageFlipInstance.destroy();
      } catch (e) {}
      pageFlipInstance = null;
    }
    flipbookContainer.innerHTML = '';
  }

  function initNativeFlipbook(data, startPageIndex = 0) {
    destroyNativeFlipbook();
    if (!data || !data.pages_path || !data.total_pages) return;

    const stage = document.querySelector('.flipbook-stage') || nativeWrap;
    const stageW = stage ? stage.clientWidth : window.innerWidth;
    const stageH = stage ? stage.clientHeight : (window.innerHeight - 130);
    const isMobile = stageW < 768;

    let bookWidth, bookHeight;
    if (isMobile) {
      const availW = Math.max(260, stageW - 20);
      const availH = Math.max(340, stageH - 12);
      const maxW_from_H = availH / 1.4142;
      bookWidth = Math.round(Math.min(availW, maxW_from_H));
      bookHeight = Math.round(bookWidth * 1.4142);
    } else {
      const availW = Math.max(500, stageW - 44);
      const availH = Math.max(360, stageH - 16);
      const maxH_from_W = availW / 1.4142;
      bookHeight = Math.round(Math.min(availH, maxH_from_W));
      bookWidth = Math.round(bookHeight / 1.4142);
    }

    const basePath = data.pages_path.replace(/\/+$/, '');
    let pagesHtml = '';
    for (let p = 1; p <= data.total_pages; p++) {
      pagesHtml += `
        <div class="book-page" data-density="${p === 1 || p === data.total_pages ? 'hard' : 'soft'}">
          <img src="${escapeHtml(basePath)}/${p}.webp" alt="Psikobadem ${escapeHtml(data.title)} - Sayfa ${p}" loading="${p <= 4 ? 'eager' : 'lazy'}" />
        </div>
      `;
    }

    flipbookContainer.innerHTML = pagesHtml;

    try {
      const PageFlip = window.St?.PageFlip;
      if (!PageFlip) {
        console.error('PageFlip library not loaded');
        return;
      }

      pageFlipInstance = new PageFlip(flipbookContainer, {
        width: bookWidth,
        height: bookHeight,
        size: 'fixed',
        autoSize: false,
        minWidth: 240,
        maxWidth: 1400,
        minHeight: 340,
        maxHeight: 1800,
        maxShadowOpacity: 0.55,
        showCover: true,
        mobileScrollSupport: false,
        usePortrait: isMobile,
        startPage: Math.min(startPageIndex, Math.max(0, data.total_pages - 1))
      });

      pageFlipInstance.loadFromHTML(document.querySelectorAll('.book-page'));

      pageFlipInstance.on('flip', () => {
        playPageTurn();
        updatePageCounter();
      });

      pageFlipInstance.on('changeState', () => {
        updatePageCounter();
      });

      updatePageCounter();
    } catch (err) {
      console.error('Error initializing flipbook:', err);
    }
  }

  function updatePageCounter() {
    if (!pageFlipInstance) return;
    const current = pageFlipInstance.getCurrentPageIndex() + 1;
    const total = pageFlipInstance.getPageCount();
    const isMobile = window.innerWidth < 768;

    let newSpread;
    if (!isMobile && current > 1 && current < total) {
      const leftPage = current % 2 === 0 ? current : current - 1;
      const rightPage = Math.min(total, leftPage + 1);
      pageCounter.textContent = `Sayfa ${leftPage}-${rightPage} / ${total}`;
      newSpread = leftPage === rightPage ? [leftPage] : [leftPage, rightPage];
    } else {
      pageCounter.textContent = `Sayfa ${current} / ${total}`;
      newSpread = [current];
    }

    // Automatically sync visible spread pages for comments on native flipbooks
    if (currentIssue && currentIssue.issue_type === 'native') {
      const changed = newSpread.join(',') !== visibleSpreadPages.join(',');
      if (changed) {
        visibleSpreadPages = newSpread;
        activePageNumber = newSpread[0];
        syncDrawerPageContext();
        if (engagementDrawer.classList.contains('open') && commentsFilterMode === 'page') {
          refreshComments();
        }
      }
    }
  }

  btnPrevPage.addEventListener('click', () => {
    if (pageFlipInstance) pageFlipInstance.flipPrev();
  });

  btnNextPage.addEventListener('click', () => {
    if (pageFlipInstance) pageFlipInstance.flipNext();
  });

  // =========================================================================
  // CONTROLS & EVENT LISTENERS
  // =========================================================================
  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const isFullscreen = !!document.fullscreenElement;
    btnFullscreen.innerHTML = isFullscreen ? `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
      </svg>
    ` : `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
      </svg>
    `;
    btnFullscreen.title = isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran';

    if (readerModal.classList.contains('active') && pageFlipInstance && currentIssue) {
      const savedPage = pageFlipInstance.getCurrentPageIndex();
      setTimeout(() => {
        initNativeFlipbook(currentIssue, savedPage);
      }, 150);
    }
  });

  btnSoundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    btnSoundToggle.style.color = soundEnabled ? 'var(--text-cream)' : '#ff6b6b';
    btnSoundToggle.title = soundEnabled ? 'Ses Efektleri: Açık' : 'Ses Efektleri: Kapalı';
  });

  btnAmbient.addEventListener('click', toggleAmbientSound);

  window.addEventListener('keydown', (e) => {
    if (!readerModal.classList.contains('active')) return;
    // Ignore arrow keys while typing in comment box
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') {
      if (e.key === 'Escape') closeEngagementDrawer();
      return;
    }

    if (e.key === 'Escape') {
      if (engagementDrawer.classList.contains('open')) {
        closeEngagementDrawer();
      } else {
        closeReader();
      }
    } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      if (pageFlipInstance) pageFlipInstance.flipNext();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      if (pageFlipInstance) pageFlipInstance.flipPrev();
    }
  });

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      if (readerModal.classList.contains('active') && pageFlipInstance && currentIssue) {
        const savedPage = pageFlipInstance.getCurrentPageIndex();
        initNativeFlipbook(currentIssue, savedPage);
      }
    }, 200);
  });

  // =========================================================================
  // INITIALIZE ARCHIVE & HANDLE DIRECT DEEP LINKS (?sayi=8, #temmuz, vb.)
  // =========================================================================
  issuesList = await DB.fetchActiveIssues();
  renderFolderDossier(issuesList);
  renderReaderSwitcher(issuesList);

  const urlParams = new URLSearchParams(window.location.search);
  const requestedRaw = (urlParams.get('sayi') || urlParams.get('issue') || window.location.hash.replace('#', '')).trim().toLowerCase();
  const requestedPageRaw = urlParams.get('sayfa') || urlParams.get('page');
  const requestedPage = requestedPageRaw ? parseInt(requestedPageRaw, 10) : null;

  if (requestedRaw) {
    let matched = issuesList.find((i) => String(i.slug || '').toLowerCase() === requestedRaw);
    if (!matched) {
      if (requestedRaw === 'ozel1') {
        matched = issuesList.find((i) => i.slug === 'temmuz');
      } else if (requestedRaw === 'ozel' || requestedRaw === 'özel' || requestedRaw === 'ozel2') {
        matched = issuesList.find((i) => i.slug === 'eylul') || issuesList[issuesList.length - 1];
      } else {
        const parsed = parseInt(requestedRaw, 10);
        if (!Number.isNaN(parsed)) {
          matched = issuesList.find((i) => Number(i.id) === parsed || Number(i.sort_order) === parsed);
        }
      }
    }
    if (matched) {
      openIssueById(matched.id, true, requestedPage);
    }
  }
});
