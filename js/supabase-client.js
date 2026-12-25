/**
 * PSIKOBADEM DERGISI — SUPABASE API & ENGAGEMENT SERVICE
 * Handles dynamic issue fetching, 30s active read recording,
 * per-page likes (admin-only counts), and instant comments.
 */

window.PsikobademDB = (() => {
  let _client = null;

  function getConfig() {
    return window.PSIKOBADEM_CONFIG || {};
  }

  function isConfigured() {
    const cfg = getConfig();
    return Boolean(
      cfg.SUPABASE_URL &&
      cfg.SUPABASE_ANON_KEY &&
      cfg.SUPABASE_URL.startsWith('http') &&
      window.supabase &&
      typeof window.supabase.createClient === 'function'
    );
  }

  function getClient() {
    if (!isConfigured()) return null;
    if (!_client) {
      const cfg = getConfig();
      _client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    }
    return _client;
  }

  function getVisitorId() {
    const KEY = 'psikobadem_visitor_id';
    let id = null;
    try {
      id = localStorage.getItem(KEY);
      if (!id) {
        id = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'v_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem(KEY, id);
      }
    } catch (e) {
      id = 'anon_' + Date.now().toString(36);
    }
    return id;
  }

  // Local fallback storage (only used before Supabase credentials are entered)
  function getLocalMap(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}');
    } catch (e) {
      return {};
    }
  }

  function setLocalMap(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  // ---------------------------------------------------------------------------
  // ISSUES
  // ---------------------------------------------------------------------------
  async function fetchActiveIssues() {
    const fallback = (getConfig().DEFAULT_ISSUES || []).slice().sort((a, b) => a.sort_order - b.sort_order);
    const client = getClient();
    if (!client) return fallback;

    try {
      const { data, error } = await client
        .from('issues')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true });

      if (error || !data || data.length === 0) {
        console.warn('Supabase issues fallback used:', error?.message || 'empty table');
        return fallback;
      }
      return data;
    } catch (err) {
      console.warn('Supabase fetchActiveIssues error:', err);
      return fallback;
    }
  }

  // ---------------------------------------------------------------------------
  // 30-SECOND ACTIVE READ TRACKING (Admin-only visibility)
  // ---------------------------------------------------------------------------
  async function recordIssueRead(issueId, durationSec = 30) {
    const sessionKey = `psikobadem_read_${issueId}`;
    try {
      if (sessionStorage.getItem(sessionKey) === '1') return false;
    } catch (e) {}

    const visitorId = getVisitorId();
    const client = getClient();

    if (!client) {
      // Local preview tracking until Supabase is connected
      const reads = getLocalMap('psikobadem_local_reads');
      reads[issueId] = (reads[issueId] || 0) + 1;
      setLocalMap('psikobadem_local_reads', reads);
      try { sessionStorage.setItem(sessionKey, '1'); } catch (e) {}
      return true;
    }

    try {
      const { data, error } = await client.rpc('record_issue_read', {
        p_issue_id: Number(issueId),
        p_visitor_id: visitorId,
        p_duration_sec: Math.round(durationSec)
      });
      if (!error) {
        try { sessionStorage.setItem(sessionKey, '1'); } catch (e) {}
        return Boolean(data);
      }
    } catch (err) {
      console.warn('recordIssueRead error:', err);
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // PER-PAGE LIKES (Counts hidden from public; only own toggle state returned)
  // ---------------------------------------------------------------------------
  async function getMyLikes(issueId) {
    const visitorId = getVisitorId();
    const client = getClient();

    if (!client) {
      const map = getLocalMap('psikobadem_local_likes');
      return new Set(Array.isArray(map[issueId]) ? map[issueId] : []);
    }

    try {
      const { data, error } = await client.rpc('get_my_likes', {
        p_issue_id: Number(issueId),
        p_visitor_id: visitorId
      });
      if (!error && Array.isArray(data)) {
        return new Set(data.map(Number));
      }
    } catch (err) {
      console.warn('getMyLikes error:', err);
    }
    return new Set();
  }

  async function togglePageLike(issueId, pageNumber) {
    const visitorId = getVisitorId();
    const pageNum = Math.max(0, parseInt(pageNumber, 10) || 0);
    const client = getClient();

    if (!client) {
      const map = getLocalMap('psikobadem_local_likes');
      const set = new Set(Array.isArray(map[issueId]) ? map[issueId] : []);
      let liked;
      if (set.has(pageNum)) {
        set.delete(pageNum);
        liked = false;
      } else {
        set.add(pageNum);
        liked = true;
      }
      map[issueId] = Array.from(set);
      setLocalMap('psikobadem_local_likes', map);
      return { liked, localOnly: true };
    }

    const { data, error } = await client.rpc('toggle_page_like', {
      p_issue_id: Number(issueId),
      p_page_number: pageNum,
      p_visitor_id: visitorId
    });

    if (error) throw error;
    return { liked: Boolean(data), localOnly: false };
  }

  // ---------------------------------------------------------------------------
  // PER-PAGE COMMENTS (Public read & instant post; Admin can moderate/delete)
  // ---------------------------------------------------------------------------
  async function fetchComments(issueId, pageFilter = null) {
    const client = getClient();

    if (!client) {
      const map = getLocalMap('psikobadem_local_comments');
      const all = Array.isArray(map[issueId]) ? map[issueId] : [];
      if (pageFilter === null) return all;
      if (Array.isArray(pageFilter)) {
        const set = new Set(pageFilter.map(Number));
        return all.filter(c => set.has(Number(c.page_number)));
      }
      return all.filter(c => Number(c.page_number) === Number(pageFilter));
    }

    let query = client
      .from('page_comments')
      .select('id, issue_id, page_number, author_name, content, created_at')
      .eq('issue_id', Number(issueId))
      .order('created_at', { ascending: false })
      .limit(100);

    if (Array.isArray(pageFilter)) {
      query = query.in('page_number', pageFilter.map(Number));
    } else if (pageFilter !== null) {
      query = query.eq('page_number', Number(pageFilter));
    }

    const { data, error } = await query;
    if (error) {
      console.warn('fetchComments error:', error);
      return [];
    }
    return data || [];
  }

  async function postComment(issueId, pageNumber, authorName, content) {
    const cleanContent = (content || '').trim().slice(0, 600);
    const cleanAuthor = (authorName || '').trim().slice(0, 60) || 'Anonim';
    const pageNum = Math.max(0, parseInt(pageNumber, 10) || 0);
    const visitorId = getVisitorId();

    if (!cleanContent) {
      throw new Error('Yorum metni boş olamaz.');
    }

    const client = getClient();

    if (!client) {
      const map = getLocalMap('psikobadem_local_comments');
      const list = Array.isArray(map[issueId]) ? map[issueId] : [];
      const row = {
        id: Date.now(),
        issue_id: Number(issueId),
        page_number: pageNum,
        author_name: cleanAuthor,
        content: cleanContent,
        created_at: new Date().toISOString()
      };
      list.unshift(row);
      map[issueId] = list;
      setLocalMap('psikobadem_local_comments', map);
      return { comment: row, localOnly: true };
    }

    const { data, error } = await client
      .from('page_comments')
      .insert([{
        issue_id: Number(issueId),
        page_number: pageNum,
        author_name: cleanAuthor,
        content: cleanContent,
        visitor_id: visitorId
      }])
      .select('id, issue_id, page_number, author_name, content, created_at')
      .single();

    if (error) throw error;
    return { comment: data, localOnly: false };
  }

  return {
    isConfigured,
    getClient,
    getVisitorId,
    fetchActiveIssues,
    recordIssueRead,
    getMyLikes,
    togglePageLike,
    fetchComments,
    postComment
  };
})();
