window.__ModuleLoader__.load({
  id: 'dsh-work-reminder',
  factory(require) {
    'use strict';

    const React = require('react');
    const h = React.createElement;
    const MAX_NOTICES = 3;
    const BATCH_WINDOW_MS = 300;
    const OUTCOME_ORDER = ['success', 'error', 'max-tokens', 'blocked', 'unknown'];

    const STYLE = [
      // Top-center frame banner: visible without covering the composer, send
      // button, or the sidebar rows the user still needs to operate.
      '.dwr-layer{position:fixed;left:50%;top:56px;z-index:2147483000;transform:translateX(-50%);',
      'display:flex;flex-direction:column;align-items:center;gap:10px;',
      'width:min(420px,calc(100vw - 32px));pointer-events:none;font:inherit;}',
      '.dwr-toast{--dwr-accent:var(--dsw-alias-state-success-primary);',
      'pointer-events:auto;box-sizing:border-box;display:flex;align-items:flex-start;gap:11px;',
      'width:100%;min-width:300px;padding:12px 8px 12px 13px;',
      'background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);',
      'border:1px solid var(--dsw-alias-border-l2);border-radius:14px;',
      'box-shadow:0 12px 32px rgba(0,0,0,.18),0 2px 8px rgba(0,0,0,.08);',
      'animation:dwr-in .2s ease-out;}',
      '.dwr-toast[data-kind="error"]{--dwr-accent:var(--dsw-alias-state-error-primary);}',
      '.dwr-toast[data-kind="warning"]{--dwr-accent:var(--dsw-alias-state-warn-primary);}',
      '.dwr-toast[data-kind="neutral"]{--dwr-accent:var(--dsw-alias-brand-primary);}',
      '.dwr-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;',
      'box-sizing:border-box;width:25px;height:25px;margin-top:1px;border-radius:50%;',
      'font-family:system-ui,-apple-system,"Segoe UI",sans-serif;font-size:14px;font-weight:700;',
      'line-height:1;color:color-mix(in srgb,var(--dwr-accent) 58%,var(--dsw-alias-label-primary));',
      'background:color-mix(in srgb,var(--dwr-accent) 14%,var(--dsw-alias-bg-overlay));',
      'border:1px solid color-mix(in srgb,var(--dwr-accent) 40%,transparent);}',
      '.dwr-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:flex-start;',
      'justify-content:center;gap:2px;margin:0;padding:0;border:0;background:transparent;',
      'color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:6px;}',
      '.dwr-headline{font-size:14px;font-weight:600;line-height:1.4;letter-spacing:.01em;}',
      '.dwr-detail{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;',
      'font-size:12px;line-height:1.45;color:var(--dsw-alias-label-secondary);}',
      '.dwr-close{flex:none;display:inline-flex;align-items:center;justify-content:center;',
      'width:24px;height:24px;margin:0;padding:0;border:0;border-radius:7px;',
      'background:transparent;color:var(--dsw-alias-label-secondary);',
      'font:400 18px/1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;}',
      '.dwr-close:hover{color:var(--dsw-alias-label-primary);',
      'background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);}',
      '.dwr-main:focus-visible,.dwr-close:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '@keyframes dwr-in{from{opacity:0;transform:translateY(-8px) scale(.985);}to{opacity:1;transform:none;}}',
      '@media (prefers-reduced-motion:reduce){.dwr-toast{animation:none;}}',
      '@media (max-width:520px){.dwr-layer{left:12px;right:12px;top:48px;width:auto;max-width:none;',
      'transform:none;align-items:stretch;}.dwr-toast{min-width:0;max-width:none;}}',
    ].join('');

    const TEXT = {
      zh: {
        outcomes: {
          success: { title: '任务完成', suffix: '点击查看结果', count: '完成' },
          error: { title: '任务出错', suffix: '点击查看错误', count: '出错' },
          'max-tokens': { title: '回复达到长度上限', suffix: '点击检查回复是否完整', count: '达到长度上限' },
          blocked: { title: '本轮受阻', suffix: '点击查看详情', count: '受阻' },
          unknown: { title: '本轮已结束', suffix: '点击查看回复', count: '结果未确认' },
        },
        allSuccess: '{n} 个任务已完成',
        mixed: '{n} 个任务已结束',
        action: '点击查看',
        separator: ' · ',
        summaryItem: (count, label) => count + ' 个' + label,
        defaultSession: '当前会话',
        openSession: '打开「{title}」',
        openGroup: '打开最近完成的会话',
        dismiss: '关闭提醒',
        region: '任务完成提醒',
        notificationTitle: (headline) => 'DeepSeek Harness · ' + headline,
        notificationSingle: (title, suffix) => '「' + title + '」' + suffix + '。',
        notificationGroup: (summary) => summary + '。点击查看完成的会话。',
      },
      en: {
        outcomes: {
          success: { title: 'Task complete', suffix: 'View result', count: 'completed' },
          error: { title: 'Task failed', suffix: 'View error', count: 'failed' },
          'max-tokens': { title: 'Length limit reached', suffix: 'Check that the reply is complete', count: 'length-limited' },
          blocked: { title: 'Turn blocked', suffix: 'View details', count: 'blocked' },
          unknown: { title: 'Turn ended', suffix: 'View reply', count: 'unconfirmed' },
        },
        allSuccess: '{n} tasks completed',
        mixed: '{n} tasks ended',
        action: 'Click to view',
        separator: ' · ',
        summaryItem: (count, label) => count + ' ' + label,
        defaultSession: 'Current session',
        openSession: 'Open “{title}”',
        openGroup: 'Open a recently finished session',
        dismiss: 'Dismiss alert',
        region: 'Work reminders',
        notificationTitle: (headline) => 'DeepSeek Harness · ' + headline,
        notificationSingle: (title, suffix) => '“' + title + '” ' + suffix + '.',
        notificationGroup: (summary) => summary + '. Click to view a finished session.',
      },
    };

    const OUTCOME_STYLE = {
      success: { glyph: '✓', tone: 'success', sound: 'success' },
      error: { glyph: '!', tone: 'error', sound: 'error' },
      'max-tokens': { glyph: '!', tone: 'warning', sound: 'warning' },
      blocked: { glyph: '!', tone: 'warning', sound: 'warning' },
      unknown: { glyph: 'i', tone: 'neutral', sound: 'warning' },
    };

    function getText(runtime) {
      let active = 'en';
      try {
        const snapshot = runtime.locale && typeof runtime.locale.getLocale === 'function'
          ? runtime.locale.getLocale()
          : undefined;
        if (snapshot && typeof snapshot.active === 'string') active = snapshot.active.toLowerCase();
      } catch (error) { /* fall back to English */ }
      return active.startsWith('zh') ? TEXT.zh : TEXT.en;
    }

    function ttlForTone(tone) {
      if (tone === 'error') return 30000;
      if (tone === 'warning') return 18000;
      return 12000;
    }

    /**
     * Pick the sessions whose own run ended since the previous status snapshot.
     * Only top-level, human-facing sessions may raise a work reminder;
     * subagent and side-chat churn must not produce a burst of toasts.
     */
    function findFinishedSessions(previous, next, rowOf) {
      const finished = [];
      if (previous === null || previous === undefined) return finished;
      for (const [sessionId, status] of next) {
        const before = previous.get(sessionId);
        if (before === undefined || before.running !== true) continue;
        if (status !== undefined && status.running === true) continue;
        const row = rowOf(sessionId);
        if (row === undefined || row === null) continue;
        if (row.origin === 'subagent' || row.origin === 'side') continue;
        finished.push([sessionId, status]);
      }
      return finished;
    }

    /** Map the durable turn/end reason to what the user sees; never guess success. */
    function classifyOutcome(reasonKind, completionFailed) {
      if (completionFailed === true || reasonKind === 'error') return 'error';
      if (reasonKind === 'aborted') return 'aborted';
      if (reasonKind === 'max-tokens') return 'max-tokens';
      if (reasonKind === 'blocked') return 'blocked';
      if (reasonKind === 'completed') return 'success';
      return 'unknown';
    }

    function latestTurnEnd(binding) {
      try {
        const snapshot = binding && binding.eventSource ? binding.eventSource.getSnapshot() : undefined;
        const entries = snapshot && Array.isArray(snapshot.entries) ? snapshot.entries : [];
        for (let index = entries.length - 1; index >= 0; index -= 1) {
          const event = entries[index] && entries[index].event;
          if (event && event.type === 'turn/end') return event;
        }
      } catch (error) { /* a released binding has no readable window */ }
      return undefined;
    }

    /** Return the reason only when the end belongs to this run, not an earlier turn. */
    function outcomeFromBinding(binding, baselineTurn) {
      const event = latestTurnEnd(binding);
      if (!event) return undefined;
      const turn = event.data ? event.data.turn : undefined;
      if (baselineTurn !== undefined && !(typeof turn === 'number' && turn > baselineTurn)) return undefined;
      return event.data && event.data.reason ? event.data.reason.kind : undefined;
    }

    /**
     * Resolve the real turn outcome. Retained sessions answer from their live
     * event window. A background session that was never materialized is opened
     * briefly through the public sessions.using API just to read its durable
     * turn/end record, then released again. If that record is unavailable the
     * result is 'unknown' (a neutral reminder), never a guessed success.
     */
    async function readOutcome(runtime, sessionId, status, baselineTurn) {
      if (status && status.completionFailed === true) return 'error';
      const existing = runtime.sessions && typeof runtime.sessions.binding === 'function'
        ? runtime.sessions.binding(sessionId)
        : undefined;
      const immediate = outcomeFromBinding(existing, baselineTurn);
      if (immediate !== undefined) return classifyOutcome(immediate, false);

      if (runtime.sessions && typeof runtime.sessions.using === 'function') {
        try {
          return await runtime.sessions.using(
            sessionId,
            { source: 'workReminder' },
            async (reference) => {
              try {
                const binding = await reference.ready;
                for (let attempt = 0; attempt < 6; attempt += 1) {
                  const reason = outcomeFromBinding(binding, baselineTurn);
                  if (reason !== undefined) return classifyOutcome(reason, false);
                  if (attempt < 5) await new Promise((resolve) => setTimeout(resolve, 80));
                }
              } catch (error) {
                console.warn('[dsh-work-reminder] could not read the finished turn:', error);
              }
              return 'unknown';
            },
          );
        } catch (error) {
          console.warn('[dsh-work-reminder] could not inspect a finished background session:', error);
        }
      }
      return 'unknown';
    }

    function sessionLabel(row, text) {
      const stored = row && typeof row.title === 'string' ? row.title.trim() : '';
      if (stored !== '') return stored;
      const display = row && typeof row.displayTitle === 'string' ? row.displayTitle.trim() : '';
      return display !== '' ? display : text.defaultSession;
    }

    /** Turn one finish or a short burst of finishes into a single notice. */
    function composeNotice(outcomes, text, id) {
      const first = outcomes[0];
      if (outcomes.length === 1) {
        const kind = OUTCOME_STYLE[first.kind] ? first.kind : 'unknown';
        const style = OUTCOME_STYLE[kind];
        const words = text.outcomes[kind];
        return {
          id,
          sessionId: first.sessionId,
          tone: style.tone,
          sound: style.sound,
          glyph: style.glyph,
          headline: words.title,
          detail: first.sessionTitle + text.separator + words.suffix,
          openTitle: text.openSession.replace('{title}', first.sessionTitle),
          notificationTitle: text.notificationTitle(words.title),
          notificationBody: text.notificationSingle(first.sessionTitle, words.suffix),
          tag: 'dsh-work-reminder-' + first.sessionId,
          ttlMs: ttlForTone(style.tone),
        };
      }

      const counts = new Map();
      for (const outcome of outcomes) {
        const kind = OUTCOME_STYLE[outcome.kind] ? outcome.kind : 'unknown';
        counts.set(kind, (counts.get(kind) || 0) + 1);
      }
      const allSuccess = counts.size === 1 && counts.has('success');
      const anyError = counts.has('error');
      const allUnknown = counts.size === 1 && counts.has('unknown');
      const tone = anyError ? 'error' : allSuccess ? 'success' : allUnknown ? 'neutral' : 'warning';
      const glyph = allSuccess ? '✓' : anyError ? '!' : allUnknown ? 'i' : '!';
      const parts = OUTCOME_ORDER.filter((kind) => counts.has(kind)).map((kind) => (
        text.summaryItem(counts.get(kind), text.outcomes[kind].count)
      ));
      const summary = parts.join(text.separator);
      const headline = (allSuccess ? text.allSuccess : text.mixed).replace('{n}', String(outcomes.length));
      const preferred = outcomes.find((outcome) => outcome.kind === 'error')
        || outcomes.find((outcome) => outcome.kind !== 'success')
        || outcomes[outcomes.length - 1];
      return {
        id,
        sessionId: preferred.sessionId,
        tone,
        sound: anyError ? 'error' : allSuccess ? 'success' : 'warning',
        glyph,
        headline,
        detail: summary + text.separator + text.action,
        openTitle: text.openGroup,
        notificationTitle: text.notificationTitle(headline),
        notificationBody: text.notificationGroup(summary),
        tag: 'dsh-work-reminder-batch',
        ttlMs: ttlForTone(tone),
      };
    }

    function openSession(runtime, sessionId) {
      try {
        if (runtime.uiWorkspace && typeof runtime.uiWorkspace.openSession === 'function') {
          runtime.uiWorkspace.openSession(sessionId);
        }
        if (typeof window !== 'undefined' && typeof window.focus === 'function') window.focus();
      } catch (error) {
        console.warn('[dsh-work-reminder] could not open the finished session:', error);
      }
    }

    /** A short, synthesized two-note chime; no asset, network request, or speech. */
    function playChime(audioContext, kind) {
      if (!audioContext || audioContext.state === 'closed') return;
      let tones;
      if (kind === 'success') {
        tones = [[783.99, 0, 0.16], [1046.5, 0.13, 0.42]];
      } else if (kind === 'error') {
        tones = [[440, 0, 0.2], [349.23, 0.16, 0.28]];
      } else {
        tones = [[880, 0, 0.16], [659.25, 0.14, 0.34]];
      }
      try {
        const start = audioContext.currentTime + 0.01;
        for (const [frequency, offset, duration] of tones) {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          oscillator.type = kind === 'error' ? 'triangle' : 'sine';
          oscillator.frequency.setValueAtTime(frequency, start + offset);
          gain.gain.setValueAtTime(0.0001, start + offset);
          gain.gain.exponentialRampToValueAtTime(kind === 'error' ? 0.1 : 0.12, start + offset + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + duration);
          oscillator.connect(gain);
          gain.connect(audioContext.destination);
          oscillator.start(start + offset);
          oscillator.stop(start + offset + duration + 0.03);
          oscillator.onended = () => {
            try { oscillator.disconnect(); gain.disconnect(); } catch (error) { /* already disposed */ }
          };
        }
      } catch (error) {
        console.warn('[dsh-work-reminder] could not play the chime:', error);
      }
    }

    function showDesktopNotification(notice, runtime) {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      try {
        // silent: the plugin's own short chime always plays; only one sound.
        const notification = new Notification(notice.notificationTitle, {
          body: notice.notificationBody,
          tag: notice.tag,
          silent: true,
        });
        notification.onclick = () => {
          openSession(runtime, notice.sessionId);
          try { notification.close(); } catch (error) { /* already closed */ }
        };
      } catch (error) {
        console.warn('[dsh-work-reminder] the desktop notification could not be shown:', error);
      }
    }

    function promiseIgnoringFailure(value) {
      if (value && typeof value.catch === 'function') value.catch(() => {});
    }

    function WorkReminderLayer({ useSessionStatus, useSessions, runtime }) {
      const statuses = useSessionStatus((snapshot) => snapshot);
      const sessions = useSessions((snapshot) => snapshot);
      const [notices, setNotices] = React.useState([]);
      const previousRef = React.useRef(null);
      const nextIdRef = React.useRef(1);
      const timersRef = React.useRef(new Map());
      const hoveredRef = React.useRef(new Set());
      const focusedRef = React.useRef(new Set());
      const pendingRef = React.useRef(new Map());
      const flushTimerRef = React.useRef(null);
      const runTurnRef = React.useRef(new Map());
      const audioRef = React.useRef(null);
      const lastChimeRef = React.useRef(0);
      const aliveRef = React.useRef(true);
      const sessionsRef = React.useRef(sessions);
      sessionsRef.current = sessions;

      const ensureAudio = React.useCallback(() => {
        if (audioRef.current) return audioRef.current;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        try {
          audioRef.current = new AudioContextClass();
        } catch (error) {
          console.warn('[dsh-work-reminder] audio is unavailable:', error);
          return null;
        }
        return audioRef.current;
      }, []);

      const pauseNotice = React.useCallback((noticeId) => {
        const entry = timersRef.current.get(noticeId);
        if (!entry || entry.timer === null) return;
        clearTimeout(entry.timer);
        entry.timer = null;
        entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.startedAt));
      }, []);

      const resumeNotice = React.useCallback((noticeId) => {
        const entry = timersRef.current.get(noticeId);
        if (!entry || entry.timer !== null) return;
        entry.startedAt = Date.now();
        entry.timer = setTimeout(() => {
          timersRef.current.delete(noticeId);
          hoveredRef.current.delete(noticeId);
          focusedRef.current.delete(noticeId);
          setNotices((list) => list.filter((item) => item.id !== noticeId));
        }, Math.max(0, entry.remaining));
      }, []);

      const dismiss = React.useCallback((noticeId) => {
        const entry = timersRef.current.get(noticeId);
        if (entry && entry.timer !== null) clearTimeout(entry.timer);
        timersRef.current.delete(noticeId);
        hoveredRef.current.delete(noticeId);
        focusedRef.current.delete(noticeId);
        setNotices((list) => list.filter((item) => item.id !== noticeId));
      }, []);

      const open = React.useCallback((notice) => {
        openSession(runtime, notice.sessionId);
        dismiss(notice.id);
      }, [dismiss, runtime]);

      const flushPending = React.useCallback(async () => {
        flushTimerRef.current = null;
        const batch = Array.from(pendingRef.current.values());
        pendingRef.current.clear();
        if (batch.length === 0) return;

        const settled = await Promise.all(batch.map(async (item) => ({
          sessionId: item.sessionId,
          kind: await readOutcome(runtime, item.sessionId, item.status, item.baselineTurn),
        })));
        if (!aliveRef.current) return;

        const text = getText(runtime);
        const rows = sessionsRef.current ? sessionsRef.current.byId : {};
        const outcomes = [];
        for (const item of settled) {
          if (item.kind === 'aborted') continue;
          const row = rows ? rows[item.sessionId] : undefined;
          outcomes.push({
            sessionId: item.sessionId,
            kind: item.kind,
            sessionTitle: sessionLabel(row, text),
          });
        }
        if (outcomes.length === 0) return;

        const notice = composeNotice(outcomes, text, nextIdRef.current++);
        setNotices((list) => [...list, notice].slice(-MAX_NOTICES));
        timersRef.current.set(notice.id, { remaining: notice.ttlMs, startedAt: 0, timer: null });
        resumeNotice(notice.id);

        const away = document.visibilityState !== 'visible' || !document.hasFocus();
        if (away) showDesktopNotification(notice, runtime);

        const audio = ensureAudio();
        if (audio && Date.now() - lastChimeRef.current > 900) {
          lastChimeRef.current = Date.now();
          if (audio.state === 'suspended') promiseIgnoringFailure(audio.resume());
          playChime(audio, notice.sound);
        }
      }, [ensureAudio, resumeNotice, runtime]);

      // Browsers normally need one user gesture before audio or notifications
      // are allowed. Arm both on the first pointer/key event and own every
      // listener and timer so a plugin reload leaves no dangling resources.
      React.useEffect(() => {
        aliveRef.current = true;
        const unlock = () => {
          const audio = ensureAudio();
          if (audio && audio.state === 'suspended') promiseIgnoringFailure(audio.resume());
          try {
            if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
              promiseIgnoringFailure(Notification.requestPermission());
            }
          } catch (error) { /* Notification is optional in this host */ }
        };
        window.addEventListener('pointerdown', unlock, true);
        window.addEventListener('keydown', unlock, true);
        return () => {
          aliveRef.current = false;
          window.removeEventListener('pointerdown', unlock, true);
          window.removeEventListener('keydown', unlock, true);
          if (flushTimerRef.current !== null) clearTimeout(flushTimerRef.current);
          flushTimerRef.current = null;
          pendingRef.current.clear();
          runTurnRef.current.clear();
          for (const entry of timersRef.current.values()) {
            if (entry.timer !== null) clearTimeout(entry.timer);
          }
          timersRef.current.clear();
          hoveredRef.current.clear();
          focusedRef.current.clear();
          const audio = audioRef.current;
          audioRef.current = null;
          if (audio && audio.state !== 'closed') {
            try { promiseIgnoringFailure(audio.close()); } catch (error) { /* already closed */ }
          }
        };
      }, [ensureAudio]);

      React.useEffect(() => {
        const previous = previousRef.current;
        const nextMap = new Map(statuses || []);
        previousRef.current = nextMap;
        const rows = sessionsRef.current ? sessionsRef.current.byId : {};
        const finished = findFinishedSessions(previous, nextMap, (sessionId) => rows && rows[sessionId]);

        // Remember the last completed turn each bound session had when its new
        // run began, so an older turn/end can never be reported as this result.
        for (const [sessionId, status] of nextMap) {
          if (!status || status.running !== true) continue;
          if (runTurnRef.current.has(sessionId) || pendingRef.current.has(sessionId)) continue;
          const event = latestTurnEnd(runtime.sessions && typeof runtime.sessions.binding === 'function'
            ? runtime.sessions.binding(sessionId)
            : undefined);
          const turn = event && event.data ? event.data.turn : undefined;
          if (typeof turn === 'number') runTurnRef.current.set(sessionId, turn);
        }

        for (const [sessionId, status] of finished) {
          const baselineTurn = runTurnRef.current.get(sessionId);
          runTurnRef.current.delete(sessionId);
          pendingRef.current.set(sessionId, {
            sessionId,
            status: status || null,
            baselineTurn,
          });
        }
        if (pendingRef.current.size > 0 && flushTimerRef.current === null) {
          flushTimerRef.current = setTimeout(() => {
            flushTimerRef.current = null;
            void flushPending();
          }, BATCH_WINDOW_MS);
        }
      }, [statuses, flushPending, runtime]);

      const text = getText(runtime);
      return h(
        React.Fragment,
        null,
        h('style', { key: 'style' }, STYLE),
        h(
          'div',
          {
            className: 'dwr-layer',
            'data-dsh-work-reminder': '1',
            role: 'region',
            'aria-label': text.region,
          },
          notices.map((notice) => h(
            'div',
            {
              key: notice.id,
              className: 'dwr-toast',
              'data-kind': notice.tone,
              role: notice.tone === 'error' ? 'alert' : 'status',
              onMouseEnter: () => {
                hoveredRef.current.add(notice.id);
                pauseNotice(notice.id);
              },
              onMouseLeave: () => {
                hoveredRef.current.delete(notice.id);
                if (!focusedRef.current.has(notice.id)) resumeNotice(notice.id);
              },
              onFocusCapture: () => {
                focusedRef.current.add(notice.id);
                pauseNotice(notice.id);
              },
              onBlurCapture: (event) => {
                if (event.currentTarget.contains(event.relatedTarget)) return;
                focusedRef.current.delete(notice.id);
                if (!hoveredRef.current.has(notice.id)) resumeNotice(notice.id);
              },
            },
            h('span', { className: 'dwr-icon', 'aria-hidden': 'true' }, notice.glyph),
            h(
              'button',
              {
                type: 'button',
                className: 'dwr-main',
                title: notice.openTitle,
                onClick: () => open(notice),
              },
              h('span', { className: 'dwr-headline' }, notice.headline),
              h('span', { className: 'dwr-detail' }, notice.detail),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dwr-close',
                'aria-label': text.dismiss,
                title: text.dismiss,
                onClick: () => dismiss(notice.id),
              },
              '×',
            ),
          )),
        ),
      );
    }

    return {
      inject: ['slots', 'sessions', 'uiSession', 'uiSession:sessionStatus', 'uiWorkspace', 'locale'],
      apply(ctx) {
        const runtime = { sessions: ctx.sessions, uiWorkspace: ctx.uiWorkspace, locale: ctx.locale };
        const BoundLayer = (props) => h(WorkReminderLayer, { ...props, runtime });
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-work-reminder.notices',
          order: 80,
          label: 'Work reminders',
        }, BoundLayer));
      },
      __testing: {
        findFinishedSessions, classifyOutcome, composeNotice, getText, sessionLabel,
        readOutcome, outcomeFromBinding,
      },
    };
  },
});
