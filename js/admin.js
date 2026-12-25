/**
 * PSIKOBADEM DERGISI — ADMIN PANEL LOGIC
 * Secure Supabase Auth, Private Analytics (30s+ Reads, Per-Page Likes),
 * Hybrid Issue Publisher (PDF -> WebP Storage OR Heyzine/FlipHTML5 Link),
 * & Comment Moderation.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const DB = window.PsikobademDB;
  const CONFIG = window.PSIKOBADEM_CONFIG || {};

  // Configure PDF.js worker
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  // DOM Elements
  const authScreen = document.getElementById('auth-screen');
  const setupNotice = document.getElementById('setup-notice');
  const btnDemoPreview = document.getElementById('btn-demo-preview');
  const loginForm = document.getElementById('login-form');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const loginError = document.getElementById('login-error');
  const btnLogin = document.getElementById('btn-login');

  const adminShell = document.getElementById('admin-shell');
  const adminModeBadge = document.getElementById('admin-mode-badge');
  const btnRefreshAll = document.getElementById('btn-refresh-all');
  const btnLogout = document.getElementById('btn-logout');
  const adminTabs = document.querySelectorAll('.admin-tab');
  const adminPanels = document.querySelectorAll('.admin-panel');

  // Stats DOM
  const kpiIssues = document.getElementById('kpi-issues');
  const kpiReads = document.getElementById('kpi-reads');
  const kpiLikes = document.getElementById('kpi-likes');
  const kpiComments = document.getElementById('kpi-comments');
  const statsTableBody = document.getElementById('stats-table-body');
  const pageBreakdownCard = document.getElementById('page-breakdown-card');
  const breakdownTitle = document.getElementById('breakdown-title');
  const breakdownBody = document.getElementById('breakdown-body');
  const btnCloseBreakdown = document.getElementById('btn-close-breakdown');

  // Issue Form DOM
  const issueForm = document.getElementById('issue-form');
  const issueFormTitle = document.getElementById('issue-form-title');
  const btnResetIssueForm = document.getElementById('btn-reset-issue-form');
  const editIssueId = document.getElementById('edit-issue-id');
  const typeBtns = document.querySelectorAll('.type-btn');
  const fieldIssueType = document.getElementById('field-issue-type');
  const iframeFields = document.getElementById('iframe-fields');
  const nativeFields = document.getElementById('native-fields');
  const fieldNumberLabel = document.getElementById('field-number-label');
  const fieldSlug = document.getElementById('field-slug');
  const slugPreview = document.getElementById('slug-preview');
  const fieldTitle = document.getElementById('field-title');
  const fieldBadgeText = document.getElementById('field-badge-text');
  const fieldTheme = document.getElementById('field-theme');
  const fieldUrl = document.getElementById('field-url');
  const fieldCoverFile = document.getElementById('field-cover-file');
  const fieldCoverUrl = document.getElementById('field-cover-url');
  const fieldPdfFile = document.getElementById('field-pdf-file');
  const pdfProgressWrap = document.getElementById('pdf-progress-wrap');
  const pdfProgressBar = document.getElementById('pdf-progress-bar');
  const pdfProgressText = document.getElementById('pdf-progress-text');
  const fieldSortOrder = document.getElementById('field-sort-order');
  const fieldIsSpecial = document.getElementById('field-is-special');
  const fieldIsActive = document.getElementById('field-is-active');
  const issueFormMsg = document.getElementById('issue-form-msg');
  const btnSaveIssue = document.getElementById('btn-save-issue');
  const issuesManageList = document.getElementById('issues-manage-list');

  // Moderation DOM
  const filterCommentIssue = document.getElementById('filter-comment-issue');
  const filterCommentSearch = document.getElementById('filter-comment-search');
  const adminCommentsList = document.getElementById('admin-comments-list');
  const adminToast = document.getElementById('admin-toast');

  // Page Preview Lightbox DOM
  const pagePreviewModal = document.getElementById('page-preview-modal');
  const pagePreviewTitle = document.getElementById('page-preview-title');
  const pagePreviewImg = document.getElementById('page-preview-img');
  const pagePreviewOpenLink = document.getElementById('page-preview-open-link');
  const btnClosePagePreview = document.getElementById('btn-close-page-preview');

  function buildPageLink(issue, pageNumber) {
    if (!issue) return 'index.html';
    const base = `index.html?sayi=${encodeURIComponent(issue.slug)}`;
    return Number(pageNumber) > 0 ? `${base}&page=${Number(pageNumber)}` : base;
  }

  function getCommentPageImageUrl(issue, pageNumber) {
    if (!issue) return '';
    const p = Number(pageNumber);
    if (issue.issue_type === 'native' && issue.pages_path && p >= 1 && (!issue.total_pages || p <= issue.total_pages)) {
      return `${issue.pages_path.replace(/\/+$/, '')}/${p}.webp`;
    }
    return issue.cover_url || '';
  }

  function openPagePreview(title, imgUrl, readerUrl) {
    pagePreviewTitle.textContent = title;
    pagePreviewImg.src = imgUrl;
    pagePreviewOpenLink.href = readerUrl;
    pagePreviewModal.style.display = 'flex';
  }

  btnClosePagePreview.addEventListener('click', () => {
    pagePreviewModal.style.display = 'none';
    pagePreviewImg.src = '';
  });

  pagePreviewModal.addEventListener('click', (e) => {
    if (e.target === pagePreviewModal) {
      pagePreviewModal.style.display = 'none';
      pagePreviewImg.src = '';
    }
  });

  // State
  let isDemoMode = false;
  let allIssues = [];
  let allReads = [];
  let allLikes = [];
  let allComments = [];
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    adminToast.textContent = msg;
    adminToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => adminToast.classList.remove('show'), 2500);
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString('tr-TR', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  function sanitizeSlug(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
      .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // =========================================================================
  // AUTHENTICATION INITIALIZATION
  // =========================================================================
  if (!DB.isConfigured()) {
    setupNotice.style.display = 'block';
    loginForm.style.display = 'none';
  } else {
    const client = DB.getClient();
    const { data: { session } } = await client.auth.getSession();
    if (session) {
      enterAdminShell(false);
    }
  }

  btnDemoPreview.addEventListener('click', () => {
    enterAdminShell(true);
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    btnLogin.disabled = true;
    btnLogin.textContent = 'Giriş yapılıyor...';

    try {
      const client = DB.getClient();
      const { error } = await client.auth.signInWithPassword({
        email: loginEmail.value.trim(),
        password: loginPassword.value
      });
      if (error) {
        loginError.textContent = 'E-posta veya şifre hatalı.';
      } else {
        enterAdminShell(false);
      }
    } catch (err) {
      loginError.textContent = 'Bağlantı hatası: ' + err.message;
    } finally {
      btnLogin.disabled = false;
      btnLogin.textContent = 'Giriş Yap';
    }
  });

  btnLogout.addEventListener('click', async () => {
    if (!isDemoMode && DB.isConfigured()) {
      await DB.getClient().auth.signOut();
    }
    isDemoMode = false;
    adminShell.style.display = 'none';
    authScreen.style.display = 'flex';
  });

  async function enterAdminShell(demo) {
    isDemoMode = demo;
    authScreen.style.display = 'none';
    adminShell.style.display = 'block';
    adminModeBadge.textContent = demo ? 'Yerel Önizleme (Supabase Bağlı Değil)' : 'Supabase Canlı';
    adminModeBadge.classList.toggle('demo', demo);
    await loadAllData();
  }

  // =========================================================================
  // TAB NAVIGATION
  // =========================================================================
  adminTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      adminTabs.forEach((t) => t.classList.toggle('active', t === tab));
      adminPanels.forEach((p) => p.classList.toggle('active', p.id === `panel-${target}`));
    });
  });

  btnRefreshAll.addEventListener('click', async () => {
    await loadAllData();
    showToast('Veriler güncellendi');
  });

  // =========================================================================
  // DATA LOADING
  // =========================================================================
  async function loadAllData() {
    if (isDemoMode || !DB.isConfigured()) {
      allIssues = (CONFIG.DEFAULT_ISSUES || []).slice().sort((a, b) => a.sort_order - b.sort_order);

      // Read local demo interactions from localStorage
      const localReads = JSON.parse(localStorage.getItem('psikobadem_local_reads') || '{}');
      const localLikes = JSON.parse(localStorage.getItem('psikobadem_local_likes') || '{}');
      const localComments = JSON.parse(localStorage.getItem('psikobadem_local_comments') || '{}');

      allReads = [];
      Object.entries(localReads).forEach(([issueId, count]) => {
        for (let i = 0; i < Number(count); i++) allReads.push({ issue_id: Number(issueId) });
      });

      allLikes = [];
      Object.entries(localLikes).forEach(([issueId, pages]) => {
        (pages || []).forEach((p) => allLikes.push({ issue_id: Number(issueId), page_number: Number(p) }));
      });

      allComments = [];
      Object.entries(localComments).forEach(([issueId, list]) => {
        (list || []).forEach((c) => allComments.push({ ...c, issue_id: Number(issueId) }));
      });
      allComments.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else {
      const client = DB.getClient();
      const [issuesRes, readsRes, likesRes, commentsRes] = await Promise.all([
        client.from('issues').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true }),
        client.from('issue_reads').select('id, issue_id, duration_sec, created_at'),
        client.from('page_likes').select('id, issue_id, page_number, created_at'),
        client.from('page_comments').select('*').order('created_at', { ascending: false }).limit(300)
      ]);

      allIssues = issuesRes.data || [];
      allReads = readsRes.data || [];
      allLikes = likesRes.data || [];
      allComments = commentsRes.data || [];
    }

    // Set next default sort order
    const maxSort = allIssues.reduce((m, i) => Math.max(m, Number(i.sort_order) || 0), 0);
    if (!editIssueId.value) {
      fieldSortOrder.value = maxSort + 1;
    }

    renderStats();
    renderManageList();
    renderCommentFilterOptions();
    renderModerationComments();
  }

  // =========================================================================
  // RENDER STATS DASHBOARD
  // =========================================================================
  function renderStats() {
    const activeCount = allIssues.filter((i) => i.is_active).length;
    kpiIssues.textContent = activeCount;
    kpiReads.textContent = allReads.length;
    kpiLikes.textContent = allLikes.length;
    kpiComments.textContent = allComments.length;

    if (!allIssues.length) {
      statsTableBody.innerHTML = '<tr><td colspan="6" class="empty-cell">Henüz dergi yok.</td></tr>';
      return;
    }

    const baseSiteUrl = window.location.href.replace(/admin\.html.*$/, '');

    statsTableBody.innerHTML = allIssues.map((issue) => {
      const reads = allReads.filter((r) => Number(r.issue_id) === Number(issue.id)).length;
      const likes = allLikes.filter((l) => Number(l.issue_id) === Number(issue.id)).length;
      const comments = allComments.filter((c) => Number(c.issue_id) === Number(issue.id)).length;
      const shareUrl = `${baseSiteUrl}?sayi=${encodeURIComponent(issue.slug)}`;

      return `
        <tr>
          <td>
            <div class="issue-cell">
              <img src="${escapeHtml(issue.cover_url)}" alt="" class="issue-thumb">
              <div>
                <span class="issue-cell-title">${escapeHtml(issue.title)}</span>
                <span class="issue-cell-sub">${escapeHtml(issue.theme || '')}</span>
              </div>
            </div>
          </td>
          <td>
            <span class="type-pill ${issue.issue_type === 'native' ? 'native' : ''}">
              ${issue.issue_type === 'native' ? `Yerel PDF (${issue.total_pages}s)` : 'Link (İframe)'}
            </span>
          </td>
          <td><span class="stat-pill reads">👁 ${reads}</span></td>
          <td><span class="stat-pill likes">❤️ ${likes}</span></td>
          <td><span class="stat-pill comments">💬 ${comments}</span></td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn-ghost btn-sm btn-view-breakdown" data-id="${issue.id}">Sayfa Detayı</button>
              <button type="button" class="btn-ghost btn-sm btn-copy-link" data-url="${escapeHtml(shareUrl)}">Linki Kopyala</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    statsTableBody.querySelectorAll('.btn-copy-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-url');
        navigator.clipboard?.writeText(url).then(() => {
          showToast('Doğrudan paylaşım linki kopyalandı!');
        }).catch(() => {
          prompt('Paylaşım Linki:', url);
        });
      });
    });

    statsTableBody.querySelectorAll('.btn-view-breakdown').forEach((btn) => {
      btn.addEventListener('click', () => {
        showPageBreakdown(Number(btn.getAttribute('data-id')));
      });
    });
  }

  function showPageBreakdown(issueId) {
    const issue = allIssues.find((i) => Number(i.id) === Number(issueId));
    if (!issue) return;

    const totalIssueReads = allReads.filter((r) => Number(r.issue_id) === issueId).length;
    const totalIssueLikes = allLikes.filter((l) => Number(l.issue_id) === issueId).length;
    const issueComments = allComments
      .filter((c) => Number(c.issue_id) === issueId)
      .sort((a, b) => {
        const pa = Number(a.page_number) || 0;
        const pb = Number(b.page_number) || 0;
        if (pa !== pb) return pa - pb; // 0 (Dergi Geneli) en başta, sonra sayfa sırasına göre 1, 2, 3...
        return new Date(b.created_at) - new Date(a.created_at);
      });

    const visibleComments = issueComments.slice(0, 10);

    breakdownTitle.textContent = `${issue.title} — Dergi Detayı`;

    const summaryHtml = `
      <div class="breakdown-summary">
        <div class="breakdown-stat-box likes-highlight">
          <span class="breakdown-stat-label">Toplam Beğeni Sayısı</span>
          <strong class="breakdown-stat-val">❤️ ${totalIssueLikes}</strong>
        </div>
        <div class="breakdown-stat-box">
          <span class="breakdown-stat-label">Toplam Okunma (30+ sn)</span>
          <strong class="breakdown-stat-val">👁 ${totalIssueReads}</strong>
        </div>
        <div class="breakdown-stat-box">
          <span class="breakdown-stat-label">Toplam Yorum</span>
          <strong class="breakdown-stat-val">💬 ${issueComments.length}</strong>
        </div>
      </div>
    `;

    let commentsHtml = '';
    if (!visibleComments.length) {
      commentsHtml = '<div class="empty-cell">Bu dergiye henüz yorum yapılmamış.</div>';
    } else {
      const itemsHtml = visibleComments.map((c) => {
        const pageNum = Number(c.page_number) || 0;
        const pageTag = pageNum === 0 ? 'Dergi Geneli' : `Sayfa ${pageNum}`;
        const pageLink = buildPageLink(issue, pageNum);
        const thumbUrl = getCommentPageImageUrl(issue, pageNum);
        const previewLabel = `${issue.title} — ${pageTag}`;

        return `
          <div class="mod-comment-card">
            <div class="mod-comment-left">
              ${thumbUrl ? `
                <button type="button" class="mod-page-thumb-btn" data-preview-title="${escapeHtml(previewLabel)}" data-preview-img="${escapeHtml(thumbUrl)}" data-preview-link="${escapeHtml(pageLink)}" title="Sayfayı büyüt">
                  <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(previewLabel)}" loading="lazy">
                </button>
              ` : ''}
              <div>
                <div class="mod-comment-head">
                  <span class="mod-tag ${pageNum === 0 ? 'general-tag' : ''}">${escapeHtml(pageTag)}</span>
                  <span class="mod-author">${escapeHtml(c.author_name || 'Anonim')}</span>
                  <span class="mod-date">${escapeHtml(formatDate(c.created_at))}</span>
                </div>
                <div class="mod-body">${escapeHtml(c.content)}</div>
              </div>
            </div>
            <div class="mod-actions">
              <a href="${escapeHtml(pageLink)}" target="_blank" rel="noopener noreferrer" class="btn-ghost btn-sm">Sayfaya Git ↗</a>
            </div>
          </div>
        `;
      }).join('');

      const moreBtnHtml = issueComments.length > 10
        ? `<div class="breakdown-more-wrap"><button type="button" id="btn-see-all-issue-comments" class="btn-secondary btn-sm">Tüm ${issueComments.length} yorumu Moderasyon sekmesinde gör →</button></div>`
        : '';

      commentsHtml = `
        <div class="breakdown-comments-section">
          <h3 class="breakdown-subhead">Yorumlar (${visibleComments.length} / ${issueComments.length} · Dergi Geneli ve Sayfa Sırasına Göre)</h3>
          <div class="breakdown-comments-list">${itemsHtml}</div>
          ${moreBtnHtml}
        </div>
      `;
    }

    breakdownBody.innerHTML = summaryHtml + commentsHtml;

    breakdownBody.querySelectorAll('.mod-page-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openPagePreview(
          btn.getAttribute('data-preview-title'),
          btn.getAttribute('data-preview-img'),
          btn.getAttribute('data-preview-link')
        );
      });
    });

    const seeAllBtn = document.getElementById('btn-see-all-issue-comments');
    if (seeAllBtn) {
      seeAllBtn.addEventListener('click', () => {
        filterCommentIssue.value = String(issue.id);
        renderModerationComments();
        document.querySelector('.admin-tab[data-tab="comments"]').click();
      });
    }

    pageBreakdownCard.style.display = 'block';
    pageBreakdownCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  btnCloseBreakdown.addEventListener('click', () => {
    pageBreakdownCard.style.display = 'none';
  });

  // =========================================================================
  // ISSUE MANAGEMENT (HYBRID: PDF UPLOAD OR LINK)
  // =========================================================================
  function setIssueFormType(type) {
    fieldIssueType.value = type;
    typeBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-type') === type));
    iframeFields.style.display = type === 'iframe' ? 'block' : 'none';
    nativeFields.style.display = type === 'native' ? 'block' : 'none';
  }

  typeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setIssueFormType(btn.getAttribute('data-type')));
  });

  fieldSlug.addEventListener('input', () => {
    slugPreview.textContent = sanitizeSlug(fieldSlug.value) || '9';
  });

  function resetIssueForm() {
    issueForm.reset();
    editIssueId.value = '';
    issueFormTitle.textContent = 'Yeni Dergi Ekle';
    btnSaveIssue.textContent = 'Dergiyi Kaydet ve Yayınla';
    btnResetIssueForm.style.display = 'none';
    issueFormMsg.textContent = '';
    pdfProgressWrap.style.display = 'none';
    setIssueFormType('iframe');
    const maxSort = allIssues.reduce((m, i) => Math.max(m, Number(i.sort_order) || 0), 0);
    fieldSortOrder.value = maxSort + 1;
    slugPreview.textContent = String(maxSort + 1);
  }

  btnResetIssueForm.addEventListener('click', resetIssueForm);

  // Convert PDF pages in-browser using PDF.js and upload crisp WebP images to Supabase Storage
  async function convertAndUploadPdf(file, slug) {
    if (!window.pdfjsLib) {
      throw new Error('PDF.js kütüphanesi yüklenemedi.');
    }

    const client = DB.getClient();
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdf.numPages;

    pdfProgressWrap.style.display = 'block';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const folderKey = `${slug}_${Date.now()}`;
    let coverPublicUrl = '';

    for (let p = 1; p <= totalPages; p++) {
      const pct = Math.round(((p - 1) / totalPages) * 100);
      pdfProgressBar.style.width = `${pct}%`;
      pdfProgressText.textContent = `Sayfa ${p} / ${totalPages} dönüştürülüyor ve yükleniyor...`;

      const page = await pdf.getPage(p);
      // Target ~1190px width for crisp A4 rendering
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(2.0, 1190 / baseViewport.width);
      const viewport = page.getViewport({ scale });

      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
      const storagePath = `${folderKey}/${p}.webp`;

      const { error: upErr } = await client.storage
        .from('magazines')
        .upload(storagePath, blob, { contentType: 'image/webp', upsert: true });

      if (upErr) throw new Error(`Sayfa ${p} yüklenemedi: ${upErr.message}`);

      if (p === 1) {
        const { data: pubCover } = client.storage.from('magazines').getPublicUrl(storagePath);
        coverPublicUrl = pubCover.publicUrl;
      }
    }

    pdfProgressBar.style.width = '100%';
    pdfProgressText.textContent = `Tamamlandı! ${totalPages} sayfa yüklendi.`;

    const { data: basePub } = client.storage.from('magazines').getPublicUrl(`${folderKey}/1.webp`);
    const pagesPath = basePub.publicUrl.replace(/\/1\.webp$/, '');

    return { totalPages, pagesPath, coverUrl: coverPublicUrl };
  }

  issueForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    issueFormMsg.textContent = '';
    issueFormMsg.className = 'form-status-msg';

    if (isDemoMode || !DB.isConfigured()) {
      issueFormMsg.textContent = 'Önizleme modunda değişiklik kaydedilemez. Önce js/config.js içine Supabase bilgilerinizi ekleyin.';
      issueFormMsg.classList.add('err');
      return;
    }

    const client = DB.getClient();
    const editingId = editIssueId.value ? Number(editIssueId.value) : null;
    const issueType = fieldIssueType.value;
    const slug = sanitizeSlug(fieldSlug.value);
    if (!slug) {
      issueFormMsg.textContent = 'Geçerli bir paylaşım kodu (slug) girin.';
      issueFormMsg.classList.add('err');
      return;
    }

    btnSaveIssue.disabled = true;
    btnSaveIssue.textContent = 'Kaydediliyor...';

    try {
      const existing = editingId ? allIssues.find((i) => Number(i.id) === editingId) : null;

      let coverUrl = fieldCoverUrl.value.trim() || (existing ? existing.cover_url : '');
      let url = fieldUrl.value.trim();
      let totalPages = existing ? (existing.total_pages || 0) : 0;
      let pagesPath = existing ? (existing.pages_path || '') : '';

      if (issueType === 'native') {
        const pdfFile = fieldPdfFile.files[0];
        if (pdfFile) {
          const uploaded = await convertAndUploadPdf(pdfFile, slug);
          totalPages = uploaded.totalPages;
          pagesPath = uploaded.pagesPath;
          coverUrl = uploaded.coverUrl;
          url = '';
        } else if (!editingId || !pagesPath) {
          throw new Error('Yerel Flipbook için bir PDF dosyası seçmelisiniz.');
        }
      } else {
        if (!url) throw new Error('Heyzine veya FlipHTML5 linkini girin.');
        const coverFile = fieldCoverFile.files[0];
        if (coverFile) {
          const ext = (coverFile.name.split('.').pop() || 'jpg').toLowerCase();
          const path = `${slug}_${Date.now()}.${ext}`;
          const { error: upErr } = await client.storage
            .from('covers')
            .upload(path, coverFile, { upsert: true });
          if (upErr) throw new Error('Kapak yüklenemedi: ' + upErr.message);
          const { data: pub } = client.storage.from('covers').getPublicUrl(path);
          coverUrl = pub.publicUrl;
        }
        if (!coverUrl) throw new Error('Kapak görseli yükleyin veya kapak URL adresi girin.');
      }

      const payload = {
        slug,
        sort_order: parseInt(fieldSortOrder.value, 10) || 1,
        number_label: fieldNumberLabel.value.trim(),
        badge_text: fieldBadgeText.value.trim(),
        title: fieldTitle.value.trim(),
        theme: fieldTheme.value.trim(),
        full_title: `Psikobadem Dergisi — ${fieldTitle.value.trim()}`,
        issue_type: issueType,
        url: issueType === 'iframe' ? url : '',
        original_url: issueType === 'iframe' ? url : '',
        cover_url: coverUrl,
        total_pages: issueType === 'native' ? totalPages : 0,
        pages_path: issueType === 'native' ? pagesPath : '',
        is_special: fieldIsSpecial.checked,
        is_active: fieldIsActive.checked
      };

      if (editingId) {
        const { error } = await client.from('issues').update(payload).eq('id', editingId);
        if (error) throw error;
        showToast('Dergi güncellendi!');
      } else {
        const { error } = await client.from('issues').insert([payload]);
        if (error) throw error;
        showToast('Yeni dergi eklendi ve yayınlandı!');
      }

      resetIssueForm();
      await loadAllData();
    } catch (err) {
      console.error(err);
      issueFormMsg.textContent = err.message || 'Bir hata oluştu.';
      issueFormMsg.classList.add('err');
    } finally {
      btnSaveIssue.disabled = false;
      btnSaveIssue.textContent = editIssueId.value ? 'Değişiklikleri Kaydet' : 'Dergiyi Kaydet ve Yayınla';
    }
  });

  function renderManageList() {
    if (!allIssues.length) {
      issuesManageList.innerHTML = '<div class="empty-cell">Kayıtlı dergi bulunamadı.</div>';
      return;
    }

    issuesManageList.innerHTML = allIssues.map((issue, idx) => `
      <div class="manage-item ${issue.is_active ? '' : 'inactive'}">
        <div class="manage-info">
          <img src="${escapeHtml(issue.cover_url)}" alt="" class="issue-thumb">
          <div class="manage-meta">
            <strong>#${issue.sort_order} · ${escapeHtml(issue.title)} ${issue.is_active ? '' : '(Gizli)'}</strong>
            <span>${escapeHtml(issue.theme || issue.slug)}</span>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn-ghost btn-sm btn-move-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Yukarı Taşı">↑</button>
          <button type="button" class="btn-ghost btn-sm btn-move-down" data-idx="${idx}" ${idx === allIssues.length - 1 ? 'disabled' : ''} title="Aşağı Taşı">↓</button>
          <button type="button" class="btn-ghost btn-sm btn-edit-issue" data-id="${issue.id}">Düzenle</button>
          <button type="button" class="btn-danger-outline btn-sm btn-delete-issue" data-id="${issue.id}">Sil</button>
        </div>
      </div>
    `).join('');

    issuesManageList.querySelectorAll('.btn-edit-issue').forEach((btn) => {
      btn.addEventListener('click', () => {
        const issue = allIssues.find((i) => Number(i.id) === Number(btn.getAttribute('data-id')));
        if (!issue) return;
        editIssueId.value = issue.id;
        issueFormTitle.textContent = `Düzenle: ${issue.title}`;
        btnSaveIssue.textContent = 'Değişiklikleri Kaydet';
        btnResetIssueForm.style.display = 'inline-flex';
        setIssueFormType(issue.issue_type || 'iframe');

        fieldNumberLabel.value = issue.number_label || '';
        fieldSlug.value = issue.slug || '';
        slugPreview.textContent = issue.slug || '';
        fieldTitle.value = issue.title || '';
        fieldBadgeText.value = issue.badge_text || '';
        fieldTheme.value = issue.theme || '';
        fieldUrl.value = issue.url || '';
        fieldCoverUrl.value = issue.cover_url || '';
        fieldSortOrder.value = issue.sort_order || 1;
        fieldIsSpecial.checked = Boolean(issue.is_special);
        fieldIsActive.checked = Boolean(issue.is_active);
        issueForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    issuesManageList.querySelectorAll('.btn-move-up, .btn-move-down').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isDemoMode) return showToast('Önizleme modunda sıralama kaydedilemez.');
        const idx = Number(btn.getAttribute('data-idx'));
        const swapIdx = btn.classList.contains('btn-move-up') ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= allIssues.length) return;

        const a = allIssues[idx];
        const b = allIssues[swapIdx];
        const client = DB.getClient();
        await Promise.all([
          client.from('issues').update({ sort_order: b.sort_order }).eq('id', a.id),
          client.from('issues').update({ sort_order: a.sort_order }).eq('id', b.id)
        ]);
        showToast('Sıralama güncellendi');
        await loadAllData();
      });
    });

    issuesManageList.querySelectorAll('.btn-delete-issue').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isDemoMode) return showToast('Önizleme modunda silme yapılamaz.');
        const id = Number(btn.getAttribute('data-id'));
        const issue = allIssues.find((i) => Number(i.id) === id);
        if (!issue) return;
        if (!confirm(`"${issue.title}" dergisini silmek istediğinize emin misiniz? Bu dergiye ait yorumlar ve istatistikler de silinir.`)) return;

        const { error } = await DB.getClient().from('issues').delete().eq('id', id);
        if (error) {
          showToast('Silinemedi: ' + error.message);
        } else {
          showToast('Dergi silindi');
          await loadAllData();
        }
      });
    });
  }

  // =========================================================================
  // COMMENT MODERATION
  // =========================================================================
  function renderCommentFilterOptions() {
    const prev = filterCommentIssue.value;
    filterCommentIssue.innerHTML = '<option value="all">Tüm Dergiler</option>' +
      allIssues.map((i) => `<option value="${i.id}">${escapeHtml(i.title)}</option>`).join('');
    if (prev) filterCommentIssue.value = prev;
  }

  function renderModerationComments() {
    const issueFilter = filterCommentIssue.value;
    const search = (filterCommentSearch.value || '').trim().toLowerCase();

    const filtered = allComments.filter((c) => {
      if (issueFilter !== 'all' && Number(c.issue_id) !== Number(issueFilter)) return false;
      if (search) {
        const hay = `${c.author_name || ''} ${c.content || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      adminCommentsList.innerHTML = '<div class="empty-cell">Eşleşen yorum bulunamadı.</div>';
      return;
    }

    adminCommentsList.innerHTML = filtered.map((c) => {
      const issue = allIssues.find((i) => Number(i.id) === Number(c.issue_id));
      const issueName = issue ? issue.title : `Dergi #${c.issue_id}`;
      const pageNum = Number(c.page_number);
      const pageTag = pageNum === 0 ? 'Dergi Geneli' : `Sayfa ${pageNum}`;
      const pageLink = buildPageLink(issue, pageNum);
      const thumbUrl = getCommentPageImageUrl(issue, pageNum);
      const isNativePage = Boolean(issue && issue.issue_type === 'native' && pageNum >= 1);
      const previewLabel = `${issueName} — ${pageTag}`;

      return `
        <div class="mod-comment-card">
          <div class="mod-comment-left">
            ${thumbUrl ? `
              <button type="button" class="mod-page-thumb-btn" data-preview-title="${escapeHtml(previewLabel)}" data-preview-img="${escapeHtml(thumbUrl)}" data-preview-link="${escapeHtml(pageLink)}" title="${isNativePage ? 'Yorum yapılan sayfayı büyüt' : 'Dergi kapağını büyüt'}">
                <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(previewLabel)}" loading="lazy">
              </button>
            ` : ''}
            <div>
              <div class="mod-comment-head">
                <span class="mod-author">${escapeHtml(c.author_name || 'Anonim')}</span>
                <span class="mod-tag">${escapeHtml(issueName)} · ${escapeHtml(pageTag)}</span>
                <span class="mod-date">${escapeHtml(formatDate(c.created_at))}</span>
              </div>
              <div class="mod-body">${escapeHtml(c.content)}</div>
            </div>
          </div>
          <div class="mod-actions">
            <a href="${escapeHtml(pageLink)}" target="_blank" rel="noopener noreferrer" class="btn-ghost btn-sm">Sayfaya Git ↗</a>
            <button type="button" class="btn-danger-outline btn-sm btn-del-comment" data-id="${c.id}">Sil</button>
          </div>
        </div>
      `;
    }).join('');

    adminCommentsList.querySelectorAll('.mod-page-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openPagePreview(
          btn.getAttribute('data-preview-title'),
          btn.getAttribute('data-preview-img'),
          btn.getAttribute('data-preview-link')
        );
      });
    });

    adminCommentsList.querySelectorAll('.btn-del-comment').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isDemoMode) return showToast('Önizleme modunda yorum silinemez.');
        const id = Number(btn.getAttribute('data-id'));
        if (!confirm('Bu yorumu kalıcı olarak silmek istiyor musunuz?')) return;

        const { error } = await DB.getClient().from('page_comments').delete().eq('id', id);
        if (error) {
          showToast('Yorum silinemedi: ' + error.message);
        } else {
          showToast('Yorum silindi');
          await loadAllData();
        }
      });
    });
  }

  filterCommentIssue.addEventListener('change', renderModerationComments);
  filterCommentSearch.addEventListener('input', renderModerationComments);
});
